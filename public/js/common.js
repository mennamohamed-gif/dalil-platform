/* أدوات مشتركة بين الصفحات */

/* ---------- التحديث التلقائي ----------
   كل صفحة بتسأل السيرفر "في تعديل جديد؟" كل شوية، ولو فيه أي إضافة أو حذف
   أو طلب جديد، بترجع تجيب البيانات وتعرضها من غير ما حد يعمل ريفرش بنفسه. */
const Live = (function () {
  const EVERY = 7000; // كل ٧ ثواني
  let rev = null;     // آخر نسخة شافها المتصفح ده
  let onChange = null;
  let timer = null;
  let checking = false;

  /* لو المستخدم بيكتب أو فاتح نافذة/سلة، منلغبطش الصفحة تحت إيده */
  function busy() {
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    if (document.querySelector('.modal-veil.open')) return true;
    if (document.querySelector('.drawer.open')) return true;
    return false;
  }

  async function readVersion() {
    const res = await fetch('/api/version?t=' + Date.now(), { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.v ? data.v : null;
  }

  /* بعد أي تعديل من الصفحة نفسها: نسجّل النسخة الجديدة عشان منعملش تحديث لنفسنا */
  async function sync() {
    try { const v = await readVersion(); if (v) rev = v; } catch (e) { /* مش مشكلة */ }
  }

  async function check() {
    if (checking || document.hidden || !onChange) return;
    checking = true;
    try {
      const v = await readVersion();
      if (!v) return;
      if (rev === null) { rev = v; return; }
      if (v === rev || busy()) return; // لو فيه كتابة شغّالة، نجرب تاني في الدورة الجاية
      rev = v;
      await onChange();
    } catch (e) {
      /* النت فصل — الدورة الجاية هتحاول تاني */
    } finally {
      checking = false;
    }
  }

  function start(fn) {
    onChange = fn;
    check();
    if (timer) clearInterval(timer);
    timer = setInterval(check, EVERY);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
  }

  return { start, check, sync };
})();

const API = {
  token() { return localStorage.getItem('dalil_token') || ''; },
  setToken(t) { t ? localStorage.setItem('dalil_token', t) : localStorage.removeItem('dalil_token'); },
  async call(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: Object.assign(
        { 'Content-Type': 'application/json' },
        this.token() ? { Authorization: 'Bearer ' + this.token() } : {}
      ),
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) throw new Error(data.error || 'حصل خطأ، حاول تاني');
    if (method !== 'GET') Live.sync(); // تعديل من هنا: منعملش تحديث لنفسنا
    return data;
  },
  get(url) { return this.call('GET', url); },
  post(url, body) { return this.call('POST', url, body); },
  put(url, body) { return this.call('PUT', url, body); },
  del(url) { return this.call('DELETE', url); },
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function money(n) {
  return (Math.round((+n || 0) * 100) / 100).toLocaleString('ar-EG') + ' ج.م';
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  } catch (e) { return ''; }
}

const ORDER_STATUS = {
  new: 'جديد',
  accepted: 'مقبول',
  preparing: 'قيد التجهيز',
  ready: 'جاهز',
  done: 'تم التسليم',
  cancelled: 'ملغي',
};
function statusBadge(s) {
  return `<span class="status-badge st-${esc(s)}">${ORDER_STATUS[s] || esc(s)}</span>`;
}

function stars(rating) {
  const r = Math.round(+rating || 0);
  let s = '';
  for (let i = 0; i < 5; i++) s += i < r ? '★' : '☆';
  return s;
}

function toast(msg, isErr) {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const t = document.createElement('div');
  t.className = 'toast' + (isErr ? ' err' : '');
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function waLink(phone) {
  let p = String(phone || '').replace(/[^0-9]/g, '');
  if (p.startsWith('0')) p = '2' + p;
  return 'https://wa.me/' + p;
}

function topbarHTML(active) {
  const links = [
    ['/', 'الرئيسية', 'home'],
    ['/#stores', 'المتاجر', 'stores'],
    ['/track.html', 'تتبع طلبك', 'track'],
    ['/#about', 'عن دليل', 'about'],
  ];
  return `
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="/">
        <span class="brand-mark">${icon('logo')}</span>
        <span>
          <span class="brand-name">دليـ<em>ـل</em></span>
          <span class="brand-tag">دليلك لكل المحلات والخدمات</span>
        </span>
      </a>
      <nav class="nav">
        ${links.map(([href, label, key]) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`).join('')}
        <a href="/merchant.html" class="nav-cta">${icon('store')} لوحة المحل</a>
      </nav>
    </div>
  </header>`;
}

function footerHTML() {
  return `
  <footer class="footer">
    <div class="container footer-inner">
      <span>© 2026 <b>دليل</b> — كل المحلات والخدمات في مكان واحد</span>
      <a href="/admin.html" style="display:inline-flex;align-items:center;gap:6px">${icon('shield')} دخول الأدمن</a>
    </div>
  </footer>`;
}

/* ---------- الشكاوى ---------- */
function openComplaintForm(opts) {
  opts = opts || {};
  let veil = document.getElementById('complaintVeil');
  if (!veil) {
    veil = document.createElement('div');
    veil.id = 'complaintVeil';
    veil.className = 'modal-veil';
    veil.innerHTML = '<div class="modal" id="complaintModal"></div>';
    document.body.appendChild(veil);
  }
  const modal = document.getElementById('complaintModal');
  const storeLabel = opts.storeName ? `<p class="text-muted" style="font-size:13px;margin:0 0 12px">شكوى على: <b>${esc(opts.storeName)}</b>${opts.orderCode ? ' — طلب ' + esc(opts.orderCode) : ''}</p>` : '';
  modal.innerHTML = `
    <h3>تقديم شكوى</h3>
    ${storeLabel}
    <form id="complaintForm">
      <div class="field"><label>اسمك *</label><input name="name" required placeholder="اكتب اسمك"></div>
      <div class="field"><label>رقم الموبايل *</label><input name="phone" required inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx"></div>
      ${opts.orderCode ? '' : '<div class="field"><label>كود الطلب (لو الشكوى على طلب معين)</label><input name="order_code" dir="ltr" maxlength="12" placeholder="7K2M-9QX4"></div>'}
      <div class="field"><label>تفاصيل الشكوى *</label><textarea name="message" required minlength="10" maxlength="2000" rows="4" placeholder="اكتب اللي حصل بالتفصيل"></textarea></div>
      <div class="modal-actions">
        <button class="btn btn-gold" type="submit">إرسال الشكوى</button>
        <button class="btn btn-ghost" type="button" id="complaintCancel">إلغاء</button>
      </div>
    </form>`;
  veil.classList.add('open');
  veil.onclick = (e) => { if (e.target === veil) veil.classList.remove('open'); };
  document.getElementById('complaintCancel').onclick = () => veil.classList.remove('open');
  document.getElementById('complaintForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'جاري الإرسال...';
    try {
      await API.post('/api/complaints', {
        store_id: opts.storeId || '',
        order_code: opts.orderCode || (f.order_code ? f.order_code.value.trim() : ''),
        name: f.name.value.trim(),
        phone: f.phone.value.trim(),
        message: f.message.value.trim(),
      });
      modal.innerHTML = `<div class="empty" style="padding:26px 10px">${icon('checkCircle')}<b>وصلتنا شكوتك</b>المحل والإدارة هيشوفوها وهيتابعوها معاك.</div>
        <div class="modal-actions"><button class="btn btn-gold" type="button" id="complaintDone">تمام</button></div>`;
      document.getElementById('complaintDone').onclick = () => veil.classList.remove('open');
    } catch (err) {
      toast(err.message || 'مش قادرين نبعت الشكوى دلوقتي', true);
      btn.disabled = false; btn.textContent = 'إرسال الشكوى';
    }
  });
}

/* ---------- تثبيت دليل كتطبيق (PWA) ----------
   بنسجّل الـ service worker من هنا عشان يشتغل على كل الصفحات مرة واحدة،
   وده اللي بيخلي الموقع يتثبّت على شاشة الموبايل ويفتح كتطبيق مستقل. */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}


/* ---------- إشعارات الويب ----------
   بتسأل إذن المستخدم، بتسجّل الجهاز عند السيرفر بدوره (تاجر/عميل)،
   وبترجّع رسالة واضحة لو الجهاز مش سامح (زي آيفون من غير تثبيت). */
const Push = (function () {
  function b64ToBytes(base64) {
    const pad = '='.repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function supported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function standalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function problem() {
    if (isIOS() && !standalone()) {
      return 'على الآيفون الإشعارات بتشتغل بعد ما تضيف دليل على الشاشة الرئيسية: زر المشاركة ← إضافة إلى الشاشة الرئيسية، وبعدين افتحه من الأيقونة وفعّل الإشعارات.';
    }
    if (!supported()) return 'المتصفح ده مش بيدعم الإشعارات. جرّب من Chrome على أندرويد أو من دليل بعد تثبيته.';
    if (Notification.permission === 'denied') return 'الإشعارات مرفوضة من إعدادات المتصفح. افتح إعدادات الموقع وفعّل الإشعارات.';
    return '';
  }
  async function permission() {
    if (!supported()) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    try { return await Notification.requestPermission(); } catch (e) { return 'denied'; }
  }
  async function enable(opts) {
    const p = problem();
    if (p) throw new Error(p);
    const perm = await permission();
    if (perm !== 'granted') throw new Error('لازم توافق على الإشعارات عشان نبعتهالك');
    const reg = await navigator.serviceWorker.ready;
    const keyRes = await API.get('/api/push/key');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(keyRes.key) });
    }
    await API.post('/api/push/subscribe', Object.assign({ sub: sub.toJSON() }, opts || {}));
    return true;
  }
  async function disable() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await API.post('/api/push/unsubscribe', { endpoint: sub.endpoint }).catch(function () {}); await sub.unsubscribe(); }
    } catch (e) {}
  }
  async function state() {
    if (!supported()) return 'unsupported';
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      return sub ? 'on' : 'off';
    } catch (e) { return 'off'; }
  }
  return { supported, isIOS, standalone, problem, enable, disable, state, permission };
})();

/* رسالة من الـ service worker: إشعار وصل، أو اطلب فتح رابط */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', function (e) {
    const d = e.data || {};
    if (d.type === 'dalil-push') {
      if (typeof toast === 'function') toast((d.title || 'إشعار') + (d.body ? ' — ' + d.body : ''));
    } else if (d.type === 'dalil-navigate' && d.url) {
      location.href = d.url;
    }
  });
}

/* ---------- الموقع ----------
   بنسأل المتصفح عن مكان المستخدم، وبنحتفظ بآخر مكان شوية عشان الصفحة
   متفضلش تقف كل مرة، وبنعرض الأقرب ليه بدل كل المحلات. */
const Geo = (function () {
  const KEY = 'dalil_geo';
  let pos = null;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && c.lat != null && Date.now() - c.ts < 10 * 60000) pos = c;
  } catch (e) {}
  function supported() { return !!navigator.geolocation; }
  function cached() { return pos; }
  function save(p) { pos = p; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  function distanceKm(a, b) {
    const R = 6371, rad = (x) => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function ask() {
    return new Promise((resolve) => {
      if (!supported()) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (g) => { const p = { lat: +g.coords.latitude.toFixed(6), lng: +g.coords.longitude.toFixed(6), ts: Date.now() }; save(p); resolve(p); },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
      );
    });
  }
  function watch(cb) {
    if (!supported() || !navigator.geolocation.watchPosition) return;
    try {
      navigator.geolocation.watchPosition((g) => {
        const p = { lat: +g.coords.latitude.toFixed(6), lng: +g.coords.longitude.toFixed(6), ts: Date.now() };
        const moved = !pos || distanceKm(pos, p) > 2;
        save(p);
        if (moved && typeof cb === 'function') cb(p);
      }, () => {}, { enableHighAccuracy: false, maximumAge: 120000, timeout: 20000 });
    } catch (e) {}
  }
  function fmt(km) {
    if (km == null) return '';
    return km < 1 ? Math.round(km * 1000) + ' م' : (km < 10 ? km.toFixed(1) : Math.round(km)) + ' كم';
  }
  return { supported, cached, ask, watch, distanceKm, fmt };
})();
