/* services/billing.js - bills/payments, subscriptions, contact form, super admin actions */
(function(){
  const DAY = 86400000;

  // ---------- Bills (payments) ----------
  API.route('GET','/api/payments', async (b,ctx) => {
    if(!ctx.session || ctx.session.role==='superadmin') API.fail('Not allowed',403);
    let rows = DB.list('payments', ctx.tenantId);
    if(ctx.session.role==='patient') rows = rows.filter(r => r.patient_id === ctx.session.patient_id);
    if(b.q) rows = rows.filter(r => [r.patient_name, r.status, r.note].join(' ').toLowerCase().includes(b.q.toLowerCase()));
    return CLINIC_HELPERS.enrich(rows);
  });
  API.route('POST','/api/payments', async (b,ctx) => {
    if(!ctx.session || !['receptionist'].includes(ctx.session.role)) API.fail('Only receptionist can create bills',403);
    CLINIC_HELPERS.requireFields(b,['patient_id','amount']);
    return DB.insert('payments',{ patient_id:+b.patient_id, amount:+b.amount, status:b.status||'unpaid', method:b.method||'cash', note:b.note||'', date:new Date().toISOString().slice(0,10) }, ctx.tenantId);
  });
  API.route('PUT','/api/payments/update', async (b,ctx) => {
    if(!ctx.session || ctx.session.role!=='receptionist') API.fail('Not allowed',403);
    const o={...b}; delete o.id;
    const r = DB.update('payments', b.id, o, ctx.tenantId); if(!r) API.fail('Not found',404); return r;
  });
  API.route('DELETE','/api/payments/delete', async (b,ctx) => {
    if(!ctx.session || ctx.session.role!=='receptionist') API.fail('Not allowed',403);
    return { deleted: DB.remove('payments', b.id, ctx.tenantId) };
  });

  // ---------- Subscription payment for a tenant (PKR 6,000 / month) ----------
  // method: jazzcash | easypaisa | card  -> instant "gateway" success (simulated)
  // method: bank -> stays pending until super admin approves
  API.route('POST','/api/subscription/pay', async (b,ctx) => {
    if(!ctx.session || ctx.session.role!=='receptionist') API.fail('Only the clinic owner can pay',403);
    const t = DB.get('tenants', ctx.tenantId);
    if(!t) API.fail('Tenant not found',404);
    const plan = DB.list('plans', undefined)[0];
    const method = b.method || 'jazzcash';
    if(method === 'bank'){
      const p = DB.insert('payments', { kind:'subscription', amount:plan.price_pkr, method:'bank', status:'pending_approval', note: b.reference ? 'Bank ref: '+b.reference : 'Bank transfer', date:new Date().toISOString().slice(0,10) }, ctx.tenantId);
      return { status:'pending_approval', message:'Bank transfer received. Super admin will approve it shortly.', payment:p };
    }
    const p = DB.insert('payments', { kind:'subscription', amount:plan.price_pkr, method, status:'paid', note:'Online payment ('+method+')', date:new Date().toISOString().slice(0,10) }, ctx.tenantId);
    activateTenant(t.id);
    return { status:'paid', message:'Payment successful. Your clinic is active for 30 days.', payment:p };
  });

  function activateTenant(tenantId){
    const t = DB.get('tenants', tenantId);
    const base = t.subscription_end && new Date(t.subscription_end) > new Date() ? new Date(t.subscription_end) : new Date();
    DB.update('tenants', tenantId, { status:'active', subscription_end: new Date(base.getTime()+30*DAY).toISOString() }, undefined);
  }

  // ---------- Contact form (public, saved to database) ----------
  API.route('POST','/api/contact', async (b) => {
    CLINIC_HELPERS.requireFields(b,['name','email','message']);
    return DB.insert('contacts', { name:b.name, email:b.email, phone:b.phone||'', message:b.message }, undefined);
  });

  // ---------- Super admin ----------
  function needAdmin(ctx){ if(!ctx.session || ctx.session.role!=='superadmin') API.fail('Super admin only',403); }
  API.route('GET','/api/admin/tenants', async (_b,ctx) => { needAdmin(ctx); return DB.list('tenants', undefined).map(t => ({ ...t, plan:'Standard', status_label:t.status })); });
  API.route('PUT','/api/admin/tenants/status', async (b,ctx) => {
    needAdmin(ctx);
    if(b.status==='active') activateTenant(b.id);
    else DB.update('tenants', b.id, { status:b.status }, undefined);
    return DB.get('tenants', b.id);
  });
  API.route('PUT','/api/admin/plans', async (b,ctx) => {
    needAdmin(ctx);
    const d = DB.raw(); const p = d.plans.find(x=>x.id===Number(b.id));
    if(!p) API.fail('Plan not found',404);
    if(b.price_pkr) p.price_pkr = +b.price_pkr; if(b.name) p.name = b.name;
    DB.write(d); return p;
  });
  API.route('GET','/api/admin/plans', async (_b,ctx) => { needAdmin(ctx); return DB.list('plans', undefined); });
  API.route('GET','/api/admin/payments', async (_b,ctx) => { needAdmin(ctx); return DB.list('payments', undefined).map(p=>({ ...p, tenant_name:(DB.get('tenants',p.tenant_id)||{}).name||'' })); });
  API.route('PUT','/api/admin/payments/approve', async (b,ctx) => {
    needAdmin(ctx);
    const p = DB.get('payments', b.id, undefined); if(!p) API.fail('Not found',404);
    DB.update('payments', b.id, { status:'paid' }, undefined);
    activateTenant(p.tenant_id);
    return { approved:true };
  });
  API.route('PUT','/api/admin/payments/reject', async (b,ctx) => {
    needAdmin(ctx); DB.update('payments', b.id, { status:'rejected' }, undefined); return { rejected:true };
  });
  API.route('GET','/api/admin/contacts', async (_b,ctx) => { needAdmin(ctx); return DB.list('contacts', undefined); });
  API.route('GET','/api/admin/stats', async (_b,ctx) => {
    needAdmin(ctx);
    const t = DB.list('tenants', undefined);
    const pays = DB.list('payments', undefined).filter(p=>p.status==='paid');
    return { tenants:t.length, active:t.filter(x=>x.status==='active').length, revenue: pays.reduce((s,p)=>s+Number(p.amount||0),0), pending: DB.list('payments',undefined).filter(p=>p.status==='pending_approval').length };
  });
})();