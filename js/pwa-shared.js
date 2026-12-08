/* shared.js - loads the mobile menu for the public site header */
document.addEventListener('DOMContentLoaded', () => {
  const burger = document.getElementById('public-menu');
  const links = document.getElementById('public-links');
  if(burger && links) burger.onclick = () => links.classList.toggle('open');
  // highlight the current page link
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    if(a.getAttribute('href') === here) a.classList.add('active');
  });
});