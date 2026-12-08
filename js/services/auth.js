/* services/auth.js - signup, login, logout, subscription check */
(function(){
  const DAY = 86400000;

  API.route('POST','/api/auth/signup', async (b) => {
    if(!b.clinic_name || !b.name || !b.email || !b.password) API.fail('All fields are required');
    if(b.password.length < 6) API.fail('Password must be at least 6 characters');
    const email = b.email.trim().toLowerCase();
    if(DB.list('users', undefined).some(u => u.email === email)) API.fail('This email is already registered', 409);

    const tenant = DB.insert('tenants', {
      name: b.clinic_name,
      owner_email: email,
      status: 'pending_payment',
      subscription_end: null,
      plan_id: 1,
    }, undefined);
    // tenants table is not tenant-scoped; its id is the tenant id
    const pwHash = await DB.hash(b.password);
    DB.insert('users', { role:'receptionist', name:b.name, email, password_hash:pwHash, tenant_id: tenant.id, is_owner:true }, tenant.id);
    return { message:'Account created. Please complete payment to activate your clinic.', tenant_id: tenant.id };
  });

  API.route('POST','/api/auth/login', async (b) => {
    const email = (b.email||'').trim().toLowerCase();
    const pwHash = await DB.hash(b.password||'');
    const d = DB.raw();
    // Super admin (demo account uses plain password for easy testing)
    const sa = d.users.find(u => u.role === 'superadmin' && u.email === email && (u.password === b.password || u.password_hash === pwHash));
    if(sa){
      const s = { user_id: sa.id, role:'superadmin', name: sa.name, email: sa.email, tenant_id: null };
      API.setSession(s); return { session: s, redirect:'admin/index.html' };
    }
    const user = d.users.find(u => u.email === email && u.password_hash === pwHash && u.tenant_id);
    if(!user) API.fail('Wrong email or password', 401);
    const tenant = d.tenants.find(t => t.id === user.tenant_id);
    // Subscription gate: block unpaid or expired tenants
    if(user.role !== 'patient' && user.is_owner !== undefined){
      const status = subscriptionStatus(tenant);
      if(!status.active){
        API.setSession({ user_id:user.id, role:user.role, name:user.name, tenant_id: tenant.id, blocked:true });
        return { session:null, redirect:'app/blocked.html', blocked:true, reason: status.reason };
      }
    }
    const s = { user_id:user.id, role:user.role, name:user.name, email:user.email, tenant_id:tenant.id, doctor_id:user.doctor_id||null, patient_id:user.patient_id||null };
    API.setSession(s);
    return { session:s, redirect: dashboardFor(user.role) };
  });

  API.route('POST','/api/auth/logout', async () => { API.clearSession(); return { redirect:'../login.html' }; });

  // Subscription helper: active only if status=active and not expired
  function subscriptionStatus(tenant){
    if(!tenant) return { active:false, reason:'Clinic not found' };
    if(tenant.status === 'suspended') return { active:false, reason:'Account suspended by admin' };
    if(tenant.status !== 'active') return { active:false, reason:'Subscription unpaid. Pay PKR 6,000 to activate.' };
    if(!tenant.subscription_end || new Date(tenant.subscription_end) < new Date()) return { active:false, reason:'Subscription expired. Please renew.' };
    return { active:true };
  }
  function dashboardFor(role){
    return { receptionist:'app/receptionist.html', doctor:'app/doctor.html', patient:'app/patient.html', superadmin:'admin/index.html' }[role] || 'login.html';
  }

  window.SUB = { subscriptionStatus, dashboardFor, DAY };
})();