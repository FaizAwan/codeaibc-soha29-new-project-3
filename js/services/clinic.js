/* services/clinic.js - patients, doctors, appointments (slot-safe), visits, prescriptions, dashboard stats */
(function(){
  const scope = (ctx) => ctx.tenantId;
  const need = (ctx, roles) => { if(!ctx.session) API.fail('Please log in',401); if(roles && !roles.includes(ctx.session.role)) API.fail('Not allowed for your role',403); };

  // ---------- Patients ----------
  API.route('GET','/api/patients', async (b,ctx) => { need(ctx,['receptionist','doctor']); return filterList('patients', ctx, b.q, ['name','phone','cnic']); });
  API.route('POST','/api/patients', async (b,ctx) => { need(ctx,['receptionist']); requireFields(b,['name','phone']); return DB.insert('patients',{ name:b.name, age:+b.age||0, gender:b.gender||'', phone:b.phone, cnic:b.cnic||'', address:b.address||'', email:b.email||'' }, scope(ctx)); });
  API.route('PUT','/api/patients/update', async (b,ctx) => { need(ctx,['receptionist']); const r = DB.update('patients', b.id, clean(b), scope(ctx)); if(!r) API.fail('Not found',404); return r; });
  API.route('DELETE','/api/patients/delete', async (b,ctx) => { need(ctx,['receptionist']); return { deleted: DB.remove('patients', b.id, scope(ctx)) }; });

  // ---------- Doctors ----------
  API.route('GET','/api/doctors', async (b,ctx) => { need(ctx); return filterList('doctors', ctx, b.q, ['name','specialty']); });
  API.route('POST','/api/doctors', async (b,ctx) => { need(ctx,['receptionist']); requireFields(b,['name','specialty']); return DB.insert('doctors',{ name:b.name, specialty:b.specialty, phone:b.phone||'', fee:+b.fee||0, email:b.email||'' }, scope(ctx)); });
  API.route('PUT','/api/doctors/update', async (b,ctx) => { need(ctx,['receptionist']); const r = DB.update('doctors', b.id, clean(b), scope(ctx)); if(!r) API.fail('Not found',404); return r; });
  API.route('DELETE','/api/doctors/delete', async (b,ctx) => { need(ctx,['receptionist']); return { deleted: DB.remove('doctors', b.id, scope(ctx)) }; });

  // ---------- Appointments & tokens ----------
  function slotTaken(tenantId, doctorId, date, time, exceptId){
    return DB.list('appointments', tenantId, a =>
      a.doctor_id === Number(doctorId) && a.date === date && a.time === time && a.status !== 'cancelled' && a.id !== Number(exceptId||0)
    ).length > 0;
  }
  API.route('GET','/api/appointments', async (b,ctx) => {
    need(ctx,['receptionist','doctor','patient']);
    let rows = DB.list('appointments', scope(ctx));
    if(ctx.session.role==='doctor') rows = rows.filter(r => r.doctor_id === ctx.session.doctor_id);
    if(ctx.session.role==='patient') rows = rows.filter(r => r.patient_id === ctx.session.patient_id);
    if(b.q) rows = rows.filter(r => matchText(r, b.q, ['patient_name','doctor_name','date','token']));
    return enrich(rows).sort((x,y)=> (x.date+x.time).localeCompare(y.date+y.time));
  });
  API.route('POST','/api/appointments', async (b,ctx) => {
    need(ctx,['receptionist','patient']);
    requireFields(b,['patient_id','doctor_id','date','time']);
    if(slotTaken(scope(ctx), b.doctor_id, b.date, b.time)) API.fail('This time slot is already booked for this doctor. Pick another time.', 409);
    const tokenNo = DB.list('appointments', scope(ctx), a => a.date === b.date && a.doctor_id === Number(b.doctor_id)).length + 1;
    return DB.insert('appointments',{ patient_id:+b.patient_id, doctor_id:+b.doctor_id, date:b.date, time:b.time, token:'T-'+String(tokenNo).padStart(3,'0'), status:'booked', reason:b.reason||'' }, scope(ctx));
  });
  API.route('PUT','/api/appointments/update', async (b,ctx) => {
    need(ctx,['receptionist','doctor']);
    const cur = DB.get('appointments', b.id, scope(ctx)); if(!cur) API.fail('Not found',404);
    if(b.date && b.time && b.doctor_id && slotTaken(scope(ctx), b.doctor_id, b.date, b.time, b.id)) API.fail('This slot is already booked.', 409);
    return DB.update('appointments', b.id, clean(b), scope(ctx));
  });
  API.route('DELETE','/api/appointments/delete', async (b,ctx) => { need(ctx,['receptionist']); return { deleted: DB.remove('appointments', b.id, scope(ctx)) }; });

  // ---------- Visits (patient history) ----------
  API.route('GET','/api/visits', async (b,ctx) => {
    need(ctx,['receptionist','doctor','patient']);
    let rows = DB.list('visits', scope(ctx));
    if(ctx.session.role==='patient') rows = rows.filter(r => r.patient_id === ctx.session.patient_id);
    if(ctx.session.role==='doctor') rows = rows.filter(r => r.doctor_id === ctx.session.doctor_id);
    if(b.q) rows = rows.filter(r => matchText(r, b.q, ['patient_name','diagnosis','date']));
    return enrich(rows);
  });
  API.route('POST','/api/visits', async (b,ctx) => { need(ctx,['doctor']); requireFields(b,['patient_id','date']); return DB.insert('visits',{ patient_id:+b.patient_id, doctor_id:ctx.session.doctor_id, date:b.date, diagnosis:b.diagnosis||'', notes:b.notes||'' }, scope(ctx)); });
  API.route('PUT','/api/visits/update', async (b,ctx) => { need(ctx,['doctor']); const r = DB.update('visits', b.id, clean(b), scope(ctx)); if(!r) API.fail('Not found',404); return r; });
  API.route('DELETE','/api/visits/delete', async (b,ctx) => { need(ctx,['doctor']); return { deleted: DB.remove('visits', b.id, scope(ctx)) }; });

  // ---------- Prescriptions ----------
  API.route('GET','/api/prescriptions', async (b,ctx) => {
    need(ctx,['doctor','patient','receptionist']);
    let rows = DB.list('prescriptions', scope(ctx));
    if(ctx.session.role==='patient') rows = rows.filter(r => r.patient_id === ctx.session.patient_id);
    if(ctx.session.role==='doctor') rows = rows.filter(r => r.doctor_id === ctx.session.doctor_id);
    if(b.q) rows = rows.filter(r => matchText(r, b.q, ['patient_name','medicine','date']));
    return enrich(rows);
  });
  API.route('POST','/api/prescriptions', async (b,ctx) => { need(ctx,['doctor']); requireFields(b,['patient_id','medicine']); return DB.insert('prescriptions',{ patient_id:+b.patient_id, doctor_id:ctx.session.doctor_id, medicine:b.medicine, dosage:b.dosage||'', days:+b.days||0, date:b.date||new Date().toISOString().slice(0,10) }, scope(ctx)); });
  API.route('PUT','/api/prescriptions/update', async (b,ctx) => { need(ctx,['doctor']); const r = DB.update('prescriptions', b.id, clean(b), scope(ctx)); if(!r) API.fail('Not found',404); return r; });
  API.route('DELETE','/api/prescriptions/delete', async (b,ctx) => { need(ctx,['doctor']); return { deleted: DB.remove('prescriptions', b.id, scope(ctx)) }; });

  // ---------- Dashboard ----------
  API.route('GET','/api/dashboard', async (_b,ctx) => {
    need(ctx,['receptionist','doctor','patient']);
    const t = scope(ctx), today = new Date().toISOString().slice(0,10);
    const appts = DB.list('appointments', t);
    const pays = DB.list('payments', t);
    return {
      patients: DB.list('patients', t).length,
      doctors: DB.list('doctors', t).length,
      appointments_today: appts.filter(a=>a.date===today && a.status!=='cancelled').length,
      appointments_total: appts.length,
      visits: DB.list('visits', t).length,
      prescriptions: DB.list('prescriptions', t).length,
      revenue: pays.filter(p=>p.status==='paid').reduce((s,p)=>s+Number(p.amount||0),0),
      pending_bills: pays.filter(p=>p.status!=='paid').reduce((s,p)=>s+Number(p.amount||0),0),
    };
  });

  // ---------- helpers ----------
  function requireFields(b, fields){ fields.forEach(f => { if(b[f]===undefined||b[f]===null||String(b[f]).trim()==='') API.fail('Missing field: '+f); }); }
  function clean(b){ const o={...b}; delete o.id; return o; }
  function matchText(row, q, keys){ q = q.toLowerCase(); return keys.some(k => String(row[k]||'').toLowerCase().includes(q)); }
  function filterList(table, ctx, q, keys){
    let rows = DB.list(table, scope(ctx));
    if(q) rows = rows.filter(r => matchText(r, q, keys));
    return rows;
  }
  // attach patient_name and doctor_name for display
  function enrich(rows){
    const d = DB.raw();
    return rows.map(r => ({
      ...r,
      patient_name: (d.patients.find(p=>p.id===r.patient_id && p.tenant_id===r.tenant_id)||{}).name || '',
      doctor_name:  (d.doctors.find(x=>x.id===r.doctor_id && x.tenant_id===r.tenant_id)||{}).name || '',
    }));
  }
  window.CLINIC_HELPERS = { enrich, requireFields };
})();