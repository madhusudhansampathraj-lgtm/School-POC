(() => {
  const palettes=[
    ['Indigo','#4666e8','#edf1ff','#f5f7fb'],['Emerald','#087f61','#e4f6ef','#f3f9f6'],
    ['Ocean','#087aaf','#e1f4fb','#f1f8fc'],['Amethyst','#7945bd','#f1e8ff','#f8f5fc'],
    ['Coral','#c34f47','#fff0e9','#fff8f4'],['Rose','#b44273','#fceaf3','#fff6fa'],
    ['Amber','#a66a08','#fff3d9','#fcf8ef'],['Slate','#425b78','#e8eef5','#f2f5f8']
  ];
  const escText=(el,value)=>{el.textContent=String(value??'');return el};
  function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
  function dialog(title){
    const d=el('dialog','studio-dialog'),head=el('div','studio-head'),h=el('h2','',title),close=el('button','btn btn-quiet','Close');
    close.type='button';close.onclick=()=>d.close();head.append(h,close);d.append(head);document.body.append(d);d.addEventListener('close',()=>d.remove());return d;
  }
  function show(d){d.showModal();return d}
  async function api(path,method='GET',body){
    const r=await fetch(path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const result=await r.json();if(!r.ok)throw Error(result.error||'Request failed');return result;
  }
  function applyPalette(p){
    const root=document.documentElement.style;
    root.setProperty('--blue',p[1]);root.setProperty('--blue-soft',p[2]);root.setProperty('--accent-wash',p[2]);root.setProperty('--canvas',p[3]);
    document.querySelector('.brand-mark').style.background=p[1];
  }
  const saved=localStorage.getItem('campusPalette')||'Indigo';
  applyPalette(palettes.find(p=>p[0]===saved)||palettes[0]);
  const theme=el('button','theme-trigger','◈ Themes');theme.type='button';theme.title='Choose a color theme';
  document.querySelector('.top-actions').prepend(theme);
  theme.onclick=()=>{
    const d=dialog('Color themes');d.append(el('p','','Choose a workspace palette. Your selection is saved in this browser.'));
    const grid=el('div','palette-grid');
    palettes.forEach(p=>{
      const b=el('button','palette-card');b.type='button';b.setAttribute('aria-pressed',String((localStorage.getItem('campusPalette')||'Indigo')===p[0]));
      const preview=el('span','palette-preview');p.slice(1).forEach(c=>{const sw=el('i');sw.style.background=c;preview.append(sw)});
      b.append(preview,el('b','',p[0]));b.onclick=()=>{localStorage.setItem('campusPalette',p[0]);applyPalette(p);grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};grid.append(b);
    });d.append(grid);show(d);
  };
  const layoutButton=el('button','theme-trigger layout-trigger','▤ Layouts');
  layoutButton.type='button';layoutButton.title='Switch workspace layout';
  document.querySelector('.top-actions').prepend(layoutButton);
  const layouts=[
    {id:'classic',name:'Classic',desc:'Sidebar and balanced dashboard cards'},
    {id:'compact',name:'Compact',desc:'Denser tables and a narrower sidebar'},
    {id:'topbar',name:'Top navigation',desc:'School modules across the top'},
    {id:'studio',name:'Studio',desc:'Rounded cards and spacious sections'}
  ];
  function setLayout(id){
    if(!layouts.some(l=>l.id===id))id='classic';
    document.body.dataset.layout=id;localStorage.setItem('campusLayout',id);
    document.querySelectorAll('.layout-card').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===id)));
  }
  setLayout(localStorage.getItem('campusLayout')||'classic');
  function setDesign(key,value){
    const choices={cards:['Outlined','Soft','Elevated'],corners:['Rounded','Square','Curved']};
    if(!choices[key]?.includes(value))return;
    document.body.dataset[key]=value;localStorage.setItem('campusDesign'+key,value);
  }
  setDesign('cards',localStorage.getItem('campusDesigncards')||'Outlined');
  setDesign('corners',localStorage.getItem('campusDesigncorners')||'Rounded');
  layoutButton.onclick=()=>{
    const d=dialog('Workspace layouts');d.append(el('p','','Select a layout to apply it immediately. Your choice is saved in this browser.'));
    const grid=el('div','palette-grid');
    layouts.forEach(l=>{
      const b=el('button','palette-card layout-card');b.type='button';b.dataset.layout=l.id;
      b.setAttribute('aria-pressed',String(document.body.dataset.layout===l.id));
      const preview=el('span','layout-preview preview-'+l.id);preview.setAttribute('aria-hidden','true');
      preview.append(el('i'),el('i'),el('i'),el('i'));
      b.append(preview,el('b','',l.name),el('small','',l.desc));b.onclick=()=>setLayout(l.id);grid.append(b);
    });d.append(grid);
    const design=el('div','design-options');design.append(el('h3','','Design elements'));
    Object.entries({cards:['Outlined','Soft','Elevated'],corners:['Rounded','Square','Curved']}).forEach(([key,values])=>{
      const label=el('label','',key==='cards'?'Card style':'Corner shape'),select=el('select');
      values.forEach(value=>{const o=el('option','',value);o.value=value;select.append(o)});
      select.value=document.body.dataset[key];select.onchange=()=>setDesign(key,select.value);label.append(select);design.append(label);
    });
    d.append(design);show(d);
  };
  const galleryButton=el('button','theme-trigger gallery-trigger','▦ Design gallery');
  galleryButton.type='button';galleryButton.title='Choose a layout and color combination';
  document.querySelector('.top-actions').prepend(galleryButton);
  const combinations=[
    ['Campus Blue','classic','Indigo','Outlined','Rounded'],
    ['Forest Desk','compact','Emerald','Soft','Square'],
    ['Coastal View','topbar','Ocean','Outlined','Rounded'],
    ['Violet Studio','studio','Amethyst','Elevated','Curved'],
    ['Sunset Workspace','studio','Coral','Soft','Curved'],
    ['Rose Overview','classic','Rose','Elevated','Rounded'],
    ['Golden Console','topbar','Amber','Soft','Square'],
    ['Slate Office','compact','Slate','Outlined','Square'],
    ['Emerald Studio','studio','Emerald','Elevated','Curved'],
    ['Ocean Desk','compact','Ocean','Soft','Rounded'],
    ['Coral Navigation','topbar','Coral','Outlined','Rounded'],
    ['Indigo Studio','studio','Indigo','Elevated','Curved']
  ];
  function applyCombination(c){
    const [,layout,palette,cards,corners]=c;
    const p=palettes.find(x=>x[0]===palette);if(!p)return;
    setLayout(layout);setDesign('cards',cards);setDesign('corners',corners);
    localStorage.setItem('campusPalette',palette);applyPalette(p);
    localStorage.setItem('campusCombination',c[0]);
  }
  galleryButton.onclick=()=>{
    const d=dialog('Design gallery');d.classList.add('design-gallery');
    d.append(el('p','','Choose a complete workspace design. Layout, colors and card styling apply together and are saved in this browser.'));
    const grid=el('div','combination-grid');
    combinations.forEach(c=>{
      const [name,layout,palette,cards,corners]=c,p=palettes.find(x=>x[0]===palette);
      const b=el('button','palette-card combination-card');b.type='button';
      const active=document.body.dataset.layout===layout&&document.body.dataset.cards===cards&&document.body.dataset.corners===corners&&(localStorage.getItem('campusPalette')||'Indigo')===palette;
      b.setAttribute('aria-pressed',String(active));
      const preview=el('span','layout-preview preview-'+layout+' combination-preview');
      preview.style.setProperty('--blue',p[1]);preview.style.setProperty('--accent-wash',p[2]);
      preview.dataset.corners=corners;preview.dataset.cards=cards;
      preview.append(el('i'),el('i'),el('i'),el('i'));
      b.append(preview,el('b','',name),el('small','',layouts.find(l=>l.id===layout).name+' · '+palette));
      b.onclick=()=>{applyCombination(c);grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};
      grid.append(b);
    });d.append(grid);show(d);
  };
  document.querySelector('.team-picker select').addEventListener('change',()=>{
    if(document.querySelector('.team-picker select').value!=='manage')setTimeout(()=>{
      const team=document.querySelector('.team-picker select').selectedOptions[0]?.textContent;
      const p=palettes.find(x=>x[0]===team);
      if(p)applyPalette(p);
      else {const color=document.documentElement.style.getPropertyValue('--blue');document.documentElement.style.setProperty('--accent-wash','color-mix(in srgb, '+color+' 10%, white)')}
    },0);
  });
  const originalNavigate=navigate;
  const pages=navGroups.flatMap(g=>g.items);
  function slug(s){return s.toLowerCase().replace(/\s+/g,'-')}
  function applyRole(){
    const role=document.getElementById('roleSelect').value;
    const allowed={Teacher:['Dashboard','Academics','Timetable','Attendance','Examinations','Homework','Communication','Events','Documents','Reports'],Student:['Dashboard','Student portal','Communication','Events','Documents'],Parent:['Dashboard','Parent portal','Communication','Events','Requests','Documents'],Accountant:['Dashboard','Fees','Admissions','Reports','Requests','Integrations'],'Library Staff':['Dashboard','Library','Students','Communication','Reports'],'Transport Staff':['Dashboard','Transport','Students','Communication','Requests','Reports']}[role];
    document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('hidden',!!allowed&&!allowed.includes(b.dataset.page)));
  }
  navigate=function(page,historyMode=true){
    originalNavigate(page);applyRole();
    if(historyMode&&location.hash!=='#'+slug(page))history.pushState(null,'','#'+slug(page));
  };
  function fromHash(){const page=pages.find(p=>slug(p)===location.hash.slice(1))||'Dashboard';navigate(page,false)}
  window.addEventListener('popstate',fromHash);window.addEventListener('hashchange',fromHash);
  document.querySelector('.brand').onclick=e=>{e.preventDefault();navigate('Dashboard')};
  document.getElementById('roleSelect').addEventListener('change',applyRole);
  function openSearch(){
    const d=dialog('Search school workspace'),input=el('input','studio-search');input.placeholder='Search modules or records…';const list=el('div','studio-list');d.append(input,list);
    function draw(){
      const q=input.value.trim().toLowerCase();list.replaceChildren();
      pages.filter(p=>p.toLowerCase().includes(q)).forEach(p=>{const b=el('button','studio-item',p);b.onclick=()=>{d.close();navigate(p)};list.append(b)});
      if(q.length>1)Object.entries(moduleConfig).forEach(([page,c])=>(data[c.data]||[]).filter(r=>String(r.name||'').toLowerCase().includes(q)).slice(0,5).forEach(r=>{const b=el('button','studio-item',r.name);b.append(el('small','',page));b.onclick=()=>{d.close();navigate(page);setTimeout(()=>openRecord(page,r.name),0)};list.append(b)}));
      if(!list.children.length)list.append(el('p','','No matching records.'));
    }
    input.oninput=draw;draw();show(d);input.focus();
  }
  function openActivity(){
    const d=dialog('Recent activity'),list=el('div','studio-list');d.append(list);show(d);
    api('/api/workspace').then(s=>{s.activity.forEach(a=>{const item=el('div','studio-item',a.message);item.append(el('small','',new Date(a.created_at).toLocaleString()));list.append(item)});if(!s.activity.length)list.append(el('p','','No activity yet.'))}).catch(()=>list.append(el('p','','Database activity is unavailable.')));
  }
  function openCalendar(){
    const d=dialog('School calendar'),list=el('div','studio-list');d.append(list);
    (data.events||[]).forEach(e=>{const b=el('button','studio-item',e.name);b.append(el('small','',e.date+' · '+e.audience));b.onclick=()=>{d.close();navigate('Events');setTimeout(()=>openRecord('Events',e.name),0)};list.append(b)});
    if(!list.children.length)list.append(el('p','','No school events scheduled.'));
    const add=el('button','btn btn-primary','Add event');add.onclick=()=>{d.close();showModal('Events')};d.append(add);show(d);
  }
  function help(){
    const d=dialog('CampusOS help');d.append(el('p','','Use the sidebar to open a school module. Search finds modules and records. Themes lets you change the workspace colors.'));
    d.append(el('p','','In the dashboard, Record attendance saves a student’s daily status. Students, admissions and fees are saved to the local database. Other modules use browser storage.'));
    const b=el('button','btn btn-primary','Open school setup');b.onclick=()=>{d.close();navigate('School setup')};d.append(b);show(d);
  }
  async function openRecord(page,name){
    const c=moduleConfig[page],record=(data[c?.data]||[]).find(r=>r.name===name);if(!record)return;
    const d=dialog(name),details=el('div','studio-detail');
    c.cols.forEach(([key,label])=>{const cell=el('div');cell.append(el('small','',label),el('b','',record[key]||'—'));details.append(cell)});d.append(details);
    const actions=el('div','studio-actions'),edit=el('button','btn btn-primary','Edit record');actions.append(edit);d.append(actions);
    let snapshot,dbId,type={Students:'students',Admissions:'admissions',Fees:'invoices'}[page];
    if(type&&location.protocol.startsWith('http')){
      try{snapshot=await api('/api/workspace');const list=snapshot[type];dbId=list.find(r=>type==='students'?r.admission_no===record.id:type==='admissions'?'APP-'+r.id===record.id:'INV-'+r.id===record.id)?.id}catch{}
    }
    if(page==='Admissions'&&dbId){
      const enroll=el('button','btn btn-quiet','Enroll student');actions.prepend(enroll);
      enroll.onclick=async()=>{try{await api('/api/admissions/'+dbId+'/enrol','POST',{});d.close();toast('Student enrolled.');location.reload()}catch(e){d.append(el('p','',e.message))}};
    }
    edit.onclick=()=>{
      details.remove();actions.remove();const form=el('form','studio-form');
      c.fields.forEach(([key,label,kind,opts])=>{
        const l=el('label','',label),field=el(kind==='select'?'select':'input');field.name=key;
        if(kind==='select')opts.forEach(v=>{const o=el('option','',v);o.value=v;field.append(o)});
        field.value=record[key]||'';if(key==='name')field.required=true;
      if(type==='invoices'&&key==='name'&&dbId)field.disabled=true;
      if(type==='invoices'&&key==='due'&&dbId){field.type='date';field.value=String(record.due).slice(0,10)}
        l.append(field);form.append(l);
      });
      const status=el('p');const save=el('button','btn btn-primary','Save changes');form.append(save,status);d.append(form);
      form.onsubmit=async e=>{
        e.preventDefault();const values=Object.fromEntries(new FormData(form));if(!values.name)values.name=record.name;
        try{if(dbId){await api('/api/records/'+type+'/'+dbId,'PATCH',values);location.reload();return}
          Object.assign(record,values);saveData();d.close();renderPage();toast('Record updated.');
        }catch(err){status.textContent=err.message}
      };
    };
    show(d);
  }
  // Capture placeholder actions before the original prototype handlers run.
  document.addEventListener('click',e=>{
    const row=e.target.closest('.row-action');if(row){e.preventDefault();e.stopImmediatePropagation();openRecord(currentPage,row.dataset.name);return}
    const action=e.target.closest('[data-action]');
    if(action?.dataset.action==='add'&&currentPage==='Attendance'&&window.openCampusAttendance){e.preventDefault();e.stopImmediatePropagation();window.openCampusAttendance();return}
    if(action?.dataset.action==='calendar'){e.preventDefault();e.stopImmediatePropagation();openCalendar();return}
    if(action?.dataset.action==='details'){
      e.preventDefault();e.stopImmediatePropagation();
      const title=action.querySelector('b')?.textContent||action.textContent.trim();
      const target={'My children':'Students','Attendance & notices':'Attendance','Fee ledger':'Fees','Timetable':'Timetable','Report cards':'Examinations','Transport details':'Transport','My timetable':'Timetable','Class attendance':'Attendance','Assignments & results':'Homework','Library loans':'Library','School notices':'Communication','Events':'Events'}[title];
      if(target){openPortalView(title,target);return}
      if(title==='Switch account'){document.getElementById('roleSelect').focus();return}
      const d=dialog(title);d.append(el('p','','Choose a related workspace to manage these records.'));
      ['School setup','Academics','Timetable','Events'].forEach(p=>{const b=el('button','studio-item',p);b.onclick=()=>{d.close();navigate(p)};d.append(b)});show(d);return;
    }
    if(e.target.closest('#searchBtn')){e.preventDefault();e.stopImmediatePropagation();openSearch()}
    else if(e.target.closest('#notificationBtn')||e.target.closest('[aria-label="More activity"]')){e.preventDefault();e.stopImmediatePropagation();openActivity()}
    else if(e.target.closest('#helpBtn')){e.preventDefault();e.stopImmediatePropagation();help()}
    else if(e.target.closest('.more-btn')||e.target.closest('.top-avatar')){e.preventDefault();e.stopImmediatePropagation();const d=dialog('Workspace profile');d.append(el('p','','Riverdale Public School · Select a role to explore its workspace.'));const label=el('label','studio-form','Viewing role'),select=el('select');const original=document.getElementById('roleSelect');Array.from(original.options).forEach(o=>{const opt=el('option','',o.textContent);opt.value=o.value;select.append(opt)});select.value=original.value;select.onchange=()=>{original.value=select.value;original.dispatchEvent(new Event('change'));d.close()};label.append(select);d.append(label);show(d)}
    else if(e.target.closest('.school-switch')){e.preventDefault();navigate('School setup')}
  },true);
  function openPortalView(title,page){
    const d=dialog(title),list=el('div','studio-list');d.append(list);show(d);
    const c=moduleConfig[page];
    const linked=['Students','Fees','Attendance','Timetable','Examinations','Homework','Transport','Library'].includes(page);
    let rows=c?(data[c.data]||[]):[];
    if(linked){
      if(page==='Students'||page==='Fees')rows=rows.filter(r=>r.name==='Aarav Sharma');
      else if(page==='Transport')rows=rows.filter(r=>r.name.includes('R-04'));
      else if(page==='Library')rows=[];
      else rows=rows.filter(r=>String(r.class||r.name||'').includes('Grade 8'));
    }
    if(!rows.length)list.append(el('p','','No linked records available for this demo account.'));
    rows.forEach(r=>{const item=el('div','studio-item',r.name);item.append(el('small','',c.cols.filter(([k])=>k!=='name').map(([k,l])=>l+': '+(r[k]||'—')).join(' · ')));list.append(item)});
  }
  let chartSnapshot=null,chartChoice='Enrollment';
  function drawChart(){
    if(currentPage!=='Dashboard'||!chartSnapshot)return;
    const select=document.getElementById('chartMode'),wrap=document.querySelector('.chart-wrap');
    if(!select||!wrap)return;
    if(!select.dataset.studio){
      select.dataset.studio='true';select.replaceChildren(...['Enrollment','Attendance','Fees','Admissions'].map(v=>{const o=el('option','',v);o.value=v;return o}));
      select.addEventListener('change',e=>{e.stopImmediatePropagation();chartChoice=select.value;drawChart()},true);
    }
    select.value=chartChoice;
    let entries;
    if(chartChoice==='Enrollment'){
      const counts={};chartSnapshot.students.forEach(s=>counts[s.team_name||'Unassigned']=(counts[s.team_name||'Unassigned']||0)+1);entries=Object.entries(counts);
    }else if(chartChoice==='Attendance')entries=['Present','Late','Absent','On duty'].map(s=>[s,chartSnapshot.attendance.filter(a=>a.status===s).length]);
    else if(chartChoice==='Fees')entries=['Paid','Due','Overdue'].map(s=>[s,chartSnapshot.invoices.filter(a=>a.status===s).reduce((n,a)=>n+Number(a.amount),0)]);
    else entries=['Pending','Review','Approved','Rejected','Waitlist'].map(s=>[s,chartSnapshot.admissions.filter(a=>a.status===s).length]);
    const max=Math.max(1,...entries.map(e=>e[1]));const bars=el('div','chart-bars');
    entries.forEach(([label,value])=>{const row=el('div','chart-bar-row'),track=el('span','chart-bar-track'),fill=el('i');fill.style.width=value/max*100+'%';track.append(fill);row.append(el('span','',label),track,el('b','',chartChoice==='Fees'?'₹'+value.toLocaleString('en-IN'):value));bars.append(row)});
    wrap.replaceChildren(bars);
    const subtitle=wrap.parentElement.querySelector('.panel-subtitle');if(subtitle)subtitle.textContent='Current database records';
    const legend=wrap.parentElement.querySelector('.chart-legend');if(legend)legend.textContent='Source · PostgreSQL';
  }
  async function refreshChart(){try{chartSnapshot=await api('/api/workspace');drawChart()}catch{}}
  const originalRender=renderPage;
  renderPage=function(){originalRender();drawChart()};
  if(location.protocol.startsWith('http')){
    refreshChart();
    const stream=new EventSource('/api/events');stream.addEventListener('update',refreshChart);
  }
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='/'){e.preventDefault();e.stopImmediatePropagation();openSearch()}},true);
  // Make curriculum and setup forms available from the existing module interface.
  const extra={
    Academics:{data:'academics',title:'Academics & curriculum',sub:'Track subjects, topics and lesson plans.',add:'Create lesson plan',fields:[['name','Topic'],['class','Grade'],['subject','Subject'],['outcome','Learning outcome'],['status','Status','select',['Pending','Review','Published']]],cols:[['name','Topic'],['class','Grade'],['subject','Subject'],['outcome','Outcome'],['status','Status']]},
    'School setup':{data:'setup',title:'School setup & masters',sub:'Manage school profile, academic terms and master records.',add:'Add master record',fields:[['name','Record name'],['type','Type','select',['Campus','Academic year','Term','Grade','Subject','Holiday','Fee head']],['description','Description'],['status','Status','select',['Active','Pending']]],cols:[['name','Record'],['type','Type'],['description','Description'],['status','Status']]}
  };
  Object.assign(moduleConfig,extra);
  data.academics ||= [{name:'Linear equations',class:'Grade 8',subject:'Mathematics',outcome:'Solve equations',status:'Published'}];
  data.setup ||= [{name:'Riverdale Public School',type:'Campus',description:'New Delhi · CBSE',status:'Active'},{name:'2026–27',type:'Academic year',description:'Current school year',status:'Active'}];
  if(location.hash)fromHash();else applyRole();
})();
