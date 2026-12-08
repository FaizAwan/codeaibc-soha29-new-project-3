/* ui.js - small helpers shared by all pages: toast/messages, modal, tables, table rendering, auth guard */
const UI = (() => {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function msg(el, text, type){
    el.className = 'msg show ' + (type==='ok' ? 'ok' : 'err');
    el.textContent = text;
    clearTimeout(el._t); el._t = setTimeout(()=> el.classList.remove('show'), 4000);
  }
  function money(n){ return 'PKR ' + Number(n||0).toLocaleString('en-PK'); }
  function badge(status){
    const map = { booked:'b-blue', done:'b-green', cancelled:'b-red', paid:'b-green', unpaid:'b-red', pending_approval:'b-yellow', active:'b-green', pending_payment:'b-yellow', suspended:'b-red', expired:'b-red', rejected:'b-red' };
    return `<span class="badge ${map[status]||'b-gray'}">${esc(String(status||'').replace('_',' '))}</span>`;
  }
  // Modal form: fields = [{name,label,type,options?}]
  function openModal(title, fields, values, onSubmit){
    const bg = document.getElementById('modal-bg') || createModal();
    bg.querySelector('h2').textContent = title;
    const form = bg.querySelector('form');
    form.innerHTML = fields.map(f => {
      const v = values && values[f.name] !== undefined ? values[f.name] : '';
      let input;
      if(f.type==='select') input = `<select name="${f.name}">` + f.options.map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(v)?'selected':''}>${esc(o.label)}</option>`).join('') + '</select>';
      else if(f.type==='textarea') input = `<textarea name="${f.name}">${esc(v)}</textarea>`;
      else input = `<input name="${f.name}" type="${f.type||'text'}" value="${esc(v)}" ${f.required?'required':''}>`;
      return `<div class="form-group"><label>${esc(f.label)}</label>${input}</div>`;
    }).join('') + `<div class="msg" id="modal-msg"></div><div class="form-actions"><button class="btn" type="submit">Save</button><button class="btn btn-outline" type="button" data-close>Cancel</button></div>`;
    bg.classList.add('show');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await onSubmit(data);
      if(res && res.ok===false) msg(form.querySelector('#modal-msg'), res.error, 'err');
      else bg.classList.remove('show');
    };
  }
  function createModal(){
    const bg = document.createElement('div');
    bg.id = 'modal-bg'; bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><h2></h2><form></form></div>`;
    bg.addEventListener('click', e => { if(e.target===bg || e.target.hasAttribute('data-close')) bg.classList.remove('show'); });
    document.body.appendChild(bg);
    return bg;
  }
  function confirmDel(text){ return window.confirm(text || 'Delete this record? This cannot be undone.'); }

  // Sidebar links and role guard for app pages
  function guard(allowedRoles){
    const s = API.getSession();
    if(!s){ location.href = '../login.html'; return null; }
    if(allowedRoles && !allowedRoles.includes(s.role)){ location.href = '../login.html'; return null; }
    return s;
  }
  function logoutBtn(){
    const a = document.getElementById('logout');
    if(a) a.onclick = async (e) => { e.preventDefault(); const r = await http.post('/api/auth/logout'); location.href = r.data.redirect; };
  }
  function sidebar(links, active){
    const nav = document.getElementById('nav');
    if(!nav) return;
    nav.innerHTML = links.map(l => `<a href="${l.href}" class="${l.key===active?'active':''}">${l.icon} ${l.label}</a>`).join('') + '<a id="logout" href="#">🚪 Logout</a>';
    logoutBtn();
    const burger = document.getElementById('menu-btn');
    if(burger) burger.onclick = () => document.getElementById('sidebar').classList.toggle('open');
  }
  // Renders a simple data table with headers and row builder
  function table(el, rows, cols, actions){
    if(!rows.length){ el.innerHTML = '<div class="empty">No records found.</div>'; return; }
    el.innerHTML = `<table><thead><tr>${cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}${actions?'<th class="no-print">Actions</th>':''}</tr></thead><tbody>${
      rows.map(r => `<tr>${cols.map(c=>`<td>${c.render? c.render(r) : esc(r[c.key])}</td>`).join('')}${actions?`<td class="no-print">${actions(r)}</td>`:''}</tr>`).join('')
    }</tbody></table>`;
  }
  // Debounce helper for live search
  function debounce(fn, ms){ let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a), ms||300); }; }

  return { esc, msg, money, badge, openModal, confirmDel, guard, sidebar, table, debounce, logoutBtn };
})();