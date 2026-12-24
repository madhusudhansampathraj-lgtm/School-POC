const express = require('express');
const {Pool} = require('pg');
const path = require('path');
const fs = require('fs');
const {PGlite} = require('@electric-sql/pglite');
const app = express();
let pool;
let embedded;
async function initializeDatabase(){
  if(process.env.DATABASE_URL){
    pool=new Pool({connectionString:process.env.DATABASE_URL});
    await pool.query('SELECT 1');
    return;
  }
  embedded=new PGlite(path.join(__dirname,'database','pgdata'));
  await embedded.waitReady;
  pool={query:async(sql,params=[])=>{
    const result=await embedded.query(sql,params);
    return {...result,rowCount:result.rows.length || result.affectedRows || 0};
  }};
  const existing=await pool.query("SELECT to_regclass('public.teams') AS name");
  if(!existing.rows[0].name){
    await embedded.exec(fs.readFileSync(path.join(__dirname,'database','init.sql'),'utf8'));
    console.log('Local PostgreSQL database initialized with demo records.');
  }
}
const clients = new Set();
app.use(express.json({limit:'32kb'}));
app.get('/api/workspace', async (_req,res,next) => {
  try {
    const results=[];
    for(const sql of [
      'SELECT * FROM teams ORDER BY id',
      'SELECT s.*,t.name AS team_name,t.color AS team_color FROM students s LEFT JOIN teams t ON t.id=s.team_id ORDER BY s.id',
      'SELECT * FROM admissions ORDER BY id DESC',
      'SELECT * FROM attendance WHERE attendance_date=current_date ORDER BY id',
      'SELECT * FROM invoices ORDER BY id DESC',
      'SELECT * FROM activity ORDER BY id DESC LIMIT 30'
    ]) results.push(await pool.query(sql));
    const [teams,students,admissions,attendance,invoices,activity]=results;
    res.json({teams:teams.rows,students:students.rows,admissions:admissions.rows,attendance:attendance.rows,invoices:invoices.rows,activity:activity.rows});
  } catch(e){next(e)}
});
app.get('/api/events', (req,res) => {
  res.setHeader('Content-Type','text/event-stream');
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('Connection','keep-alive');
  res.write(': connected\n\n'); clients.add(res);
  req.on('close',()=>clients.delete(res));
});
async function announce(message){
  await pool.query('INSERT INTO activity(message) VALUES ($1)',[message]);
  for(const client of clients) client.write('event: update\ndata: {}\n\n');
}
app.post('/api/teams', async (req,res,next)=>{
  try {
    const {name,color,description=''}=req.body;
    if(typeof name!=='string'||!name.trim()||!/^#[0-9a-f]{6}$/i.test(color||'')) return res.status(400).json({error:'Enter a team name and hex color.'});
    const result=await pool.query('INSERT INTO teams(name,color,description) VALUES ($1,$2,$3) RETURNING *',[name.trim(),color,description]);
    await announce('Team added: '+name.trim());res.status(201).json(result.rows[0]);
  }catch(e){next(e)}
});
app.patch('/api/teams/:id',async(req,res,next)=>{
  try {
    const {color}=req.body;
    if(!/^#[0-9a-f]{6}$/i.test(color||''))return res.status(400).json({error:'Invalid color.'});
    const result=await pool.query('UPDATE teams SET color=$1 WHERE id=$2 RETURNING *',[color,req.params.id]);
    if(!result.rowCount)return res.sendStatus(404);
    await announce('Team color updated: '+result.rows[0].name);res.json(result.rows[0]);
  }catch(e){next(e)}
});
app.post('/api/attendance',async(req,res,next)=>{
  try{
    const {studentId,status}=req.body;
    if(!['Present','Late','Absent','On duty'].includes(status))return res.sendStatus(400);
    await pool.query('INSERT INTO attendance(student_id,attendance_date,status) VALUES ($1,current_date,$2) ON CONFLICT (student_id,attendance_date) DO UPDATE SET status=EXCLUDED.status',[studentId,status]);
    await announce('Attendance updated for student #'+studentId);res.json({ok:true});
  }catch(e){next(e)}
});
app.post('/api/records/:type',async(req,res,next)=>{
  try{
    const b=req.body;
    let result, message;
    if(!b.name||typeof b.name!=='string')return res.status(400).json({error:'Name is required.'});
    if(req.params.type==='students'){
      result=await pool.query('INSERT INTO students(admission_no,name,class_section,guardian,team_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        ['STU-'+Date.now(),b.name,b.class||'Unassigned',b.guardian||'',b.teamId||null]);
      message='Student added: '+b.name;
    }else if(req.params.type==='admissions'){
      const status=['Pending','Review','Approved','Rejected','Waitlist'].includes(b.status)?b.status:'Pending';
      result=await pool.query('INSERT INTO admissions(name,grade,guardian,status) VALUES ($1,$2,$3,$4) RETURNING *',[b.name,b.grade||'Unassigned',b.guardian||'',status]);
      message='Application added: '+b.name;
    }else if(req.params.type==='invoices'){
      const student=await pool.query('SELECT id FROM students WHERE name=$1 ORDER BY id LIMIT 1',[b.name]);
      const amount=Number(String(b.amount||'').replace(/[^0-9.]/g,''));
      if(!student.rowCount||!Number.isFinite(amount)||amount<=0)return res.status(400).json({error:'Select an existing student and enter a positive amount.'});
      result=await pool.query('INSERT INTO invoices(student_id,amount,status,due_date) VALUES ($1,$2,$3,$4) RETURNING *',
        [student.rows[0].id,amount,['Due','Paid','Overdue'].includes(b.status)?b.status:'Due',b.due||new Date().toISOString().slice(0,10)]);
      message='Invoice added: '+b.name;
    }else return res.sendStatus(404);
    await announce(message);res.status(201).json(result.rows[0]);
  }catch(e){next(e)}
});
app.patch('/api/records/:type/:id',async(req,res,next)=>{
  try{
    const {type,id}=req.params,b=req.body;
    let sql,params;
    if(type==='students'){
      sql='UPDATE students SET name=$1,class_section=$2,guardian=$3 WHERE id=$4 RETURNING *';
      params=[b.name,b.class||'Unassigned',b.guardian||'',id];
    }else if(type==='admissions'){
      if(!['Pending','Review','Approved','Rejected','Waitlist'].includes(b.status))return res.sendStatus(400);
      sql='UPDATE admissions SET name=$1,grade=$2,guardian=$3,status=$4 WHERE id=$5 RETURNING *';
      params=[b.name,b.grade||'Unassigned',b.guardian||'',b.status,id];
    }else if(type==='invoices'){
      const amount=Number(String(b.amount||'').replace(/[^0-9.]/g,''));
      if(!Number.isFinite(amount)||amount<=0||!['Due','Paid','Overdue'].includes(b.status))return res.sendStatus(400);
      sql='UPDATE invoices SET amount=$1,status=$2,due_date=$3 WHERE id=$4 RETURNING *';
      params=[amount,b.status,b.due,id];
    }else return res.sendStatus(404);
    if(!b.name||typeof b.name!=='string')return res.status(400).json({error:'Name is required.'});
    const result=await pool.query(sql,params);
    if(!result.rowCount)return res.sendStatus(404);
    await announce('Record updated: '+b.name);res.json(result.rows[0]);
  }catch(e){next(e)}
});
app.post('/api/admissions/:id/enrol',async(req,res,next)=>{
  try{
    const a=await pool.query('SELECT * FROM admissions WHERE id=$1',[req.params.id]);
    if(!a.rowCount)return res.sendStatus(404);
    const record=a.rows[0];
    if(record.status==='Rejected')return res.status(400).json({error:'Reopen the application before enrolment.'});
    const existing=await pool.query('SELECT id FROM students WHERE admission_no=$1',['APP-'+record.id]);
    if(existing.rowCount)return res.status(409).json({error:'This application is already enrolled.'});
    await pool.query('INSERT INTO students(admission_no,name,class_section,guardian,team_id) VALUES ($1,$2,$3,$4,2)',
      ['APP-'+record.id,record.name,record.grade,record.guardian]);
    await pool.query("UPDATE admissions SET status='Approved' WHERE id=$1",[record.id]);
    await announce('Student enrolled: '+record.name);res.json({ok:true});
  }catch(e){next(e)}
});
app.use(express.static(path.join(__dirname,'public')));
app.get('/',(_req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.get('/:asset(index.html|app.js|styles.css|live-demo.js|teams-ui.js)',(req,res)=>res.sendFile(path.join(__dirname,req.params.asset)));
app.use((err,_req,res,_next)=>{console.error(err.message);res.status(500).json({error:'Database request failed.'})});
const port=process.env.PORT||3000;
initializeDatabase().then(()=>{
  app.listen(port,'127.0.0.1',()=>console.log('CampusOS listening at http://localhost:'+port));
}).catch(err=>{console.error('Database startup failed:',err.message);process.exitCode=1});
