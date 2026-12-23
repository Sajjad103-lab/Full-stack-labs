import { $, esc } from '../utils/dom.js';
import { session } from '../services/session.service.js';
import { authService } from '../services/auth.service.js';
import { cartService } from '../services/cart.service.js';

const setBadge = (n) => { const b = $('#cartBadge'); if (b) b.textContent = n; };

export function renderNavbar() {
  const user = session.user();
  const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const profile = icon('M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0');
  const account = session.isLoggedIn()
    ? `<details class="account"><summary aria-label="Account">${profile}</summary>
        <div>Hi, ${esc(user.name.split(' ')[0])}<br><a href="#" id="logoutLink">Log out</a></div></details>`
    : `<a href="login.html" aria-label="Log in">${profile}</a>`;
  const home = document.body.dataset.page === 'home' ? '' : 'index.html';
  $('#navbar').innerHTML = `
    <nav class="kk-nav"><div class="container bar">
      <a class="brand" href="index.html">Kettle &amp; Kiln</a>
      <div id="mainNav">
        <a href="${home}#shop" data-filter="All">Shop All</a>
        <a href="${home}?category=Tea#shop" data-filter="Tea">Tea Blends</a>
        <a href="${home}?category=Teaware#shop" data-filter="Teaware">Teaware</a>
        <a href="${home}#journal">Journal</a>
        <a href="${home}#reviews">Reviews</a>
        <a class="join" href="${session.isLoggedIn() ? home+'#reviews' : 'signup.html'}">Join Community</a>
      </div>
      <div class="tools">
        <a href="${home}?search#shop" data-filter="search" aria-label="Search">${icon('M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6')}</a>
        ${account}
        <a class="bag" href="cart.html">${icon('M5 7h14l2 14H3L5 7M9 10V6a3 3 0 0 1 6 0v4')} <span>Cart (<span id="cartBadge" aria-live="polite">0</span>)</span></a>
        <button id="menu" aria-label="Menu" aria-controls="mainNav" aria-expanded="false">&#9776;</button>
      </div>
    </div></nav>`;

  const menu = $('#menu');
  menu.onclick = () => menu.setAttribute('aria-expanded', $('#mainNav').classList.toggle('open'));
  $('.kk-nav').onclick = event => {
    const link = event.target.closest('a');
    if (!link) return;
    $('#mainNav').classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    if (!home && link.dataset.filter && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      document.dispatchEvent(new CustomEvent('catalog:filter', { detail: link.dataset.filter }));
      $('#shop').scrollIntoView();
    }
  };

  $('#logoutLink')?.addEventListener('click', async (e) => {
    e.preventDefault();
    await authService.logout();
    location.href = 'index.html';
  });

  // Badge follows every cart change; load the saved cart once for logged-in users.
  document.addEventListener('cart:changed', (e) => setBadge(cartService.count(e.detail)));
  if (session.isLoggedIn() && !['cart', 'checkout'].includes(document.body.dataset.page)) {
    cartService.get().catch((err) => {
      if (err.status === 401) {
        session.clear();
        location.reload();
      }
    });
  }
}
