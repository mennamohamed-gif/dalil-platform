/* ===== وضع التطبيق (موبايل) =====
   بيشتغل بس لما html ياخد كلاس app-mode (شاشة أصغر من 860px)،
   وبيبني شل التطبيق: هيدر + ٤ تابات + إعدادات. الكمبيوتر مش بيتأثر خالص. */
(function () {
  if (!document.documentElement.classList.contains('app-mode')) return;
  if (window.__dalilApp) return;
  window.__dalilApp = true;

  const S = { tab: 'home', cat: '', q: '', cats: [], stores: [], stats: null, ordersLoaded: false, geoMode: 'city', meta: null };
  const KEY = 'dalil_app_cfg';
  const CFG = (() => {
    try { return Object.assign({ auto: true, haptic: true }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return { auto: true, haptic: true }; }
  })();
  const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(CFG)); } catch (e) {} };
  const buzz = (ms) => { if (CFG.haptic && navigator.vibrate) { try { navigator.vibrate(ms || 8); } catch (e) {} } };
  const el = (id) => document.getElementById(id);

  const TABS = [
    { id: 'home', label: 'الرئيسية', ic: 'logo' },
    { id: 'stores', label: 'المحلات', ic: 'store' },
    { id: 'orders', label: 'طلباتي', ic: 'box' },
    { id: 'account', label: 'حسابي', ic: 'settings' },
  ];

  function shellHTML() {
    return `
    <div class="app-shell" id="appShell">
      <header class="app-bar">
        <div class="ab-mark">${icon('logo')}</div>
        <div>
          <div class="ab-title">دليل</div>
          <div class="ab-sub" id="abSub">كل حاجة حواليك في مكان واحد</div>
        </div>
        <div class="ab-actions">
          <button class="ab-btn" data-tab="orders" aria-label="طلباتي">${icon('box')}</button>
          <button class="ab-btn" data-tab="account" aria-label="الإعدادات">${icon('settings')}</button>
        </div>
      </header>

      <main class="app-body">
        <section class="app-panel on" data-panel="home">
          <div class="app-search">${icon('search')}<input id="homeQ" type="search" placeholder="دوّر على صيدلية، مطعم، دكتور..." autocomplete="off"></div>
          <div class="app-chips" id="homeChips"></div>
          <div id="homeGeo"></div>
          <div class="app-h"><b>الأماكن المتاحة</b><span id="homeCount"></span></div>
          <div class="app-list" id="homeList"></div>
        </section>

        <section class="app-panel" data-panel="stores">
          <div class="app-search">${icon('search')}<input id="storeQ" type="search" placeholder="دوّر بالمحل أو النوع" autocomplete="off"></div>
          <div class="app-chips" id="storeChips"></div>
          <div class="app-h"><b>كل المحلات</b><span id="storeCount"></span></div>
          <div class="app-list" id="storeList"></div>
        </section>

        <section class="app-panel" data-panel="orders">
          <div class="app-h"><b>طلباتي</b><span>بنتابعها لك لحظة بلحظة</span></div>
          <div class="app-search">${icon('box')}<input id="orderCode" type="text" placeholder="اكتب كود الطلب اللي وصلك بعد الشراء" autocomplete="off"></div>
          <div class="app-list" id="orderList"></div>
        </section>

        <section class="app-panel" data-panel="account">
          <div class="app-hero">
            <div class="ah-logo">${icon('logo')}</div>
            <div><b>دليل</b><span>الإصدار 1.0 — تطبيق الأندرويد والأيفون</span></div>
          </div>

          <div class="app-card">
            <button class="app-item" data-toggle="auto">
              <span class="ai-ic">${icon('clock')}</span>
              <span class="ai-t"><b>التحديث التلقائي</b><span>الصفحة تتحدّث لوحدها لما يحصل جديد</span></span>
              <span class="sw ${CFG.auto ? 'on' : ''}" id="swAuto"></span>
            </button>
            <button class="app-item" data-toggle="haptic">
              <span class="ai-ic">${icon('spark')}</span>
              <span class="ai-t"><b>اهتزاز عند اللمس</b><span>إحساس زي التطبيقات</span></span>
              <span class="sw ${CFG.haptic ? 'on' : ''}" id="swHaptic"></span>
            </button>
          </div>

          <div class="app-card">
            <a class="app-item" href="/merchant.html">
              <span class="ai-ic">${icon('store')}</span>
              <span class="ai-t"><b>سجّل محلك مجاناً</b><span>وخلّي المنطقة كلها توصلك</span></span>
              <span class="chev">${icon('back')}</span>
            </a>
            <a class="app-item" href="/downloads/dalil-app.apk" download>
              <span class="ai-ic">${icon('box')}</span>
              <span class="ai-t"><b>تحميل تطبيق أندرويد</b><span>ملف APK للأجهزة الأندرويد</span></span>
              <span class="chev">${icon('back')}</span>
            </a>
            <button class="app-item" data-act="install-ios">
              <span class="ai-ic">${icon('phone')}</span>
              <span class="ai-t"><b>تثبيت على الآيفون</b><span>من Safari: مشاركة ← إضافة إلى الشاشة الرئيسية</span></span>
              <span class="chev">${icon('back')}</span>
            </button>
          </div>

          <div class="app-card">
            <button class="app-item" data-act="clear-cache">
              <span class="ai-ic">${icon('trash')}</span>
              <span class="ai-t"><b>مسح الملفات المؤقتة</b><span>بيخفّف التطبيق من غير ما يمسح طلباتك</span></span>
              <span class="chev">${icon('back')}</span>
            </button>
            <button class="app-item" data-act="about">
              <span class="ai-ic">${icon('shield')}</span>
              <span class="ai-t"><b>عن دليل</b><span>الإصدار 1.0</span></span>
              <span class="chev">${icon('back')}</span>
            </button>
          </div>
        </section>
      </main>

      <nav class="app-tabs">
        ${TABS.map(t => `<button class="app-tab ${t.id === 'home' ? 'on' : ''}" data-tab="${t.id}">${icon(t.ic)}<span>${t.label}</span></button>`).join('')}
      </nav>
    </div>`;
  }

  /* ---------- عرض ---------- */
  function rowHTML(s) {
    const open = s.open_state !== 'closed';
    const rate = (+s.rating || 0).toFixed(1);
    return `<a class="app-row" href="/store.html?id=${encodeURIComponent(s.id)}">
      <span class="app-tile">${icon(s.category_icon || 'store')}</span>
      <span class="app-row-main">
        <b>${esc(s.name)}</b>
        <span>${esc(s.category_name || '')}${s.distance_km != null ? ' • ' + Geo.fmt(s.distance_km) + ' منك' : (s.address ? ' • ' + esc(s.address) : '')}</span>
      </span>
      <span class="app-row-side">
        <span class="app-pill ${open ? '' : 'off'}">${open ? 'مفتوح' : 'مقفول'}</span>
        <span class="app-rate">${icon('star')} ${rate}</span>
      </span>
    </a>`;
  }

  function geoLine() {
    if (!Geo.supported()) return '';
    const pos = Geo.cached();
    const meta = S.meta || {};
    if (!pos) return `<div class="app-geo">${icon('location')}<span>فعّل موقعك نشوف الأقرب ليك</span><button type="button" data-geo="ask">فعّل</button></div>`;
    if (S.geoMode === 'all') return `<div class="app-geo">${icon('location')}<span>كل الأماكن بالأقرب ليك</span><button type="button" data-geo="city">الأقرب ليك</button></div>`;
    if (meta.mode === 'city') return `<div class="app-geo">${icon('location')}<span>الأماكن في ${esc(meta.city || '')} — ${meta.nearby} مكان</span><button type="button" data-geo="all">كل الأماكن</button></div>`;
    if (meta.nearby) return `<div class="app-geo">${icon('location')}<span>${meta.nearby} مكان قريب منك خلال ${meta.radius_km} كم</span><button type="button" data-geo="city">المدينة</button></div>`;
    if (meta.filtered && !meta.nearby) {
      const far = meta.nearest_km != null ? 'أقرب مكان على بعد ' + Geo.fmt(meta.nearest_km) : 'لسه مفيش أماكن متسجّلة';
      return `<div class="app-geo">${icon('location')}<span>مفيش حاجة قريبة منك — ${far}</span><button type="button" data-geo="all">كل الأماكن</button></div>`;
    }
    return '';
  }

  function filtered() {
    const q = S.q.trim();
    return S.stores.filter(s => {
      if (S.cat && s.category_id !== S.cat) return false;
      if (q && !((s.name || '').includes(q) || (s.description || '').includes(q) || (s.category_name || '').includes(q))) return false;
      return true;
    });
  }

  function renderChips() {
    const all = [{ id: '', name: 'الكل', icon: 'grid' }].concat(S.cats);
    const html = all.map(c => `<button class="app-chip ${S.cat === c.id ? 'on' : ''}" data-cat="${esc(c.id)}">${icon(c.icon || 'grid')} ${esc(c.name)}</button>`).join('');
    ['homeChips', 'storeChips'].forEach(id => { const n = el(id); if (n) n.innerHTML = html; });
  }

  function renderLists() {
    const list = filtered();
    const rows = list.map(rowHTML).join('');
    const meta = S.meta || {};
    const empty = (meta.filtered && !meta.nearby && S.geoMode !== 'all')
      ? `<div class="app-empty">${icon('location')}مفيش حاجة مسجّلة قريب منك دلوقتي<br>تقدر تشوف كل الأماكن من الزرار اللي فوق</div>`
      : `<div class="app-empty">${icon('search')}مفيش نتائج هنا<br>جرّب قسم تاني أو كلمة مختلفة</div>`;
    const homeList = el('homeList'), storeList = el('storeList');
    if (homeList) homeList.innerHTML = list.slice(0, 6).map(rowHTML).join('') || empty;
    if (storeList) storeList.innerHTML = rows || empty;
    if (el('homeCount')) el('homeCount').textContent = list.length + ' مكان';
    if (el('homeGeo')) el('homeGeo').innerHTML = geoLine();
    if (el('storeCount')) el('storeCount').textContent = list.length + ' مكان';
    if (el('abSub') && S.stats) el('abSub').textContent = S.stats.stores + ' محل وخدمة حواليك';
  }

  function renderOrders() {
    const box = el('orderList');
    if (!box) return;
    let codes = [];
    try { codes = JSON.parse(localStorage.getItem('dalil_codes') || '[]'); } catch (e) {}
    if (!codes.length) {
      box.innerHTML = `<div class="app-empty">${icon('box')}مفيش طلبات محفوظة على الجهاز ده<br>أول ما تطلب من أي محل، الطلب يظهر هنا لوحده</div>`;
      return;
    }
    if (!box.dataset.done) box.innerHTML = Array(codes.length).fill('<div class="app-skel"></div>').join('');
    Promise.all(codes.slice(0, 8).map(c =>
      API.get('/api/orders?code=' + encodeURIComponent(c)).then(r => r.orders[0]).catch(() => null)
    )).then(list => {
      const items = list.filter(Boolean);
      if (!items.length) { box.innerHTML = `<div class="app-empty">${icon('box')}مش لاقيين تفاصيل الطلبات دي دلوقتي</div>`; return; }
      box.innerHTML = items.map(o => `<a class="app-row" href="/track.html?code=${encodeURIComponent(o.code)}">
        <span class="app-tile">${icon('box')}</span>
        <span class="app-row-main"><b>${esc(o.store_name || 'طلب')}</b><span dir="ltr">${esc(o.code)}</span></span>
        <span class="app-row-side">${statusBadge(o.status)}<span class="app-rate">${money(o.total)}</span></span>
      </a>`).join('');
      box.dataset.done = '1';
    });
  }

  /* ---------- بيانات ---------- */
  async function loadData(quiet) {
    try {
      const gp = Geo.cached();
      const extra = S.geoMode === 'all' ? '&all=1' : (S.geoMode === 'radius' ? '&mode=radius' : '');
      const gq = gp ? ('?lat=' + gp.lat + '&lng=' + gp.lng + extra) : (S.geoMode === 'all' ? '?all=1' : '');
      const [boot, st] = await Promise.all([API.get('/api/bootstrap'), API.get('/api/stores' + gq)]);
      S.meta = st.meta || {};
      S.cats = boot.categories || [];
      S.stats = boot.stats || null;
      S.stores = st.stores || [];
      renderChips();
      renderLists();
      if (quiet !== true) renderOrders();
    } catch (e) {
      if (quiet === true) return;
      const box = el('homeList');
      if (box) box.innerHTML = `<div class="app-empty">${icon('search')}مش قادرين نجيب البيانات دلوقتي<br>${esc(e.message || '')}</div>`;
    }
  }

  function startGeo() {
    if (!Geo.supported()) return;
    if (!Geo.cached()) Geo.ask().then((p) => { if (p) loadData(true); });
    Geo.watch(() => { loadData(true); });
  }

  /* ---------- تنقّل ---------- */
  function setTab(name, opts) {
    if (!TABS.some(t => t.id === name)) return;
    S.tab = name;
    document.querySelectorAll('.app-panel').forEach(p => p.classList.toggle('on', p.dataset.panel === name));
    document.querySelectorAll('.app-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    if (!(opts && opts.silent)) { buzz(8); window.scrollTo({ top: 0, behavior: 'auto' }); }
    if (name === 'orders' && !S.ordersLoaded) { S.ordersLoaded = true; renderOrders(); }
  }

  /* ---------- أحداث ---------- */
  function wire() {
    document.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) { e.preventDefault(); setTab(tabBtn.dataset.tab); return; }
      const gb = e.target.closest('[data-geo]');
      if (gb) {
        const act = gb.dataset.geo;
        if (act === 'ask') { Geo.ask().then((p) => { if (p) { S.geoMode = 'city'; loadData(true); } else { toast('مش قادرين نعرف موقعك — اسمح للمتصفح بالموقع', true); } }); }
        else { S.geoMode = act; loadData(true); }
        buzz(8);
        return;
      }
      const chip = e.target.closest('[data-cat]');
      if (chip) { S.cat = chip.dataset.cat; buzz(6); renderChips(); renderLists(); return; }
      const tog = e.target.closest('[data-toggle]');
      if (tog) {
        const k = tog.dataset.toggle;
        CFG[k] = !CFG[k]; saveCfg(); buzz(10);
        el(k === 'auto' ? 'swAuto' : 'swHaptic').classList.toggle('on', CFG[k]);
        if (k === 'auto') { if (CFG.auto) Live.start(() => loadData(true)); else Live.stop && Live.stop(); }
        return;
      }
      const act = e.target.closest('[data-act]');
      if (act) {
        const a = act.dataset.act;
        if (a === 'install-ios') toast('من سفاري: زر المشاركة ← إضافة إلى الشاشة الرئيسية');
        if (a === 'about') toast('دليل — كل حاجة حواليك في مكان واحد. الإصدار 1.0');
        if (a === 'clear-cache') {
          caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => {
            toast('تم مسح الملفات المؤقتة'); setTimeout(() => location.reload(), 700);
          }).catch(() => toast('مش قادرين نمسح الكاش دلوقتي'));
        }
        buzz(10);
        return;
      }
    });

    const bindQ = (id) => {
      const inp = el(id);
      if (!inp) return;
      inp.addEventListener('input', () => { S.q = inp.value; renderLists(); });
    };
    bindQ('homeQ'); bindQ('storeQ');

    const code = el('orderCode');
    if (code) code.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const v = code.value.trim();
      if (v) location.href = '/track.html?code=' + encodeURIComponent(v);
    });
  }

  function boot() {
    document.body.insertAdjacentHTML('afterbegin', shellHTML());
    wire();
    loadData();
    startGeo();
    if (CFG.auto) Live.start(() => loadData(true));
    const deep = new URLSearchParams(location.search).get('tab');
    if (deep) setTab(deep, { silent: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
