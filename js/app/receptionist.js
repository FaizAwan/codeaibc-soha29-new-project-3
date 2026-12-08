/* app/receptionist.js - all receptionist screens (AJAX, no page reloads) */
const s = UI.guard(['receptionist']);
const SEC = ['dashboard','appointments','patients','doctors','bills'];

// Sidebar
UI.sidebar([
  {key:'dashboard',label:'Dashboard',icon:'📊',href:'#dashboard'},
  {key:'appointments',label:'Appointments & Tokens',icon:'📅',href:'#appointments'},
  {key:'patients',label:'Patients',icon:'🧑',href:'#patients'},
  {key:'doctors',label:'Doctors',icon:'🧑‍⚕️',href:'#doctors'},
  {key:'bills',label:'Bills & Payments',icon:'🧾',href:'#bills'},
], 'dashboard');

// Routing by hash: show one section
function show(name){
  if(!SEC.includes(name)) name='dashboard';
  SEC.forEach(x => document.getElementById('view-'+x).hidden = x!==name);
  document.getElementById('page-title').textContent = name[0].toUpperCase()+name.slice(1);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href')==='#'+name));
  document.getElementById('print-head').textContent = 'CareFlow Clinic Report: ' + name;
  document.getElementById('print-date').textContent = 'Printed: ' + new Date().toLocaleString();
  load(name);
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

// Load data for a view with AJAX
async function load(name, q){
  if(name==='dashboard') return loadDash();
  if(name==='appointments') return loadAppt(q);
  if(name==='patients') return loadPat(q);
  if(name==='doctors') return loadDoc(q);
  if(name==='bills') return loadBill(q);
}

async function loadDash(){
  const r = await http.get('/api/dashboard'); if(!r.ok) return;
  const d = r.data;
  document.getElementById('stats').innerHTML = [
    ['Patients',d.patients],['Doctors',d.doctors],['Appointments today',d.appointments_today],
    ['Total appointments',d.appointments_total],['Revenue (paid)',UI.money(d.revenue)],['Pending bills',UI.money(d.pending_bills)]
  ].map(([l,n])=>`<div class="stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('');
}

// ---------- Appointments ----------
async function loadAppt(q){
  const r = await http.get('/api/appointments', {q:q||''});
  UI.table(document.getElementById('tbl-appt'), r.data||[], [
    {label:'Token',key:'token'},{label:'Patient',key:'patient_name'},{label:'Doctor',key:'doctor_name'},
    {label:'Date',key:'date'},{label:'Time',key:'time'},{label:'Status',render:x=>UI.badge(x.status)}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editAppt(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delAppt(${x.id})">Delete</button>`);
}
document.getElementById('q-appt').oninput = UI.debounce(e => loadAppt(e.target.value));
document.getElementById('add-appt').onclick = () => apptForm(null);
window.editAppt = async id => { const r = await http.get('/api/appointments'); apptForm(r.data.find(x=>x.id===id)); };
async function apptForm(row){
  const [pats, docs] = await Promise.all([http.get('/api/patients'), http.get('/api/doctors')]);
  UI.openModal(row?'Edit Appointment':'Book Appointment', [
    {name:'patient_id',label:'Patient',type:'select',options:pats.data.map(p=>({value:p.id,label:p.name}))},
    {name:'doctor_id',label:'Doctor',type:'select',options:docs.data.map(d=>({value:d.id,label:d.name+' ('+d.specialty+')'}))},
    {name:'date',label:'Date',type:'date',required:true},
    {name:'time',label:'Time',type:'time',required:true},
    {name:'reason',label:'Reason',type:'textarea'},
  ], row, async data => {
    const res = row ? await http.put('/api/appointments/update', {...data,id:row.id}) : await http.post('/api/appointments', data);
    if(res.ok) { toast('Saved'); loadAppt(); loadDash(); }
    return res;
  });
}
window.delAppt = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/appointments/delete',{id}); if(r.ok){ toast('Deleted'); loadAppt(); loadDash(); } else toast(r.error,true); };

// ---------- Patients ----------
async function loadPat(q){
  const r = await http.get('/api/patients', {q:q||''});
  UI.table(document.getElementById('tbl-pat'), r.data||[], [
    {label:'Name',key:'name'},{label:'Age',key:'age'},{label:'Gender',key:'gender'},{label:'Phone',key:'phone'},{label:'CNIC',key:'cnic'}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editPat(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delPat(${x.id})">Delete</button>`);
}
document.getElementById('q-pat').oninput = UI.debounce(e => loadPat(e.target.value));
document.getElementById('add-pat').onclick = () => patForm(null);
window.editPat = async id => { const r = await http.get('/api/patients'); patForm(r.data.find(x=>x.id===id)); };
function patForm(row){
  UI.openModal(row?'Edit Patient':'Add Patient', [
    {name:'name',label:'Full name',required:true},{name:'age',label:'Age',type:'number'},
    {name:'gender',label:'Gender',type:'select',options:[{value:'',label:'-'},{value:'Male',label:'Male'},{value:'Female',label:'Female'}]},
    {name:'phone',label:'Phone',required:true},{name:'cnic',label:'CNIC'},{name:'address',label:'Address'},{name:'email',label:'Email',type:'email'},
  ], row, async data => {
    const res = row ? await http.put('/api/patients/update',{...data,id:row.id}) : await http.post('/api/patients', data);
    if(res.ok){ toast('Saved'); loadPat(); loadDash(); }
    return res;
  });
}
window.delPat = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/patients/delete',{id}); if(r.ok){ toast('Deleted'); loadPat(); loadDash(); } };

// ---------- Doctors ----------
async function loadDoc(q){
  const r = await http.get('/api/doctors', {q:q||''});
  UI.table(document.getElementById('tbl-doc'), r.data||[], [
    {label:'Name',key:'name'},{label:'Specialty',key:'specialty'},{label:'Phone',key:'phone'},{label:'Fee (PKR)',render:x=>UI.money(x.fee)}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editDoc(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delDoc(${x.id})">Delete</button>`);
}
document.getElementById('q-doc').oninput = UI.debounce(e => loadDoc(e.target.value));
document.getElementById('add-doc').onclick = () => docForm(null);
window.editDoc = async id => { const r = await http.get('/api/doctors'); docForm(r.data.find(x=>x.id===id)); };
function docForm(row){
  UI.openModal(row?'Edit Doctor':'Add Doctor', [
    {name:'name',label:'Doctor name',required:true},{name:'specialty',label:'Specialty',required:true},
    {name:'phone',label:'Phone'},{name:'fee',label:'Consultation fee (PKR)',type:'number'},{name:'email',label:'Email',type:'email'},
  ], row, async data => {
    const res = row ? await http.put('/api/doctors/update',{...data,id:row.id}) : await http.post('/api/doctors', data);
    if(res.ok){ toast('Saved'); loadDoc(); loadDash(); }
    return res;
  });
}
window.delDoc = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/doctors/delete',{id}); if(r.ok){ toast('Deleted'); loadDoc(); loadDash(); } };

// ---------- Bills ----------
async function loadBill(q){
  const r = await http.get('/api/payments', {q:q||''});
  UI.table(document.getElementById('tbl-bill'), r.data||[], [
    {label:'Date',key:'date'},{label:'Patient',key:'patient_name'},{label:'Amount',render:x=>UI.money(x.amount)},
    {label:'Method',key:'method'},{label:'Status',render:x=>UI.badge(x.status)},{label:'Note',key:'note'}
  ], x => `<button class="btn btn-sm btn-outline" onclick="editBill(${x.id})">Edit</button> <button class="btn btn-sm btn-danger" onclick="delBill(${x.id})">Delete</button>`);
}
document.getElementById('q-bill').oninput = UI.debounce(e => loadBill(e.target.value));
document.getElementById('add-bill').onclick = () => billForm(null);
window.editBill = async id => { const r = await http.get('/api/payments'); billForm(r.data.find(x=>x.id===id)); };
async function billForm(row){
  const pats = await http.get('/api/patients');
  UI.openModal(row?'Edit Bill':'New Bill', [
    {name:'patient_id',label:'Patient',type:'select',options:pats.data.map(p=>({value:p.id,label:p.name}))},
    {name:'amount',label:'Amount (PKR)',type:'number',required:true},
    {name:'method',label:'Method',type:'select',options:['cash','jazzcash','easypaisa','card'].map(v=>({value:v,label:v}))},
    {name:'status',label:'Status',type:'select',options:[{value:'unpaid',label:'Unpaid'},{value:'paid',label:'Paid'}]},
    {name:'note',label:'Note',type:'textarea'},
  ], row, async data => {
    const res = row ? await http.put('/api/payments/update',{...data,id:row.id}) : await http.post('/api/payments', data);
    if(res.ok){ toast('Saved'); loadBill(); loadDash(); }
    return res;
  });
}
window.delBill = async id => { if(!UI.confirmDel()) return; const r = await http.del('/api/payments/delete',{id}); if(r.ok){ toast('Deleted'); loadBill(); loadDash(); } };

function toast(text, err){ const t=document.getElementById('toast'); UI.msg(t, text, err?'err':'ok'); }

// Start
show(location.hash.slice(1) || 'dashboard');