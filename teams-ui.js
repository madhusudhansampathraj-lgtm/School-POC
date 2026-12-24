(() => {
  const top=document.querySelector('.top-actions');
  const wrap=document.createElement('label');
  wrap.className='team-picker';
  wrap.innerHTML='<span>Team theme</span><select aria-label="Team theme"></select>';
  top.prepend(wrap);
  const select=wrap.querySelector('select');
  const dialog=document.createElement('dialog');
  dialog.className='team-dialog';
  dialog.innerHTML='<div class="team-dialog-head"><div><p class="eyebrow">WORKSPACE SETTINGS</p><h2>School teams</h2></div><button type="button" class="btn btn-quiet team-close">Close</button></div><p>Choose a team color to personalize the workspace.</p><div class="team-list"></div><form class="team-add"><input name="name" placeholder="New team name" required><input name="color" type="color" value="#4666e8" aria-label="New team color"><button class="btn btn-primary">Add team</button></form><p class="team-message" role="status"></p>';
  document.body.append(dialog);
  const demo=[{id:1,name:'Academics',color:'#4666e8'},{id:2,name:'Student Services',color:'#19a77c'},{id:3,name:'Finance',color:'#d18a23'},{id:4,name:'Operations',color:'#9361d1'},{id:5,name:'Community',color:'#d65c82'}];
  let teams=demo, connected=false, chosen=localStorage.getItem('campusTeam')||'1', snapshot;
  function theme(){
    const team=teams.find(t=>String(t.id)===chosen)||teams[0];
    if(!team)return;
    document.documentElement.style.setProperty('--blue',team.color);
    document.documentElement.style.setProperty('--blue-soft','color-mix(in srgb, '+team.color+' 12%, white)');
    document.querySelector('.brand-mark').style.background=team.color;
  }
  function paint(){
    select.replaceChildren(...teams.map(t=>{let o=document.createElement('option');o.value=t.id;o.textContent=t.name;return o}));
    let manage=document.createElement('option');manage.value='manage';manage.textContent='Manage teams…';select.append(manage);
    select.value=chosen;theme();
    const list=dialog.querySelector('.team-list');list.replaceChildren();
    teams.forEach(t=>{
      const row=document.createElement('div');row.className='team-row';
      const dot=document.createElement('i');dot.style.background=t.color;
      const name=document.createElement('b');name.textContent=t.name;
      const color=document.createElement('input');color.type='color';color.value=t.color;color.setAttribute('aria-label',t.name+' color');
      color.onchange=async()=>{try{if(connected)await request('/api/teams/'+t.id,'PATCH',{color:color.value});t.color=color.value;paint();message(connected?'Color saved to PostgreSQL.':'Demo color updated.')}catch(e){message(e.message)}};
      row.append(dot,name,color);list.append(row);
    });
  }
  function message(s){dialog.querySelector('.team-message').textContent=s}
  async function request(url,method='GET',body){
    const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const json=await r.json();if(!r.ok)throw Error(json.error||'Request failed');return json;
  }
  select.onchange=()=>{if(select.value==='manage'){select.value=chosen;dialog.showModal();return}chosen=select.value;localStorage.setItem('campusTeam',chosen);theme()};
  dialog.querySelector('.team-close').onclick=()=>dialog.close();
  dialog.querySelector('.team-add').onsubmit=async e=>{
    e.preventDefault();const form=e.currentTarget,f=new FormData(form),name=f.get('name').trim(),color=f.get('color');if(!name)return;
    try{const t=connected?await request('/api/teams','POST',{name,color}):{id:Date.now(),name,color};if(connected)await sync();else teams.push(t);form.reset();paint();message(connected?'Team saved to PostgreSQL.':'Demo team added.')}catch(err){message(err.message)}
  };
  function updateDashboard(){
    if(!connected||!snapshot||currentPage!=='Dashboard')return;
    addAttendanceButton();
    const root=document.getElementById('appContent'),cards=root.querySelectorAll('.metrics-grid .metric-card');
    const present=snapshot.attendance.filter(a=>a.status==='Present'||a.status==='Late').length;
    const paid=snapshot.invoices.filter(i=>i.status==='Paid').reduce((sum,i)=>sum+Number(i.amount),0);
    const values=[snapshot.students.length,snapshot.attendance.length?Math.round(present/snapshot.attendance.length*100)+'%':'—','₹'+paid.toLocaleString('en-IN'),snapshot.admissions.filter(a=>['Pending','Review','Waitlist'].includes(a.status)).length];
    cards.forEach((card,i)=>{if(i<values.length){card.querySelector('.metric-number').textContent=values[i];card.querySelector('.metric-foot').textContent=['Students in database','Today’s recorded attendance','Paid invoices in database','Applications awaiting decision'][i]}});
    const donut=root.querySelector('.donut-inner strong');if(donut)donut.textContent=values[1];
    const note=root.querySelector('.day-note');if(note)note.textContent=snapshot.attendance.length+' of '+snapshot.students.length+' students have attendance recorded today.';
    const attendanceSubtitle=root.querySelector('.dashboard-grid .panel:nth-child(2) .panel-subtitle');if(attendanceSubtitle)attendanceSubtitle.textContent='Today’s recorded attendance';
    const admissionTable=root.querySelector('.bottom-grid .panel:first-child .table-scroll');if(admissionTable)admissionTable.outerHTML=miniTable('admissions');
    const admissionSubtitle=root.querySelector('.bottom-grid .panel:first-child .panel-subtitle');if(admissionSubtitle)admissionSubtitle.textContent='Latest applications in the database';
    const legend=root.querySelector('.attendance-legend');
    if(legend){const counts=['Present','Late','Absent'].map(s=>snapshot.attendance.filter(a=>a.status===s).length);legend.querySelectorAll('b').forEach((b,i)=>b.textContent=counts[i]);}
    const list=root.querySelector('.activity-list');
    if(list){list.replaceChildren();snapshot.activity.forEach(a=>{const row=document.createElement('div');row.className='activity-item';const icon=document.createElement('span');icon.className='activity-icon activity-dot-green';icon.textContent='✓';const copy=document.createElement('div');copy.className='activity-copy';const text=document.createElement('p');text.textContent=a.message;const time=document.createElement('small');time.textContent=new Date(a.created_at).toLocaleString();copy.append(text,time);row.append(icon,copy);list.append(row)})}
    const bar=root.querySelector('.live-demo-bar');if(bar){bar.querySelector('b').textContent='Database live';const desc=bar.querySelector('span:not(.live-clock)');if(desc)desc.textContent='PostgreSQL connected';bar.querySelector('.live-pause')?.remove();const refresh=bar.querySelector('.live-refresh');if(refresh)refresh.onclick=sync}
  }
  async function sync(){
    try{
      snapshot=await request('/api/workspace');connected=true;window.campusDatabaseLive=true;teams=snapshot.teams;paint();
      data.students=snapshot.students.map(s=>({name:s.name,id:s.admission_no,class:s.class_section,guardian:s.guardian,status:'Active',team:s.team_name}));
      data.admissions=snapshot.admissions.map(a=>({name:a.name,id:'APP-'+a.id,grade:a.grade,guardian:a.guardian,status:a.status,submitted:new Date(a.created_at).toLocaleDateString()}));
      data.fees=snapshot.invoices.map(i=>({name:snapshot.students.find(s=>s.id===i.student_id)?.name||'Student',id:'INV-'+i.id,class:snapshot.students.find(s=>s.id===i.student_id)?.class_section,amount:'₹'+Number(i.amount).toLocaleString('en-IN'),due:i.due_date,status:i.status}));
      if(currentPage!=='Dashboard')renderPage();
      updateDashboard();
      let bar=document.querySelector('.live-demo-bar b');if(bar)bar.textContent='Database live';
      let desc=document.querySelector('.live-demo-bar span:not(.live-clock)');if(desc)desc.textContent='PostgreSQL connected';
    }catch{connected=false}
  }
  const attendanceDialog=document.createElement('dialog');attendanceDialog.className='team-dialog';
  attendanceDialog.innerHTML='<div class="team-dialog-head"><h2>Record attendance</h2><button class="btn btn-quiet attendance-close">Close</button></div><form class="attendance-form"><div class="field"><label>Student</label><select name="studentId" required></select></div><div class="field"><label>Status</label><select name="status"><option>Present</option><option>Late</option><option>Absent</option><option>On duty</option></select></div><button class="btn btn-primary">Save attendance</button><p role="status"></p></form>';
  document.body.append(attendanceDialog);
  attendanceDialog.querySelector('.attendance-close').onclick=()=>attendanceDialog.close();
  attendanceDialog.querySelector('form').onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.currentTarget);
    try{await request('/api/attendance','POST',{studentId:Number(f.get('studentId')),status:f.get('status')});attendanceDialog.close();await sync();toast('Attendance saved to PostgreSQL.')}catch(err){attendanceDialog.querySelector('form p').textContent=err.message}
  };
  function addAttendanceButton(){
    const bar=document.querySelector('.live-demo-bar');
    if(!connected||!bar||bar.querySelector('.record-attendance'))return;
    const b=document.createElement('button');b.className='record-attendance';b.textContent='Record attendance';
    b.onclick=openAttendance;bar.append(b);
  }
  function openAttendance(){
    if(!connected||!snapshot){toast('Local database is unavailable.');return}
    const s=attendanceDialog.querySelector('[name=studentId]');
    s.replaceChildren(...snapshot.students.map(st=>{const o=document.createElement('option');o.value=st.id;o.textContent=st.name;return o}));
    attendanceDialog.querySelector('form p').textContent='';attendanceDialog.showModal();
  }
  window.openCampusAttendance=openAttendance;
  document.getElementById('recordForm').addEventListener('submit',async e=>{
    const page=e.currentTarget.dataset.module, type={Students:'students',Admissions:'admissions',Fees:'invoices'}[page];
    if(!connected||!type)return;
    e.preventDefault();e.stopImmediatePropagation();
    const body=Object.fromEntries(new FormData(e.currentTarget));body.teamId=Number(chosen)||null;
    if(type==='invoices'){const d=new Date(body.due);body.due=Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10)}
    try{await request('/api/records/'+type,'POST',body);closeModal();await sync();toast('Record saved to PostgreSQL.')}catch(err){toast(err.message)}
  },true);
  paint();
  new MutationObserver(()=>updateDashboard()).observe(document.getElementById('appContent'),{childList:true});
  if(location.protocol==='http:'||location.protocol==='https:'){
    sync().then(()=>{if(connected){const stream=new EventSource('/api/events');stream.addEventListener('update',sync)}});
  }
})();
