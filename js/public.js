/* public.js - contact form (AJAX) and sign-up/login pages on the public site */
document.addEventListener('DOMContentLoaded', () => {
  // Contact form -> POST /api/contact (saved in the database)
  const contact = document.getElementById('contact-form');
  if(contact){
    contact.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(contact).entries());
      const res = await http.post('/api/contact', data);
      const m = document.getElementById('contact-msg');
      if(res.ok){ UI.msg(m,'Thank you! Your message has been saved. We will contact you soon.','ok'); contact.reset(); }
      else UI.msg(m, res.error, 'err');
    });
  }

  // Sign up
  const signup = document.getElementById('signup-form');
  if(signup){
    signup.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(signup).entries());
      const m = document.getElementById('signup-msg');
      const res = await http.post('/api/auth/signup', data);
      if(res.ok){
        UI.msg(m, res.data.message + ' Redirecting to login...', 'ok');
        setTimeout(()=> location.href='login.html', 1500);
      } else UI.msg(m, res.error, 'err');
    });
  }

  // Login
  const login = document.getElementById('login-form');
  if(login){
    login.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(login).entries());
      const m = document.getElementById('login-msg');
      const res = await http.post('/api/auth/login', data);
      if(!res.ok){ UI.msg(m, res.error, 'err'); return; }
      // Blocked tenants go to the paywall page
      location.href = res.data.redirect;
    });
  }
});