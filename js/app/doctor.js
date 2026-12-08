/* app/doctor.js - doctor screens: appointments, patient history (visits), prescriptions */
const s = UI.guard(['doctor']);
const SEC = ['dashboard','appointments','history','rx'];

UI.sidebar([
  {key:'dashboard',label:'Dashboard',icon:'📊',href:'#dashboard'},
  {key:'appointments',label:'My Appointments',icon:'📅',href:'#appointments'},
  {key:'history',label:'Patient History',icon:'📚',href:'#history'},
  {key:'rx',label:'Prescriptions',icon:'💊',href:'#rx'},
], 'dashboard');

function show(name){
  if(!SEC.includes(name)) name='dashboard';
  SEC.forEach(x => document.getElementById('view-'+x).hidden = x!==name);
  document.getElementById('page-title').textContent = name==='rx'?'Prescriptions':name[0].toUpperCase()+name.slice(1);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href')==='#'+name));
  document.getElementById('print-head').textContent = 'CareFlow Doctor Report: ' + name;
  document.getElementById('print-date').textContent = 'Printed: ' + new Date().toLocaleString();
  load(name);
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

async function load(name, q){
  if(name==='dashboard') return loadDash();
  if(name==='appointments') return loadAppt(q);
  if(name==='history') return loadVisit(q);
  if(name==='rx') return loadRx(q);
}

async function loadDash(){
  const r = await http.get('/api/dashboard'); if(!r.ok) return;
  const d = r.data;
  document.getElementById('stats').innerHTML = [
    ['Appointments today',d.appointments_today],['Total appointments',d.appointments_total],
    ['Visits recorded',d.visits],['Prescriptions',d.prescriptions]
  ].map(([l,n])=>`<div class="stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('');
}

async function loadAppt(q){
  const r = await http.get('/api/appointments', {q:q||''});
  UI.table(document.getElementById('tbl-appt'), r.data||[], [
    {label:'Token',key:'token'},{label:'Patient',key:'patient_name'},{label:'Date',key:'date'},{label:'Time',key:'time'},
    {label:'Reason',key:'reason'},{label:'Status',render:x=>UI.badge(x.status)}
  ]);
}
document.getElementById('q-appt').oninput = UI.debounce(e => loadAppt(e.target.value));

async function loadVisit(q){
  const r = await http.get('/api/visits', {q:q||''});
  UI.table(document.getElementById('tbl-visit'), r.data||[], [
    {label:'Date',key:'date'},{label:'Patient',key:'patient_name'},{label:'Diagnosis',key:'diagnosis'},{label:'Notes',key:'notes'}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editVisit(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delVisit(${x.id})">Delete</button>`);
}
document.getElementById('q-visit').oninput = UI.debounce(e => loadVisit(e.target.value));
document.getElementById('add-visit').onclick = () => visitForm(null);
window.editVisit = async id => { const r = await http.get('/api/visits'); visitForm(r.data.find(x=>x.id===id)); };
async function visitForm(row){
  const pats = await http.get('/api/appointments');
  const patients = [...new Map((pats.data||[]).map(a=>[a.patient_id,{value:a.patient_id,label:a.patient_name}])).values()];
  UI.openModal(row?'Edit Visit':'Add Visit', [
    {name:'patient_id',label:'Patient',type:'select',options:patients.length?patients:[{value:'',label:'No patients yet'}]},
    {name:'date',label:'Visit date',type:'date',required:true},
    {name:'diagnosis',label:'Diagnosis'},{name:'notes',label:'Notes',type:'textarea'},
  ], row, async data => {
    const res = row ? await http.put('/api/visits/update',{...data,id:row.id}) : await http.post('/api/visits', data);
    if(res.ok){ toast('Saved'); loadVisit(); loadDash(); }
    return res;
  });
}
window.delVisit = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/visits/delete',{id}); if(r.ok){ toast('Deleted'); loadVisit(); loadDash(); } };

async function loadRx(q){
  const r = await http.get('/api/prescriptions', {q:q||''});
  UI.table(document.getElementById('tbl-rx'), r.data||[], [
    {label:'Date',key:'date'},{label:'Patient',key:'patient_name'},{label:'Medicine',key:'medicine'},{label:'Dosage',key:'dosage'},{label:'Days',key:'days'}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editRx(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delRx(${x.id})">Delete</button>`);
}
document.getElementById('q-rx').oninput = UI.debounce(e => loadRx(e.target.value));
document.getElementById('add-rx').onclick = () => rxForm(null);
window.editRx = async id => { const r = await http.get('/api/prescriptions'); rxForm(r.data.find(x=>x.id===id)); };
async function rxForm(row){
  const appts = await http.get('/api/appointments');
  const patients = [...new Map((appts.data||[]).map(a=>[a.patient_id,{value:a.patient_id,label:a.patient_name}])).values()];
  UI.openModal(row?'Edit Prescription':'Write Prescription', [
    {name:'patient_id',label:'Patient',type:'select',options:patients.length?patients:[{value:'',label:'No patients yet'}]},
    {name:'medicine',label:'Medicine',required:true},{name:'dosage',label:'Dosage (e.g. 1-0-1)'},
    {name:'days',label:'Days',type:'number'},{name:'date',label:'Date',type:'date'},
  ], row, async data => {
    const res = row ? await http.put('/api/prescriptions/update',{...data,id:row.id}) : await http.post('/api/prescriptions', data);
    if(res.ok){ toast('Saved'); loadRx(); loadDash(); }
    return res;
  });
}
window.delRx = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/prescriptions/delete',{id}); if(r.ok){ toast('Deleted'); loadRx(); loadDash(); } };

function toast(text, err){ UI.msg(document.getElementById('toast'), text, err?'err':'ok'); }
show(location.hash.slice(1) || 'dashboard');