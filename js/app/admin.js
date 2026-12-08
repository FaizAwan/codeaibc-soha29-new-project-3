/* app/admin.js - super admin panel: tenants, plans, payments, contacts */
const s = UI.guard(['superadmin']);
const SEC = ['dashboard','tenants','plans','payments','contacts'];

UI.sidebar([
  {key:'dashboard',label:'Overview',icon:'📊',href:'#dashboard'},
  {key:'tenants',label:'Tenants (Clinics)',icon:'🏥',href:'#tenants'},
  {key:'plans',label:'Plans',icon:'💰',href:'#plans'},
  {key:'payments',label:'Payments',icon:'💳',href:'#payments'},
  {key:'contacts',label:'Contact Messages',icon:'✉️',href:'#contacts'},
], 'dashboard');

function show(name){
  if(!SEC.includes(name)) name='dashboard';
  SEC.forEach(x => document.getElementById('view-'+x).hidden = x!==name);
  document.getElementById('page-title').textContent = name[0].toUpperCase()+name.slice(1);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href')==='#'+name));
  load(name);
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

async function load(name, q){
  if(name==='dashboard') return loadDash();
  if(name==='tenants') return loadTenants(q);
  if(name==='plans') return loadPlans();
  if(name==='payments') return loadPayments(q);
  if(name==='contacts') return loadContacts();
}

async function loadDash(){
  const r = await http.get('/api/admin/stats'); if(!r.ok) return;
  const d = r.data;
  document.getElementById('stats').innerHTML = [
    ['Clinics (tenants)',d.tenants],['Active clinics',d.active],['Total revenue',UI.money(d.revenue)],['Bank payments pending',d.pending]
  ].map(([l,n])=>`<div class="stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('');
}

async function loadTenants(q){
  const r = await http.get('/api/admin/tenants');
  let rows = r.data||[];
  if(q) rows = rows.filter(t => (t.name+' '+t.owner_email).toLowerCase().includes(q.toLowerCase()));
  UI.table(document.getElementById('tbl-ten'), rows, [
    {label:'Clinic',key:'name'},{label:'Owner email',key:'owner_email'},{label:'Plan',key:'plan'},
    {label:'Status',render:x=>UI.badge(x.status)},
    {label:'Valid until',render:x=>x.subscription_end?new Date(x.subscription_end).toLocaleDateString():'-'},
  ], x => `
    <button class="btn btn-sm" onclick="setTenant(${x.id},'active')">Activate</button>
    <button class="btn btn-sm btn-accent" onclick="setTenant(${x.id},'suspended')">Suspend</button>
    <button class="btn btn-sm btn-outline" onclick="setTenant(${x.id},'pending_payment')">Unpaid</button>`);
}
document.getElementById('q-ten').oninput = UI.debounce(e => loadTenants(e.target.value));
window.setTenant = async (id, status) => {
  const r = await http.put('/api/admin/tenants/status', {id, status});
  toast(r.ok ? 'Tenant updated' : r.error, !r.ok);
  loadTenants(); loadDash();
};

async function loadPlans(){
  const r = await http.get('/api/admin/plans');
  UI.table(document.getElementById('tbl-plan'), r.data||[], [
    {label:'Plan',key:'name'},{label:'Price',render:x=>UI.money(x.price_pkr)},{label:'Interval',key:'interval'},
  ], x => `<button class="btn btn-sm btn-outline" onclick="editPlan(${x.id})">Edit</button>`);
}
window.editPlan = async id => {
  const r = await http.get('/api/admin/plans');
  const p = r.data.find(x=>x.id===id);
  const name = prompt('Plan name', p.name); if(name===null) return;
  const price = prompt('Price (PKR)', p.price_pkr); if(price===null) return;
  const res = await http.put('/api/admin/plans', {id, name, price_pkr: price});
  toast(res.ok?'Plan saved':res.error, !res.ok); loadPlans();
};

async function loadPayments(q){
  const r = await http.get('/api/admin/payments');
  let rows = r.data||[];
  if(q) rows = rows.filter(p => (p.tenant_name+' '+p.status+' '+p.method+' '+p.note).toLowerCase().includes(q.toLowerCase()));
  UI.table(document.getElementById('tbl-pay'), rows, [
    {label:'Date',key:'date'},{label:'Clinic',key:'tenant_name'},{label:'Amount',render:x=>UI.money(x.amount)},
    {label:'Method',key:'method'},{label:'Status',render:x=>UI.badge(x.status)},{label:'Note',key:'note'}
  ], x => x.status==='pending_approval'
    ? `<button class="btn btn-sm" onclick="approvePay(${x.id})">Approve</button> <button class="btn btn-sm btn-danger" onclick="rejectPay(${x.id})">Reject</button>`
    : '-');
}
document.getElementById('q-pay').oninput = UI.debounce(e => loadPayments(e.target.value));
window.approvePay = async id => { const r = await http.put('/api/admin/payments/approve',{id}); toast(r.ok?'Approved and tenant activated':r.error, !r.ok); loadPayments(); loadDash(); };
window.rejectPay = async id => { const r = await http.put('/api/admin/payments/reject',{id}); toast(r.ok?'Rejected':r.error, !r.ok); loadPayments(); };

async function loadContacts(){
  const r = await http.get('/api/admin/contacts');
  UI.table(document.getElementById('tbl-con'), r.data||[], [
    {label:'Name',key:'name'},{label:'Email',key:'email'},{label:'Phone',key:'phone'},{label:'Message',key:'message'},
    {label:'Date',render:x=>new Date(x.created).toLocaleString()}
  ]);
}

function toast(text, err){ UI.msg(document.getElementById('toast'), text, err?'err':'ok'); }
show(location.hash.slice(1) || 'dashboard');