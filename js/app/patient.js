/* app/patient.js - patient portal: book appointments, own history, prescriptions, bills */
const s = UI.guard(['patient']);
const SEC = ['dashboard','book','appts','history','rx','bills'];
const TITLES = {dashboard:'My Portal',book:'Book Appointment',appts:'My Appointments',history:'My History',rx:'My Prescriptions',bills:'My Bills'};

UI.sidebar([
  {key:'dashboard',label:'Home',icon:'🏠',href:'#dashboard'},
  {key:'book',label:'Book Appointment',icon:'➕',href:'#book'},
  {key:'appts',label:'My Appointments',icon:'📅',href:'#appts'},
  {key:'history',label:'My History',icon:'📚',href:'#history'},
  {key:'rx',label:'Prescriptions',icon:'💊',href:'#rx'},
  {key:'bills',label:'Bills',icon:'🧾',href:'#bills'},
], 'dashboard');

function show(name){
  if(!SEC.includes(name)) name='dashboard';
  SEC.forEach(x => document.getElementById('view-'+(x==='appts'?'appts':x)).hidden = x!==name);
  document.getElementById('page-title').textContent = TITLES[name];
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href')==='#'+name));
  document.getElementById('print-head').textContent = 'CareFlow Patient Report';
  document.getElementById('print-date').textContent = 'Printed: ' + new Date().toLocaleString();
  load(name);
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

async function load(name, q){
  if(name==='dashboard') return loadDash();
  if(name==='book') return loadDoctors();
  if(name==='appts') return loadAppt(q);
  if(name==='history') return loadVisit(q);
  if(name==='rx') return loadRx(q);
  if(name==='bills') return loadBill(q);
}

async function loadDash(){
  const r = await http.get('/api/dashboard'); if(!r.ok) return;
  const d = r.data;
  document.getElementById('stats').innerHTML = [
    ['My appointments',d.appointments_total],['Visits',d.visits],['Prescriptions',d.prescriptions]
  ].map(([l,n])=>`<div class="stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('');
}

async function loadDoctors(){
  const r = await http.get('/api/doctors');
  document.getElementById('doc-select').innerHTML = (r.data||[]).map(d=>`<option value="${d.id}">${UI.esc(d.name)} · ${UI.esc(d.specialty)}</option>`).join('');
}

// Booking via AJAX. The server rejects double bookings with HTTP 409.
document.getElementById('book-form').onsubmit = async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  // patient's own patient_id comes from the session (not editable by the user)
  const payload = { ...data, patient_id: s.patient_id };
  const res = await http.post('/api/appointments', payload);
  const m = document.getElementById('book-msg');
  if(res.ok){ UI.msg(m, 'Booked! Your token is ' + res.data.token, 'ok'); e.target.reset(); loadDash(); }
  else UI.msg(m, res.error, 'err');
};

async function loadAppt(q){
  const r = await http.get('/api/appointments', {q:q||''});
  UI.table(document.getElementById('tbl-appt'), r.data||[], [
    {label:'Token',key:'token'},{label:'Doctor',key:'doctor_name'},{label:'Date',key:'date'},{label:'Time',key:'time'},{label:'Status',render:x=>UI.badge(x.status)}
  ]);
}
document.getElementById('q-appt').oninput = UI.debounce(e => loadAppt(e.target.value));

async function loadVisit(q){
  const r = await http.get('/api/visits', {q:q||''});
  UI.table(document.getElementById('tbl-visit'), r.data||[], [
    {label:'Date',key:'date'},{label:'Diagnosis',key:'diagnosis'},{label:'Notes',key:'notes'}
  ]);
}
document.getElementById('q-visit').oninput = UI.debounce(e => loadVisit(e.target.value));

async function loadRx(q){
  const r = await http.get('/api/prescriptions', {q:q||''});
  UI.table(document.getElementById('tbl-rx'), r.data||[], [
    {label:'Date',key:'date'},{label:'Medicine',key:'medicine'},{label:'Dosage',key:'dosage'},{label:'Days',key:'days'}
  ]);
}
document.getElementById('q-rx').oninput = UI.debounce(e => loadRx(e.target.value));

async function loadBill(q){
  const r = await http.get('/api/payments', {q:q||''});
  UI.table(document.getElementById('tbl-bill'), r.data||[], [
    {label:'Date',key:'date'},{label:'Amount',render:x=>UI.money(x.amount)},{label:'Method',key:'method'},{label:'Status',render:x=>UI.badge(x.status)}
  ]);
}
document.getElementById('q-bill').oninput = UI.debounce(e => loadBill(e.target.value));

show(location.hash.slice(1) || 'dashboard');