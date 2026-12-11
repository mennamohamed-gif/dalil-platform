/* ===== شل التطبيق للصفحات الداخلية (المحل، تتبع الطلب) =====
   بيضيف شريط تطبيق فيه رجوع واسم الصفحة، وبيسيب منطق الصفحة نفسه زي ما هو. */
(function () {
  if (!document.documentElement.classList.contains('app-mode')) return;
  if (window.__dalilAppPage) return;
  window.__dalilAppPage = true;

  const titleOf = () => {
    const t = (document.title || '').split('—').pop().trim();
    return t || 'دليل';
  };

  document.body.classList.add('app-page');
  const bar = document.createElement('header');
  bar.className = 'app-bar app-bar-inner';
  bar.innerHTML = `
    <button class="ab-btn ab-back" aria-label="رجوع">${icon('back')}</button>
    <div class="ab-titles">
      <div class="ab-title" id="appPageTitle">${esc(titleOf())}</div>
      <div class="ab-sub" id="appPageSub"></div>
    </div>
    <div class="ab-actions"><button class="ab-btn ab-home" aria-label="الرئيسية">${icon('logo')}</button></div>`;
  document.body.insertBefore(bar, document.body.firstChild);
  window.__appPageBar = bar;

  bar.querySelector('.ab-back').addEventListener('click', () => {
    if (history.length > 1) history.back(); else location.href = '/';
  });
  bar.querySelector('.ab-home').addEventListener('click', () => { location.href = '/'; });

  const setTitle = (t) => {
    const n = document.getElementById('appPageTitle');
    if (n && t && n.textContent !== t) n.textContent = t;
  };
  const main = document.getElementById('main');
  if (main) {
    const obs = new MutationObserver(() => {
      const h1 = main.querySelector('h1');
      if (h1) {
        const clone = h1.cloneNode(true);
        clone.querySelectorAll('.store-cat, .badge, span.store-cat').forEach(n => n.remove());
        setTitle(clone.textContent.replace(/\s+/g, ' ').trim());
        obs.disconnect();
      }
    });
    obs.observe(main, { childList: true, subtree: true });
  }
  if (/track\.html/.test(location.pathname)) setTitle('تتبع طلبي');

  /* لوحة المحل: عنوان ثابت + زرارين للصفحة العامة والخروج في شريط التطبيق */
  if (/merchant\.html/.test(location.pathname)) {
    setTitle('لوحة المحل');
    const actions = bar.querySelector('.ab-actions');
    actions.insertAdjacentHTML('afterbegin', `<button class="ab-btn ab-store" aria-label="صفحة المحل">${icon('eye')}</button>`);
    actions.insertAdjacentHTML('afterbegin', `<button class="ab-btn ab-logout" aria-label="خروج">${icon('logout')}</button>`);
    bar.querySelector('.ab-store').addEventListener('click', () => {
      const a = document.querySelector('.side-nav a[href*="store.html"]');
      if (a) location.href = a.getAttribute('href');
    });
    bar.querySelector('.ab-logout').addEventListener('click', () => {
      const b = document.getElementById('logoutBtn');
      if (b) b.click();
    });
  }
})();
