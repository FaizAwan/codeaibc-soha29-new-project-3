/* db.js - Simulated database layer.
   Stores every table in localStorage as JSON. Every row has tenant_id so
   a tenant only ever sees its own rows (checked in every query below).
   This mirrors the Django/PostgreSQL schema in server/. */
const DB = (() => {
  const KEY = 'codeaibc_clinic_db_v1';
  const TABLES = ['tenants','users','plans','patients','doctors','appointments','visits','prescriptions','payments','contacts'];

  function load(){
    let raw = localStorage.getItem(KEY);
    if(!raw){
      const init = {};
      TABLES.forEach(t => init[t] = []);
      init.plans = [{ id:1, name:'Standard', price_pkr:6000, interval:'month', active:true }];
      init.users = [{ id:1, tenant_id:null, role:'superadmin', name:'Super Admin', email:'admin@codeaibc.com', password:'admin123', created:now() }];
      init._seq = {};
      localStorage.setItem(KEY, JSON.stringify(init));
      raw = localStorage.getItem(KEY);
    }
    return JSON.parse(raw);
  }
  function save(d){ localStorage.setItem(KEY, JSON.stringify(d)); }
  function now(){ return new Date().toISOString(); }
  function nextId(d, table){
    d._seq[table] = (d._seq[table]||0) + 1;
    return d._seq[table];
  }

  // Simple password hashing (demo only; the Django backend uses PBKDF2 via Django's hashers)
  async function hash(text){
    const buf = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }

  // Generic CRUD scoped to a tenant (tenantId = null only for super admin tables)
  function list(table, tenantId, filter){
    const d = load();
    return d[table].filter(r => (tenantId===undefined || r.tenant_id === tenantId) && (!filter || filter(r)));
  }
  function get(table, id, tenantId){
    const d = load();
    return d[table].find(r => r.id === Number(id) && (tenantId===undefined || r.tenant_id === tenantId)) || null;
  }
  function insert(table, data, tenantId){
    const d = load();
    const row = { id: nextId(d, table), tenant_id: tenantId===undefined ? null : tenantId, ...data, created: now() };
    d[table].push(row);
    save(d);
    return row;
  }
  function update(table, id, data, tenantId){
    const d = load();
    const row = d[table].find(r => r.id === Number(id) && (tenantId===undefined || r.tenant_id === tenantId));
    if(!row) return null;
    Object.assign(row, data, { updated: now() });
    save(d);
    return row;
  }
  function remove(table, id, tenantId){
    const d = load();
    const before = d[table].length;
    d[table] = d[table].filter(r => !(r.id === Number(id) && (tenantId===undefined || r.tenant_id === tenantId)));
    save(d);
    return d[table].length < before;
  }
  function raw(){ return load(); }
  function write(d){ save(d); }

  return { load, save, list, get, insert, update, remove, hash, now, raw, write, TABLES };
})();