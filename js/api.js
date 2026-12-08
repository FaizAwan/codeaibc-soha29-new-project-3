/* api.js - AJAX layer. All actions go through fetch() and return JSON-like objects,
   just like a real REST API. Backend handlers live in js/services/*.js */
const API = (() => {
  const SESSION_KEY = 'codeaibc_clinic_session';

  function getSession(){
    const s = localStorage.getItem(SESSION_KEY);
    return s ? JSON.parse(s) : null;
  }
  function setSession(s){ localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
  function clearSession(){ localStorage.removeItem(SESSION_KEY); }

  // Route table: "METHOD /path" -> handler(body, ctx)
  const routes = {};
  function route(method, path, handler){ routes[method + ' ' + path] = handler; }

  // fetch-like request. Handlers are async and run in the browser (simulated server)
  async function request(method, path, body){
    const session = getSession();
    const ctx = { session, tenantId: session ? session.tenant_id : null, user: session };
    const handler = routes[method + ' ' + path];
    if(!handler){
      return { ok:false, status:404, error:'Route not found: ' + method + ' ' + path };
    }
    try{
      const data = await handler(body || {}, ctx);
      return { ok:true, status:200, data };
    }catch(e){
      return { ok:false, status:e.status || 400, error: e.message || 'Something went wrong' };
    }
  }

  function fail(msg, status){ const e = new Error(msg); e.status = status || 400; throw e; }

  return { request, route, getSession, setSession, clearSession, fail };
})();

// Convenience JSON-style helpers used by all pages
const http = {
  get: (path, body) => API.request('GET', path, body),
  post: (path, body) => API.request('POST', path, body),
  put: (path, body) => API.request('PUT', path, body),
  del: (path, body) => API.request('DELETE', path, body),
};