// Email-only sign-in. No password. Guests can try the app first.
// Switching account saves nothing extra: each account has its own namespace in localStorage.
const Account = (() => {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let onSwitch = () => {};

  function show() {
    document.getElementById('loginModal').hidden = false;
    setTimeout(() => document.getElementById('loginEmail').focus(), 50);
  }
  function hide() {
    document.getElementById('loginModal').hidden = true;
  }

  function renderBadge() {
    const id = Store.getAccount();
    const label = id === 'guest' ? 'Guest' : id;
    document.getElementById('accountEmail').textContent = label;
    document.getElementById('accountEmail').title = label;
  }

  function signIn(email) {
    Store.setAccount(email.trim().toLowerCase());
    renderBadge();
    hide();
    onSwitch();
  }

  function continueAsGuest() {
    Store.setAccount('guest');
    renderBadge();
    hide();
    onSwitch();
  }

  function init(switchCallback) {
    onSwitch = switchCallback;
    renderBadge();

    // First visit (no account chosen yet): show the welcome modal.
    let hasAccount = false;
    try { hasAccount = !!localStorage.getItem('cardstudio.account.v2'); } catch (e) {}
    if (!hasAccount) show();

    document.getElementById('loginForm').addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const err = document.getElementById('loginError');
      if (!EMAIL_RE.test(email.trim())) {
        err.hidden = false;
        return;
      }
      err.hidden = true;
      signIn(email);
    });
    document.getElementById('btnGuest').addEventListener('click', continueAsGuest);
    document.getElementById('btnSwitch').addEventListener('click', () => {
      document.getElementById('loginEmail').value = '';
      show();
    });
  }

  return { init, show, hide };
})();