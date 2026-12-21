'use strict';

/* ================= simgeler ================= */
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7.5 14h9"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.9 3.9L20 16M20 20v-4h-4"/>',
  signal: '<path d="M4 20v-3M9 20v-7M14 20V9M19 20V4"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  radio: '<path d="M2 9a14.5 14.5 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  record: '<circle cx="12" cy="12" r="6"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  text: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  key: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 15h6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

/* ================= yardımcılar ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function hydrateIcons(root = document) {
  $$('[data-icon]', root).forEach(el => {
    const name = el.dataset.icon;
    if (el.tagName === 'SPAN') el.outerHTML = ic(name);
    else { el.innerHTML = ic(name); el.removeAttribute('data-icon'); }
  });
}

function fmtTime(ms) {
  if (!ms) return '—';
  const d = new Date(ms), now = new Date();
  const time = d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return t('bugün {t}', { t: time });
  return `${d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })} ${time}`;
}

/* ================= köprü ================= */
const preview = window !== window.top;
const host = !preview && window.chrome && window.chrome.webview;
const send = o => host && host.postMessage(JSON.stringify(o));

/* ================= tuş tabloları ================= */
const KEY_GROUPS = [
  [t('Değiştiriciler'), [[0xA2, t('Sol Ctrl')], [0xA3, t('Sağ Ctrl')], [0xA0, t('Sol Shift')], [0xA1, t('Sağ Shift')], [0xA4, 'Alt'], [0xA5, 'AltGr'], [0x5B, 'Win']]],
  [t('Medya'), [[0xB3, t('Oynat/Duraklat')], [0xB0, t('Sonraki parça')], [0xB1, t('Önceki parça')], [0xB2, t('Medya durdur')], [0xAD, t('Sessiz')], [0xAE, t('Ses -')], [0xAF, t('Ses +')]]],
  [t('Ekstra F tuşları (klavyede yok, makro için ideal)'), Array.from({ length: 12 }, (_, i) => [0x7C + i, 'F' + (13 + i)])],
  [t('Diğer'), [[0x14, 'Caps Lock'], [0x2C, 'Print Screen'], [0x91, 'Scroll Lock'], [0x13, 'Pause'], [0x5D, t('Menü')], [0x2D, 'Insert'], [0x2E, 'Delete'], [0x24, 'Home'], [0x23, 'End'], [0x21, 'Page Up'], [0x22, 'Page Down'], [0x0D, 'Enter'], [0x1B, 'Esc'], [0x09, 'Tab'], [0x20, t('Boşluk')], [0x08, 'Backspace']]],
  [t('Yön tuşları'), [[0x26, t('↑ Yukarı')], [0x28, t('↓ Aşağı')], [0x25, t('← Sol')], [0x27, t('→ Sağ')]]],
];
const KEYNAMES = {};
KEY_GROUPS.forEach(([, ks]) => ks.forEach(([v, n]) => (KEYNAMES[v] = n)));
for (let i = 0; i < 26; i++) KEYNAMES[65 + i] = String.fromCharCode(65 + i);
for (let i = 0; i < 10; i++) KEYNAMES[48 + i] = String(i);
for (let i = 1; i <= 12; i++) KEYNAMES[0x6f + i] = 'F' + i;
const keyName = vk => KEYNAMES[vk] || 'VK ' + Number(vk).toString(16).toUpperCase();

function comboParts(c) {
  if (!c || !c.vk) return [];
  const p = [];
  if (c.ctrl) p.push('Ctrl');
  if (c.shift) p.push('Shift');
  if (c.alt) p.push('Alt');
  if (c.win) p.push('Win');
  p.push(c.name || keyName(c.vk));
  return p;
}
const comboHtml = c => `<span class="combo">${comboParts(c).map(p => `<span class="kbd">${esc(p)}</span>`).join('<span class="plus">+</span>')}</span>`;
const comboText = c => comboParts(c).join(' + ');
const sameCombo = (a, b) => a && b && a.vk && a.vk === b.vk && !!a.ctrl === !!b.ctrl && !!a.shift === !!b.shift && !!a.alt === !!b.alt && !!a.win === !!b.win;

/* ================= durum ================= */
const DEFAULT_SETTINGS = { autostart: false, closeToTray: true, notify: true, lowBattery: 20, theme: 'dark', pollDongle: true, enabled: true, autoUpdate: true };
const S = { config: null, status: null, info: {}, view: 'overview', selMacro: null, rec: null, picker: null, running: new Set(), activity: [], kbSel: null, pressed: new Set(), caps: false, knobTimer: 0, update: null };

const DESIGNS = [
  ['classic', 'Klasik', 'Mor ve turkuaz'],
  ['graphite', 'Grafit', 'Nane yeşili'],
  ['orbit', 'Orbit', 'Okyanus mavisi'],
  ['lilac', 'Lila', 'Lavanta ve pembe'],
  ['ada', 'Ada', 'Sıcak turuncu']
];

function normalize(c) {
  c = c && typeof c === 'object' ? c : {};
  c.settings = Object.assign({}, DEFAULT_SETTINGS, c.settings || {});
  if (!DESIGNS.some(([id]) => id === c.settings.design)) c.settings.design = 'classic';
  c.macros = Array.isArray(c.macros) ? c.macros : [];
  c.remaps = Array.isArray(c.remaps) ? c.remaps : [];
  c.macros.forEach(m => { m.steps = Array.isArray(m.steps) ? m.steps : []; m.mode = m.mode || 'once'; });
  return c;
}

let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    send({ cmd: 'saveConfig', config: S.config });
    const s = $('#saved');
    if (s) { s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 1200); }
  }, 250);
  renderCounts();
  if (S.view === 'keyboard') { renderKeyboard(); renderKeyDetail(); }
}

/* ================= mesajlar ================= */
function onMessage(m) {
  switch (m.type) {
    case 'init':
      S.info = m;
      S.config = normalize(m.config);
      if (!S.selMacro && S.config.macros[0]) S.selMacro = S.config.macros[0].id;
      renderAll();
      requestLayout();
      if (S.startView) { go(S.startView); S.startView = null; }
      if (!m.hookOk) toast(t('Klavye kancası kurulamadı, makrolar çalışmayacak'), 'warn');
      break;
    case 'config':
      S.config = normalize(m.config);
      renderAll();
      break;
    case 'status':
      S.status = m;
      recordBattery(m);
      renderStatus();
      if (S.view === 'keyboard') renderKeyboard();
      break;
    case 'captured':
      finishPick({ vk: m.vk, name: m.name, ctrl: m.ctrl, shift: m.shift, alt: m.alt, win: m.win }, false);
      break;
    case 'captureCancelled':
      finishPick(null, false);
      break;
    case 'recEvent':
      if (S.rec) {
        S.rec.events.push(m);
        const el = $('#rec-keys');
        if (el) el.innerHTML = recKeysHtml();
      }
      break;
    case 'recordStopped':
      if (S.rec) { stopRecording(); toast(t('Kayıt 2 dakika sınırında otomatik durdu'), 'warn'); }
      break;
    case 'macroFired':
      S.running.add(m.id);
      S.activity.unshift({ name: m.name || t('Test'), t: Date.now() });
      S.activity = S.activity.slice(0, 6);
      renderActivity();
      if (S.view === 'macros') renderMacroList();
      if (!m.name) break;
      if (document.hasFocus()) toast(t('Makro çalıştı: {n}', { n: m.name }), '', 'zap');
      break;
    case 'filePicked':
      if (S.ae && m.path) { S.ae.path = m.path; S.ae.args = ''; renderActionEditor(); }
      break;
    case 'actionFired':
      S.activity.unshift({ name: m.name || t('Tuş eylemi'), t: Date.now() });
      S.activity = S.activity.slice(0, 6);
      renderActivity();
      break;
    case 'layoutInfo':
      applyLayoutInfo(m.keys || []);
      break;
    case 'keyLive':
      onKeyLive(m);
      break;
    case 'update':
      S.update = Object.assign({}, m, { checking: false });
      renderUpdate();
      if (m.manual) {
        if (m.state === 'available') toast(t('Yeni sürüm hazır: {v}', { v: m.latest }), 'ok', 'download');
        else if (m.state === 'none') toast(t('En güncel sürümü kullanıyorsun'), 'ok');
        else toast(t('Güncelleme denetlenemedi. İnternet bağlantını kontrol et.'), 'warn');
      }
      break;
    case 'updateProgress':
      S.update = Object.assign({}, S.update, { downloading: true, pct: m.pct });
      renderUpdate();
      break;
    case 'updateError':
      S.update = Object.assign({}, S.update, { downloading: false });
      renderUpdate();
      toast(t('Güncelleme indirilemedi. Daha sonra tekrar dene.'), 'warn');
      break;
    case 'updateLaunched':
      S.update = Object.assign({}, S.update, { downloading: true, pct: 100, launched: true });
      renderUpdate();
      break;
    case 'macroDone':
      S.running.delete(m.id);
      if (S.view === 'macros') renderMacroList();
      break;
  }
}

/* ================= genel ================= */
function renderAll() {
  applyTheme();
  $('#engine-toggle').checked = S.config.settings.enabled;
  $('#engine-sub').textContent = S.config.settings.enabled ? t('Etkin') : t('Duraklatıldı');
  renderCounts();
  renderStatus();
  renderActivity();
  renderMacros();
  renderRemaps();
  renderSettings();
  renderKeyboard();
  renderKeyDetail();
  renderUpdate();
}

function applyTheme() {
  document.body.dataset.design = S.config.settings.design;
  document.body.classList.toggle('light', S.config.settings.theme === 'light');
  document.body.classList.toggle('mica', !!S.info.mica);
}

function renderCounts() {
  const ms = S.config.macros, rs = S.config.remaps;
  const activeM = ms.filter(m => m.enabled !== false && m.trigger && m.trigger.vk).length;
  const activeR = rs.filter(r => r.enabled !== false && r.from && actionValid(r)).length;
  $('#nav-macro-count').textContent = ms.length;
  $('#nav-remap-count').textContent = rs.length;
  $('#stat-macros').textContent = activeM;
  $('#stat-macros-sub').textContent = ms.length > activeM ? t('etkin makro · toplam {n}', { n: ms.length }) : t('etkin makro');
  $('#stat-remaps').textContent = activeR;
}

function go(view) {
  if (view !== S.view) $('main').scrollTop = 0;
  if (S.rec) stopRecording();
  S.view = view;
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  if (view === 'macros') renderMacros();
  if (view === 'keyboard') { renderKeyboard(); renderKeyDetail(); requestAnimationFrame(fitKeyboard); }
  send({ cmd: 'liveKeys', on: view === 'keyboard' });
  if (view !== 'keyboard') S.pressed.clear();
}

/* ================= genel bakış ================= */
const MODE_NAMES = { BT1: 'Bluetooth 1', BT2: 'Bluetooth 2', BT3: 'Bluetooth 3', '2.4G': t('2.4 GHz kablosuz'), none: t('Bağlı değil') };

function renderStatus() {
  const st = S.status;
  if (!st) return;
  const mode = st.mode || 'none';
  const connected = mode !== 'none';
  const bt = st.bt || [];
  const dongle = st.dongle || {};

  $('#conn-mode').textContent = MODE_NAMES[mode] || mode;
  const badge = $('#conn-badge');
  badge.className = 'badge ' + (connected ? 'ok' : 'warn');
  badge.innerHTML = connected ? '<span class="dot ok"></span>' + t('Bağlı') : t('Bağlantı yok');

  let sub;
  if (mode === '2.4G') sub = t('Klavye USB alıcısı (dongle) üzerinden bağlı');
  else if (mode.startsWith('BT')) sub = t('{n} üzerinden bağlı', { n: (bt.find(b => b.connected) || {}).name || 'Bluetooth' });
  else if (dongle.present && !dongle.polled) sub = t("2.4G algılama kapalı. Ayarlar'dan açabilirsin.");
  else sub = t('Klavye kapalı ya da uykuda olabilir. Bir tuşa bas veya kanal seç.');
  $('#conn-sub').textContent = sub;
  updateSummary('keyboard', $('#conn-mode').textContent, st.battery, connected,
    st.batterySource !== 'live' ? t('Son ölçüm') : '');

  const slots = [
    { id: 'BT1', icon: 'bluetooth', name: 'Bluetooth 1' },
    { id: 'BT2', icon: 'bluetooth', name: 'Bluetooth 2' },
    { id: '2.4G', icon: 'radio', name: '2.4 GHz' },
  ];
  $('#slots').innerHTML = slots.map(s => {
    const active = mode === s.id;
    let avail, state;
    if (s.id === '2.4G') {
      avail = !!dongle.present;
      state = active ? t('Bağlı') : dongle.present ? t('Alıcı takılı') : t('Alıcı takılı değil');
    } else {
      const d = bt.find(b => b.slot === s.id);
      avail = !!d;
      state = active ? t('Bağlı') : d ? t('Eşleşmiş') : t('Bu bilgisayarla eşleşmemiş');
    }
    return `<div class="slot ${active ? 'active' : ''} ${avail ? 'available' : ''}">
      ${active ? '<span class="dot ok pulse live"></span>' : ''}
      <div class="slot-icon">${ic(s.icon)}</div>
      <div class="slot-name">${s.name}</div>
      <div class="slot-state">${state}</div>
    </div>`;
  }).join('');

  const rows = [];
  rows.push([t('2.4G alıcı'), dongle.present ? (dongle.linked === 1 ? t('Takılı · klavye bağlı') : dongle.linked === 0 ? t('Takılı · klavye bağlı değil') : t('Takılı')) : t('Takılı değil')]);
  rows.push([t('Bluetooth eşleşmeleri'), bt.length ? bt.map(b => b.name).join(', ') : t('Yok')]);
  rows.push([t('Son güncelleme'), st.time ? new Date(st.time).toLocaleTimeString(LOCALE) : '—']);
  $('#conn-info').innerHTML = rows.map(([k, v]) => `<div class="info-row"><span class="k">${k}</span><span>${esc(v)}</span></div>`).join('');

  renderBattery();
  renderMini();
}

function loadHist() {
  try { return JSON.parse(localStorage.getItem('zc.battery') || '[]'); } catch { return []; }
}
function recordBattery(st) {
  if (!host || !(st.battery >= 0) || !st.batteryTime) return;
  let h = loadHist();
  const last = h[h.length - 1];
  if (!last || last.t !== st.batteryTime) {
    h.push({ t: st.batteryTime, v: st.battery });
    h = h.slice(-40);
    localStorage.setItem('zc.battery', JSON.stringify(h));
  }
}
// Kablo sadece şarj ettiği için kesin sinyal yok: son iki Bluetooth ölçümünün yönüne bakılır.
function chargeState() {
  const h = loadHist();
  if (!h.length) return 'unknown';
  const b = h[h.length - 1];
  if (Date.now() - b.t > 3 * 3600e3) return 'unknown';
  if (b.v >= 100) return 'full';
  if (h.length < 2) return 'unknown';
  const a = h[h.length - 2];
  if (b.t - a.t > 6 * 3600e3) return 'unknown';
  return b.v > a.v ? 'charging' : b.v < a.v ? 'discharging' : 'unknown';
}

function renderBattery() {
  const st = S.status || {};
  const v = st.battery ?? -1;
  const C = 326.73;
  const bar = $('#ring-bar'), ring = $('#ring'), badge = $('#charge-badge'), note = $('#battery-note');
  const cs = chargeState();
  ring.classList.toggle('charging', cs === 'charging' && v >= 0);

  if (v < 0) {
    $('#ring-value').textContent = '—';
    bar.style.strokeDashoffset = C;
    badge.className = 'badge';
    badge.textContent = t('Bilinmiyor');
    note.textContent = t('Pil bilgisi henüz yok. Klavyeyi bir kez Bluetooth ile bağladığında Windows pil seviyesini kaydeder.');
    return;
  }
  $('#ring-value').innerHTML = `${v}<small>%</small>`;
  bar.style.strokeDashoffset = C * (1 - v / 100);
  bar.setAttribute('stroke', v <= 15 ? '#f87171' : v <= 30 ? '#fbbf24' : 'url(#ringGrad)');

  const map = {
    charging: ['warn', ic('bolt', 'fill') + t('Şarj oluyor (tahmini)')],
    full: ['ok', t('Dolu')],
    discharging: ['', t('Pilden çalışıyor')],
    unknown: ['', t('Şarj durumu bilinmiyor')],
  };
  badge.className = 'badge ' + map[cs][0];
  badge.innerHTML = map[cs][1];

  if (st.batterySource === 'live') note.textContent = t('Canlı · Bluetooth · ölçüm {t}', { t: fmtTime(st.batteryTime) });
  else note.textContent = t('Son Bluetooth ölçümü: {t}.', { t: fmtTime(st.batteryTime) }) + (st.mode === '2.4G' ? t(' 2.4G modunda pil seviyesi okunamıyor.') : '');
}

function renderMini() {
  const st = S.status || {};
  const mode = st.mode || 'none';
  const dot = $('#mini-dot');
  dot.className = 'dot ' + (mode !== 'none' ? 'ok' : 'warn');
  $('#mini-mode').textContent = MODE_NAMES[mode] || mode;
  $('#mini-battery').textContent = st.battery >= 0 ? t('Pil: %{v}', { v: st.battery }) + (st.batterySource === 'last' ? t(' (son ölçüm)') : '') : t('Pil: —');
}

function renderActivity() {
  const el = $('#activity');
  el.innerHTML = S.activity.length
    ? S.activity.map(a => `<li>${ic('zap')}<span>${esc(a.name)}</span><span class="time">${new Date(a.t).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></li>`).join('')
    : `<li class="muted small">${t('Henüz makro çalıştırılmadı')}</li>`;
}

/* ================= tuş seçici ================= */
function pickKey({ title, sub = '', list = true }) {
  if (S.picker) finishPick(null, true);
  return new Promise(resolve => {
    S.picker = { resolve };
    const m = $('#modal');
    m.innerHTML = `<div class="modal-box">
      <h2>${esc(title)}</h2><div class="muted">${esc(sub)}</div>
      <div class="listen">${ic('keyboard')}<div class="big">${t('Bir tuşa veya kısayola bas')}</div><div class="muted small">${t('Esc: iptal')}</div></div>
      ${list ? `<div class="muted small" style="margin-bottom:12px">${t('veya listeden seç')}</div>
      <div class="key-groups">${KEY_GROUPS.map(([g, ks]) => `<div class="key-group"><h4>${esc(g)}</h4><div class="keys">${ks.map(([vk, n]) => `<span class="kbd" data-vk="${vk}" data-name="${esc(n)}">${esc(n)}</span>`).join('')}</div></div>`).join('')}</div>` : ''}
      <div class="modal-foot"><button class="btn" data-act="cancel">${t('İptal')}</button></div>
    </div>`;
    m.classList.remove('hidden');
    m.onclick = e => {
      const k = e.target.closest('[data-vk]');
      if (k) finishPick({ vk: +k.dataset.vk, name: k.dataset.name }, true);
      else if (e.target.closest('[data-act=cancel]') || e.target === m) finishPick(null, true);
    };
    send({ cmd: 'captureKey' });
  });
}

function finishPick(result, stopHook) {
  if (!S.picker) return;
  if (stopHook) send({ cmd: 'stopModes' });
  const r = S.picker.resolve;
  S.picker = null;
  closeModal();
  r(result);
}

function closeModal() {
  const m = $('#modal');
  m.classList.add('hidden');
  m.innerHTML = '';
  m.onclick = null;
}

function confirmBox(title, text, okLabel = t('Sil')) {
  return new Promise(res => {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-box"><h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="modal-foot"><button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn danger" data-r="1">${esc(okLabel)}</button></div></div>`;
    m.classList.remove('hidden');
    m.onclick = e => {
      const b = e.target.closest('[data-r]');
      if (b || e.target === m) { closeModal(); res(!!b && b.dataset.r === '1'); }
    };
  });
}

function toast(text, kind = '', iconName) {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = ic(iconName || (kind === 'ok' ? 'check' : kind === 'warn' ? 'info' : 'zap')) + `<div>${esc(text)}</div>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 2800);
}

/* ================= klavye haritası ================= */
// Rampage K87 Zeron (ürün fotoğrafından): Türkçe Q, %75, düz Enter, sağda Home/End/PgUp/PgDn,
// en sağda döner düğme + ekran + ON/OFF ve mod anahtarları. x/y/w birimi = 1 tuş.
const KB_W = 17.6;
const KB_LAYOUT = (() => {
  const keys = [];
  const add = (sc, ext, x, y, w, label, vk, extra = {}) =>
    keys.push(Object.assign({ id: sc ? `${sc}:${ext ? 1 : 0}` : 'fn', sc, ext: !!ext, x, y, w, h: 1, label, fb: label, vk }, extra));
  // 0. sıra: Esc · F1-F4 · F5-F8 · F9-F12 · Del
  add(0x01, 0, 0, 0, 1, 'Esc', 0x1b);
  const fx = [2, 3, 4, 5, 6.5, 7.5, 8.5, 9.5, 11, 12, 13, 14];
  const fFn = ['', '', '', '', '', '', '⏮', '⏯', '⏭', '🔇', '🔉', '🔊'];
  [0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x57, 0x58].forEach((sc, i) =>
    add(sc, 0, fx[i], 0, 1, 'F' + (i + 1), 0x70 + i, { fnl: fFn[i] }));
  add(0x53, 1, 15, 0, 1, 'Del', 0x2e);
  // 1. sıra
  let y = 1.25;
  add(0x29, 0, 0, y, 1, '"', 0xc0);
  '1234567890'.split('').forEach((c, i) =>
    add(0x02 + i, 0, 1 + i, y, 1, c, 0x30 + ((i + 1) % 10), { fnl: ['BT1', 'BT2', '2.4G'][i] || '' }));
  add(0x0c, 0, 11, y, 1, '*', 0xdf);
  add(0x0d, 0, 12, y, 1, '-', 0xbd);
  add(0x0e, 0, 13, y, 2, 'Backspace', 0x08);
  add(0x47, 1, 15, y, 1, 'Home', 0x24, { fnl: 'SL' });
  // 2. sıra
  y = 2.25;
  add(0x0f, 0, 0, y, 1.5, 'Tab', 0x09, { fnl: 'WIN/MAC' });
  'QWERTYUIOP'.split('').forEach((c, i) => add(0x10 + i, 0, 1.5 + i, y, 1, c, c.charCodeAt(0)));
  add(0x1a, 0, 11.5, y, 1, 'Ğ', 0xdb);
  add(0x1b, 0, 12.5, y, 1, 'Ü', 0xdd);
  add(0x2b, 0, 13.5, y, 1.5, ',', 0xbc, { fnl: t('☀ ışık') });
  add(0x4f, 1, 15, y, 1, 'End', 0x23, { fnl: 'PS' });
  // 3. sıra
  y = 3.25;
  add(0x3a, 0, 0, y, 1.75, 'Caps Lock', 0x14);
  'ASDFGHJKL'.split('').forEach((c, i) => add(0x1e + i, 0, 1.75 + i, y, 1, c, c.charCodeAt(0)));
  add(0x27, 0, 10.75, y, 1, 'Ş', 0xba);
  add(0x28, 0, 11.75, y, 1, 'İ', 0xde);
  add(0x1c, 0, 12.75, y, 2.25, 'Enter', 0x0d);
  add(0x49, 1, 15, y, 1, 'PgUp', 0x21, { fnl: 'PB' });
  // 4. sıra
  y = 4.25;
  add(0x2a, 0, 0, y, 1.25, 'Shift', 0xa0, { name: t('Sol Shift') });
  add(0x56, 0, 1.25, y, 1, '<', 0xe2);
  'ZXCVBNM'.split('').forEach((c, i) => add(0x2c + i, 0, 2.25 + i, y, 1, c, c.charCodeAt(0)));
  add(0x33, 0, 9.25, y, 1, 'Ö', 0xbf);
  add(0x34, 0, 10.25, y, 1, 'Ç', 0xdc);
  add(0x35, 0, 11.25, y, 1, '.', 0xbe);
  add(0x36, 0, 12.25, y, 1.75, 'Shift', 0xa1, { name: t('Sağ Shift') });
  add(0x48, 1, 14, y, 1, '↑', 0x26, { name: t('Yukarı ok'), fnl: '☀+' });
  add(0x51, 1, 15, y, 1, 'PgDn', 0x22, { fnl: 'INS' });
  // 5. sıra (AltGr yok)
  y = 5.25;
  add(0x1d, 0, 0, y, 1.25, 'Ctrl', 0xa2, { name: t('Sol Ctrl') });
  add(0x5b, 1, 1.25, y, 1.25, 'Win', 0x5b, { fnl: '🔒' });
  add(0x38, 0, 2.5, y, 1.25, 'Alt', 0xa4);
  add(0x39, 0, 3.75, y, 6.25, 'RAMPAGE', 0x20, { name: t('Boşluk'), space: true });
  add(0, 0, 10, y, 1, 'Fn', 0, { fn: true });
  add(0x1d, 1, 11, y, 1.25, 'Ctrl', 0xa3, { name: t('Sağ Ctrl') });
  add(0x4b, 1, 13, y, 1, '←', 0x25, { name: t('Sol ok') });
  add(0x50, 1, 14, y, 1, '↓', 0x28, { name: t('Aşağı ok'), fnl: '☀−' });
  add(0x4d, 1, 15, y, 1, '→', 0x27, { name: t('Sağ ok') });
  return keys;
})();
// Döner düğme: çevirince/basınca bilgisayara medya tuşu gelir (canlı göstergede doğrulanabilir)
const KNOB_KEYS = [[0xaf, t('Ses +'), t('Sağa çevir')], [0xae, t('Ses -'), t('Sola çevir')], [0xad, t('Sessiz'), t('Bas')]];
const MODIFIER_VKS = new Set([0xa0, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0x5b, 0x5c]);
const kbKey = id => KB_LAYOUT.find(k => k.id === id);
const kbName = k => k.name || k.label || k.fb;

function requestLayout() {
  send({ cmd: 'layoutInfo', keys: KB_LAYOUT.filter(k => !k.fn).map(k => ({ sc: k.sc, ext: k.ext })) });
}

// Windows'tan gelen düzen bilgisi: tek karakterli etiketleri (Ğ, Ü, Ş ...) ve gerçek VK kodlarını kullan
function applyLayoutInfo(list) {
  for (const info of list) {
    const k = KB_LAYOUT.find(x => x.sc === info.sc && x.ext === !!info.ext);
    if (!k) continue;
    if (info.vk) k.vk = info.vk;
    const lbl = (info.label || '').trim();
    if (!k.space && [...lbl].length === 1) k.label = lbl.toLocaleUpperCase('tr-TR');
  }
  renderKeyboard();
  renderKeyDetail();
}

function keyAssignments(vk) {
  return {
    macros: S.config.macros.filter(m => m.trigger && m.trigger.vk === vk),
    remap: S.config.remaps.find(r => r.from === vk && actionValid(r)) || null,
  };
}

function vkClasses(vks) {
  let mac = false, rem = false, off = false;
  for (const vk of vks) {
    const { macros, remap } = keyAssignments(vk);
    if (macros.some(m => m.enabled !== false)) mac = true;
    else if (macros.length) off = true;
    if (remap && remap.enabled !== false) rem = true;
  }
  const cls = [];
  if (mac) cls.push('has-macro');
  if (rem) cls.push('has-remap');
  if (!mac && !rem && off) cls.push('off-only');
  return cls;
}
const keyClasses = k => (k.fn ? ['fn'] : vkClasses([k.vk]));

function keySub(vk) {
  const { macros, remap } = keyAssignments(vk);
  const on = macros.filter(m => m.enabled !== false);
  const remapOn = remap && remap.enabled !== false;
  if (on.length && remapOn) return t('makro + atama');
  if (on.length) return on.length > 1 ? t('{n} makro', { n: on.length }) : on[0].name || t('Makro');
  if (remapOn) return actionShort(remap);
  if (macros.length) return t('kapalı');
  return '';
}

function renderKeyboard() {
  const kb = $('#kb');
  if (!kb || !S.config) return;
  const st = S.status || {};
  const keysHtml = KB_LAYOUT.map(k => {
    const cls = ['key', ...keyClasses(k)];
    if (k.space) cls.push('space');
    if (S.kbSel === k.id) cls.push('sel');
    if (S.pressed.has(k.id)) cls.push('pressed');
    if (k.w <= 1.25 && (k.label || '').length > 3) cls.push('small');
    let sub = '', tip = kbName(k);
    if (k.fn) tip = t('Fn klavyenin içinde işlenir, bilgisayar göremez');
    else {
      sub = keySub(k.vk);
      keyAssignments(k.vk).macros.forEach(m => (tip += '\n' + t('Makro: {n} ({c})', { n: m.name, c: comboText(m.trigger) })));
      const ra = keyAssignments(k.vk).remap;
      if (ra) tip += '\n' + t('Eylem: {s}', { s: actionSummary(ra) });
      if (k.fnl) tip += `\nFn + ${kbName(k)}: ${k.fnl}`;
    }
    return `<button class="${cls.join(' ')}" data-key="${k.id}" style="--x:${k.x};--y:${k.y};--w:${k.w};--h:${k.h}" title="${esc(tip)}">
      <span class="k-label">${esc(k.label)}</span>${sub ? `<span class="k-sub">${esc(sub)}</span>` : k.fnl ? `<span class="k-fn">${esc(k.fnl)}</span>` : ''}</button>`;
  }).join('');

  // sağ panel: döner düğme, ekran, anahtarlar
  const mode = st.mode || 'none';
  const knobCls = ['knob', ...vkClasses(KNOB_KEYS.map(x => x[0]))];
  if (S.kbSel === 'knob') knobCls.push('sel');
  if (S.pressed.has('knob')) knobCls.push('pressed');
  const sx = 16.3;
  const modeChip = (id, l) => `<span class="${mode === id ? 'on' : ''}">${l}</span>`;
  const side = `
    <button class="${knobCls.join(' ')}" data-key="knob" style="--x:${sx + 0.1};--y:-0.05;--w:1.1;--h:1.1" title="${t('Döner düğme')}"></button>
    <div class="screen" style="--x:${sx};--y:1.25;--w:1.3;--h:2.9">
      <div class="lcd-leds"><span><i class="${S.caps ? 'lit' : ''}"></i>Caps</span><span><i></i>Scroll</span></div>
      <div class="lcd-big">${st.battery >= 0 ? st.battery : '--'}<small>%</small></div>
      <div class="lcd-modes">${modeChip('2.4G', '2.4G')}${modeChip('BT1', 'BT1')}${modeChip('BT2', 'BT2')}</div>
    </div>
    <div class="hw-switch" style="--x:${sx + 0.15};--y:4.35;--w:1;--h:0.75" title="${t('Açma/kapama anahtarı')}"><span></span><em>ON · OFF</em></div>
    <div class="hw-switch" style="--x:${sx + 0.15};--y:5.35;--w:1;--h:0.75" title="${t('Mod anahtarı')}"><span></span><em>BT1 · BT2 · 2.4G</em></div>`;
  kb.innerHTML = keysHtml + side;
}

function assignmentBlock(vk, name) {
  const { macros, remap } = keyAssignments(vk);
  const isMod = MODIFIER_VKS.has(vk);
  const macroItems = macros.length
    ? macros.map(m => `<div class="kd-item">${comboHtml(m.trigger)}<span class="grow">${esc(m.name)}</span>
        ${m.enabled === false ? `<span class="badge">${t('Kapalı')}</span>` : ''}
        <button class="btn" data-open="${m.id}">${t('Düzenle')}</button></div>`).join('')
    : `<div class="muted small">${t('Atanmış makro yok.')}</div>`;
  const remapItem = remap
    ? `<div class="kd-item"><span class="act-ic">${ic(actionIcon(remap))}</span><span class="grow">${esc(actionSummary(remap))}</span>
        ${remap.enabled === false ? `<span class="badge">${t('Kapalı')}</span>` : ''}
        <button class="btn" data-act="kb-remap" data-vk="${vk}" data-name="${esc(name)}">${t('Düzenle')}</button>
        <button class="btn ghost icon" data-act="rm-remap" data-vk="${vk}" title="${t('Atamayı kaldır')}">${ic('trash')}</button></div>`
    : `<div class="muted small">${t('Kendi görevini yapıyor.')}</div>`;
  const both = macros.some(m => m.enabled !== false) && remap && remap.enabled !== false;
  return `${both ? `<div class="notice warn" style="margin:12px 0 0">${ic('info')}<div>${t('Bu tuşta atama var. Atama makrodan önce çalıştığı için makrolar tetiklenmez.')}</div></div>` : ''}
    <div class="kd-cols">
      <div class="kd-section"><h4>${t('Makrolar')}</h4>${macroItems}</div>
      <div class="kd-section"><h4>${t('Tuş eylemi')}</h4>${remapItem}</div>
    </div>
    <div class="kd-actions">
      ${isMod ? `<span class="muted small">${t('Değiştirici tuşlar (Ctrl, Shift, Alt, Win) makro kısayolu olamaz, ama başka bir tuşa dönüştürülebilir.')}</span>`
              : `<button class="btn primary" data-act="kb-macro" data-vk="${vk}" data-name="${esc(name)}">${ic('plus')}${t('Makro ata')}</button>`}
      <button class="btn" data-act="kb-remap" data-vk="${vk}" data-name="${esc(name)}">${ic('swap')}${remap ? t('Eylemi değiştir') : t('Eylem ata')}</button>
    </div>`;
}

function renderKeyDetail() {
  const el = $('#key-detail');
  if (!el || !S.config) return;
  if (S.kbSel === 'knob') {
    el.innerHTML = `<div class="kd"><div class="kd-cap knob-cap ${vkClasses(KNOB_KEYS.map(x => x[0])).join(' ')}"></div><div class="kd-main">
      <div class="kd-title">${t('Döner düğme')}</div>
      <div class="muted small">${t('Düğme bilgisayara medya tuşu olarak gelir. Bu sayfa açıkken çevir: düğme haritada yanarsa aşağıdaki tuşları gönderiyor demektir.')}</div>
      ${KNOB_KEYS.map(([vk, n, how]) => `<div class="kd-knob-row"><div class="kd-knob-head"><span class="kbd">${esc(n)}</span><span class="muted small">${how}</span></div>${assignmentBlock(vk, n)}</div>`).join('')}
    </div></div>`;
    return;
  }
  const k = S.kbSel && kbKey(S.kbSel);
  if (!k) {
    el.innerHTML = `<div class="empty" style="padding:22px">${ic('keyboard')}<h3>${t('Bir tuş seç')}</h3><p style="margin:0">${t('Haritadaki bir tuşa ya da döner düğmeye tıkla: makro ya da başka bir tuşun görevini atayabilirsin.')}</p></div>`;
    return;
  }
  if (k.fn) {
    el.innerHTML = `<div class="kd"><div class="kd-cap">Fn</div><div class="kd-main"><div class="kd-title">${t('Fn tuşu')}</div>
      <p class="muted">${t('Fn klavyenin kendi içinde işlenir ve bilgisayara sinyal göndermez, bu yüzden ona makro ya da atama verilemez. Fn kombinasyonları (Fn+1/2/3 kanal, Fn+, ışık, Fn+Win kilidi, Fn+Tab Win/Mac) klavyede çalışmaya devam eder.')}</p></div></div>`;
    return;
  }
  const name = kbName(k);
  el.innerHTML = `<div class="kd">
    <div class="kd-cap ${keyClasses(k).join(' ')}">${esc(k.space ? '␣' : k.label)}</div>
    <div class="kd-main">
      <div class="kd-title">${esc(name)}</div>
      <div class="muted small">VK 0x${k.vk.toString(16).toUpperCase().padStart(2, '0')} · ${t('tarama kodu')} ${k.ext ? 'E0 ' : ''}${k.sc.toString(16).toUpperCase().padStart(2, '0')}${k.fnl ? ' · ' + esc(t('Fn ile: {s}', { s: k.fnl })) : ''}</div>
      ${assignmentBlock(k.vk, name)}
    </div>
  </div>`;
}

async function onKeyDetailClick(e) {
  const open = e.target.closest('[data-open]');
  if (open) { S.selMacro = open.dataset.open; go('macros'); return; }
  const b = e.target.closest('[data-act][data-vk]');
  if (!b) return;
  const vk = +b.dataset.vk, name = b.dataset.name || keyName(vk);
  if (b.dataset.act === 'kb-macro') {
    newMacro({ vk, name, ctrl: false, shift: false, alt: false, win: false }, t('{n} makrosu', { n: name }));
    return;
  }
  if (b.dataset.act === 'kb-remap') {
    openActionEditor(vk, name);
    return;
  } else if (b.dataset.act === 'rm-remap') {
    S.config.remaps = S.config.remaps.filter(x => x.from !== vk);
  }
  save();
  renderRemaps();
  renderKeyboard();
  renderKeyDetail();
}

function onKeyLive(m) {
  let id;
  if (KNOB_KEYS.some(x => x[0] === m.vk)) id = 'knob';
  else {
    const k = KB_LAYOUT.find(x => x.sc === m.sc && x.ext === !!m.ext) || KB_LAYOUT.find(x => x.vk === m.vk);
    if (!k) return;
    id = k.id;
  }
  if (m.vk === 0x14 && m.down) S.caps = !S.caps;
  const el = $(`#kb [data-key="${id}"]`);
  if (id === 'knob') {  // ses tuşları anlık gelir: kısa parlama
    if (!m.down) return;
    S.pressed.add(id);
    if (el) el.classList.add('pressed');
    clearTimeout(S.knobTimer);
    S.knobTimer = setTimeout(() => { S.pressed.delete('knob'); const e2 = $('#kb [data-key="knob"]'); if (e2) e2.classList.remove('pressed'); }, 220);
    return;
  }
  if (m.down) S.pressed.add(id); else S.pressed.delete(id);
  if (el) el.classList.toggle('pressed', !!m.down);
}

// Kaydırma çubuğu çıkıp kaybolunca genişlik değişip döngüye girmesin diye: küçük değişiklikleri yok say
let kbLastWidth = 0;
function fitKeyboard() {
  const card = $('#kb-card'), kb = $('#kb');
  if (!card || !kb || !card.clientWidth) return;
  const w = card.clientWidth;
  if (Math.abs(w - kbLastWidth) < 24 && kb.style.getPropertyValue('--u')) return;
  kbLastWidth = w;
  const u = Math.max(30, Math.min(58, Math.floor((w - 44) / KB_W)));
  if (kb.style.getPropertyValue('--u') !== u + 'px') kb.style.setProperty('--u', u + 'px');
}

/* ================= makrolar ================= */
const curMacro = () => S.config.macros.find(m => m.id === S.selMacro) || null;

function renderMacros() { renderMacroList(); renderEditor(); }

function renderMacroList() {
  const list = $('#macro-list');
  const ms = S.config.macros;
  if (!ms.length) {
    list.innerHTML = `<div class="empty">${ic('zap')}<h3>${t('Makro yok')}</h3><p>${t('Sağ üstten ilk makronu oluştur.')}</p></div>`;
    return;
  }
  list.innerHTML = ms.map(m => `
    <button class="list-item ${m.id === S.selMacro ? 'sel' : ''} ${m.enabled === false ? 'off' : ''}" data-id="${m.id}">
      <div class="li-icon">${ic('zap')}</div>
      <div class="li-main">
        <div class="li-name">${esc(m.name || t('Adsız makro'))}</div>
        <div class="li-sub">${m.trigger && m.trigger.vk ? esc(comboText(m.trigger)) : t('Kısayol atanmadı')} · ${t('{n} adım', { n: m.steps.length })}</div>
      </div>
      ${S.running.has(m.id) ? '<span class="dot ok pulse"></span>' : ''}
    </button>`).join('');
}

function renderEditor() {
  const ed = $('#macro-editor');
  const m = curMacro();
  if (!m) {
    ed.innerHTML = `<div class="empty">${ic('zap')}<h3>${t('Makro seç')}</h3><p>${t('Soldan bir makro seç veya yeni bir tane oluştur.')}</p>
      <button class="btn primary" data-act="new">${ic('plus')}${t('Yeni makro')}</button></div>`;
    return;
  }
  const dup = m.trigger && m.trigger.vk && S.config.macros.find(o => o !== m && o.enabled !== false && sameCombo(o.trigger, m.trigger));
  const modes = [['once', t('Bir kez')], ['repeat', t('Tekrarla')], ['toggle', t('Aç / kapat döngü')]];
  ed.innerHTML = `<div class="editor">
    <input class="name-input" id="m-name" value="${esc(m.name)}" placeholder="${t('Makro adı')}" spellcheck="false" maxlength="60">
    <div>
      <div class="field-row">
        <div class="field-label">${t('Kısayol')}</div>
        <div class="field-body">
          <div class="trigger-box">
            ${m.trigger && m.trigger.vk ? comboHtml(m.trigger) : `<span class="muted">${t('Atanmadı')}</span>`}
            <button class="btn" data-act="trigger">${ic('keyboard')}${m.trigger && m.trigger.vk ? t('Değiştir') : t('Kısayol ata')}</button>
          </div>
          ${dup ? `<span class="badge warn">${esc(t('"{n}" ile aynı kısayol', { n: dup.name }))}</span>` : ''}
        </div>
      </div>
      <div class="field-row">
        <div class="field-label">${t('Çalışma şekli')}</div>
        <div class="field-body">
          <div class="segmented">${modes.map(([k, l]) => `<button data-mode="${k}" class="${m.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          ${m.mode === 'repeat' ? `<input class="input repeat-input" id="m-repeat" type="number" min="1" max="9999" value="${m.repeat || 1}"><span class="muted">${t('kez')}</span>` : ''}
          ${m.mode === 'toggle' ? `<span class="muted small">${t('Kısayola bas: başlar · tekrar bas: durur')}</span>` : ''}
        </div>
      </div>
      <div class="field-row">
        <div class="field-label">${t('Durum')}</div>
        <div class="field-body">
          <label class="switch"><input type="checkbox" id="m-enabled" ${m.enabled !== false ? 'checked' : ''}><span></span></label>
          <span class="muted">${m.enabled !== false ? t('Etkin') : t('Devre dışı')}</span>
        </div>
      </div>
    </div>

    <div class="card" style="padding:16px">
      <div class="steps-head">
        <h3>${t('Adımlar')} <span class="muted small">(${m.steps.length})</span></h3>
        <div class="steps-actions">
          <button class="btn rec" data-act="record" ${S.rec ? 'disabled' : ''}>${ic('record', 'fill')}${t('Kaydet')}</button>
          <button class="btn" data-act="add-key">${ic('key')}${t('Tuş')}</button>
          <button class="btn" data-act="add-text">${ic('text')}${t('Metin')}</button>
          <button class="btn" data-act="add-delay">${ic('clock')}${t('Bekleme')}</button>
        </div>
      </div>
      ${S.rec ? recorderHtml() : ''}
      <div class="steps">${m.steps.length
        ? m.steps.map((s, i, a) => stepHtml(s, i, a.length)).join('')
        : S.rec ? '' : `<div class="empty" style="padding:22px">${ic('keyboard')}<p style="margin:0">${t("<b>Kaydet</b>'e basıp tuşlara basarak ya da yukarıdaki düğmelerle adım ekle.")}</p></div>`}
      </div>
    </div>

    <div class="editor-foot">
      <button class="btn primary" data-act="test" ${m.steps.length ? '' : 'disabled'}>${ic('play', 'fill')}${t('Test et')}</button>
      <button class="btn danger" data-act="delete">${ic('trash')}${t('Sil')}</button>
      <span class="spacer"></span>
      <span class="saved" id="saved">${ic('check')}${t('Kaydedildi')}</span>
    </div>
  </div>`;
}

function stepHtml(s, i, n) {
  let type, body;
  if (s.t === 'key') {
    type = 'key';
    body = `<span class="kbd click" data-act="step-key" data-i="${i}" title="${t('Değiştirmek için tıkla')}">${esc(s.name || keyName(s.vk))}</span>
      <select class="input" data-field="a" data-i="${i}">
        ${[['press', t('Bas ve bırak')], ['down', t('Basılı tut')], ['up', t('Bırak')]].map(([k, l]) => `<option value="${k}" ${s.a === k ? 'selected' : ''}>${l}</option>`).join('')}
      </select>`;
  } else if (s.t === 'text') {
    type = 'text';
    body = `<input class="input grow" data-field="s" data-i="${i}" value="${esc(s.s)}" placeholder="${t('Yazılacak metin')}" spellcheck="false">`;
  } else {
    type = 'delay';
    body = `<span class="muted">${t('Bekle')}</span><input class="input ms" type="number" min="0" max="600000" step="10" data-field="ms" data-i="${i}" value="${s.ms}"><span class="muted">ms</span>`;
  }
  const icon = { key: 'key', text: 'text', delay: 'clock' }[type];
  return `<div class="step">
    <div class="step-no">${i + 1}</div>
    <div class="step-type st-${type}">${ic(icon)}</div>
    <div class="step-body">${body}</div>
    <div class="step-tools">
      <button class="btn ghost icon" data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="${t('Yukarı')}">${ic('up')}</button>
      <button class="btn ghost icon" data-act="down" data-i="${i}" ${i === n - 1 ? 'disabled' : ''} title="${t('Aşağı')}">${ic('down')}</button>
      <button class="btn ghost icon" data-act="del-step" data-i="${i}" title="${t('Sil')}">${ic('x')}</button>
    </div>
  </div>`;
}

function newMacro(trigger = null, name = null) {
  if (trigger && !trigger.vk) trigger = null;
  const m = { id: uid('m'), name: name || t('Makro {n}', { n: S.config.macros.length + 1 }), enabled: true, trigger, mode: 'once', repeat: 1, steps: [] };
  S.config.macros.push(m);
  S.selMacro = m.id;
  save();
  if (S.view !== 'macros') go('macros');
  renderMacros();
  const n = $('#m-name');
  if (n) { n.focus(); n.select(); }
}

/* --- kayıt --- */
function recorderHtml() {
  return `<div class="recorder">
    <span class="rec-dot"></span>
    <div style="flex:none"><b>${t('Kaydediliyor')}</b><div class="muted small">${t('Tuşlara bas. Klavye şu an sadece kayda yazıyor.')}</div></div>
    <div class="rec-keys" id="rec-keys">${recKeysHtml()}</div>
    <label class="muted small" style="display:flex;gap:6px;align-items:center;flex:none"><input type="checkbox" id="rec-delays" ${S.rec.delays ? 'checked' : ''}>${t('Gecikmeler')}</label>
    <button class="btn danger" data-act="rec-stop">${ic('stop')}${t('Durdur')}</button>
  </div>`;
}
function recKeysHtml() {
  const ev = S.rec.events.filter(e => e.down).slice(-12);
  return ev.length ? ev.map(e => `<span class="kbd">${esc(e.name)}</span>`).join('') : `<span class="muted small">${t('Tuş bekleniyor…')}</span>`;
}
function startRecording() {
  if (!curMacro()) return;
  S.rec = { events: [], delays: true };
  send({ cmd: 'startRecord' });
  renderEditor();
}
function stopRecording() {
  if (!S.rec) return;
  send({ cmd: 'stopModes' });
  const steps = eventsToSteps(S.rec.events, S.rec.delays);
  const m = curMacro();
  S.rec = null;
  if (m && steps.length) {
    m.steps.push(...steps);
    save();
    toast(t('{n} adım eklendi', { n: steps.length }), 'ok');
  }
  renderMacros();
}
function eventsToSteps(ev, withDelays) {
  const out = [];
  const held = new Map();
  let prevT = null;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (withDelays && prevT !== null) {
      const d = Math.round((e.t - prevT) / 10) * 10;
      if (d >= 20) out.push({ t: 'delay', ms: d });
    }
    const nx = ev[i + 1];
    if (e.down && nx && !nx.down && nx.vk === e.vk) {
      out.push({ t: 'key', vk: e.vk, name: e.name, a: 'press' });
      prevT = nx.t;
      i++;
      continue;
    }
    if (e.down) held.set(e.vk, e.name); else held.delete(e.vk);
    out.push({ t: 'key', vk: e.vk, name: e.name, a: e.down ? 'down' : 'up' });
    prevT = e.t;
  }
  held.forEach((name, vk) => out.push({ t: 'key', vk, name, a: 'up' }));  // basılı kalanları bırak
  return out;
}

/* --- test --- */
async function testMacro() {
  const m = curMacro();
  if (!m || !m.steps.length) return;
  const btn = $('[data-act=test]');
  btn.disabled = true;
  toast(t('Test birazdan başlıyor. Not Defteri gibi bir metin alanına tıkla.'), '', 'play');
  for (let i = 5; i > 0; i--) {
    btn.innerHTML = `${ic('clock')}${i}…`;
    await sleep(1000);
  }
  send({ cmd: 'playMacro', macro: m });
  btn.innerHTML = `${ic('play', 'fill')}${t('Test et')}`;
  btn.disabled = false;
}

async function onEditorClick(e) {
  const b = e.target.closest('[data-act],[data-mode]');
  if (!b) return;
  const m = curMacro();
  if (b.dataset.mode && m) {
    m.mode = b.dataset.mode;
    save();
    renderEditor();
    return;
  }
  const act = b.dataset.act, i = +b.dataset.i;
  switch (act) {
    case 'new': newMacro(); break;
    case 'trigger': {
      const r = await pickKey({ title: t('Makro kısayolu'), sub: t('Ctrl, Shift, Alt veya Win ile birlikte de basabilirsin. Kullanmadığın bir tuş (ör. F13–F24, Pause, Scroll Lock) en iyisidir.') });
      if (r) { m.trigger = { vk: r.vk, name: r.name, ctrl: !!r.ctrl, shift: !!r.shift, alt: !!r.alt, win: !!r.win }; save(); renderMacros(); }
      break;
    }
    case 'record': startRecording(); break;
    case 'rec-stop': stopRecording(); break;
    case 'add-key': {
      const r = await pickKey({ title: t('Adım için tuş'), sub: t('Ctrl+C gibi bir kısayola basarsan gerekli adımlar otomatik eklenir.') });
      if (!r) break;
      const mods = [[r.ctrl, 0xA2, t('Sol Ctrl')], [r.shift, 0xA0, t('Sol Shift')], [r.alt, 0xA4, 'Alt'], [r.win, 0x5B, 'Win']].filter(x => x[0]);
      mods.forEach(([, vk, name]) => m.steps.push({ t: 'key', vk, name, a: 'down' }));
      m.steps.push({ t: 'key', vk: r.vk, name: r.name, a: 'press' });
      mods.reverse().forEach(([, vk, name]) => m.steps.push({ t: 'key', vk, name, a: 'up' }));
      save();
      renderMacros();
      break;
    }
    case 'add-text': {
      m.steps.push({ t: 'text', s: '' });
      save();
      renderMacros();
      const inputs = $$('#macro-editor [data-field=s]');
      if (inputs.length) inputs[inputs.length - 1].focus();
      break;
    }
    case 'add-delay': m.steps.push({ t: 'delay', ms: 100 }); save(); renderMacros(); break;
    case 'step-key': {
      const r = await pickKey({ title: t('Tuşu değiştir'), sub: t('Sadece tuş alınır, Ctrl/Shift yok sayılır.') });
      if (r) { Object.assign(m.steps[i], { vk: r.vk, name: r.name }); save(); renderEditor(); }
      break;
    }
    case 'up': if (i > 0) { [m.steps[i - 1], m.steps[i]] = [m.steps[i], m.steps[i - 1]]; save(); renderEditor(); } break;
    case 'down': if (i < m.steps.length - 1) { [m.steps[i + 1], m.steps[i]] = [m.steps[i], m.steps[i + 1]]; save(); renderEditor(); } break;
    case 'del-step': m.steps.splice(i, 1); save(); renderMacros(); break;
    case 'test': testMacro(); break;
    case 'delete': {
      const used = S.config.remaps.filter(r => actType(r) === 'macro' && r.macroId === m.id).length;
      if (!(await confirmBox(t('Makroyu sil'), t('"{n}" kalıcı olarak silinecek.', { n: m.name }) + (used ? t(' Bu makroyu çalıştıran {n} tuş eylemi de çalışmaz hale gelir.', { n: used }) : '')))) break;
      const idx = S.config.macros.indexOf(m);
      S.config.macros.splice(idx, 1);
      const next = S.config.macros[Math.min(idx, S.config.macros.length - 1)];
      S.selMacro = next ? next.id : null;
      save();
      renderMacros();
      break;
    }
  }
}

function onEditorInput(e) {
  const m = curMacro();
  if (!m) return;
  const el = e.target;
  if (el.id === 'm-name') { m.name = el.value; save(); renderMacroList(); return; }
  if (el.id === 'm-repeat') { m.repeat = Math.max(1, Math.min(9999, parseInt(el.value, 10) || 1)); save(); return; }
  if (el.id === 'rec-delays' && S.rec) { S.rec.delays = el.checked; return; }
  if (el.id === 'm-enabled') { m.enabled = el.checked; save(); renderMacros(); return; }
  const f = el.dataset.field;
  if (!f) return;
  const s = m.steps[+el.dataset.i];
  if (!s) return;
  if (f === 'ms') s.ms = Math.max(0, Math.min(600000, parseInt(el.value, 10) || 0));
  else s[f] = el.value;
  save();
  if (f === 'a') renderEditor();
}

/* ================= tuş eylemleri (tuş atama) ================= */
const ACTION_TYPES = [
  ['key', t('Tuş / kısayol gönder'), 'keyboard', t('Başka bir tuş veya Ctrl + C gibi bir kısayol')],
  ['open', t('Program, dosya veya site aç'), 'folder', t('Uygulama, klasör, belge ya da web sitesi')],
  ['text', t('Metin yaz'), 'text', t('Hazır bir yazıyı tek tuşla yaz')],
  ['disable', t('Tuşu devre dışı bırak'), 'x', t('Tuşa basınca hiçbir şey olmasın')],
  ['macro', t('Makro çalıştır'), 'zap', t('Makrolar sayfasındaki bir makroyu başlat')],
];
const actType = r => r.action || 'key';

function actionValid(r) {
  switch (actType(r)) {
    case 'key': return !!r.to;
    case 'open': return !!(r.path || '').trim();
    case 'text': return !!r.text;
    case 'disable': return true;
    case 'macro': return S.config.macros.some(m => m.id === r.macroId);
  }
  return false;
}

function baseName(p) {
  p = (p || '').trim();
  if (/^https?:\/\//i.test(p)) return p.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
  return p.split(/[\\/]/).pop().replace(/\.(exe|lnk|bat|cmd)$/i, '') || p;
}

const actionTarget = r => ({ vk: r.to, name: r.toName, ctrl: r.ctrl, shift: r.shift, alt: r.alt, win: r.win });

function actionSummary(r) {
  switch (actType(r)) {
    case 'key': return r.to ? t('{c} gönder', { c: comboText(actionTarget(r)) }) : t('Tuş seçilmedi');
    case 'open': return r.path ? t('{n} aç', { n: baseName(r.path) }) : t('Yol seçilmedi');
    case 'text': return r.text ? t('Yaz: “{s}”', { s: r.text.length > 40 ? r.text.slice(0, 40) + '…' : r.text }) : t('Metin boş');
    case 'disable': return t('Devre dışı');
    case 'macro': { const m = S.config.macros.find(x => x.id === r.macroId); return m ? t('Makro: {n}', { n: m.name }) : t('Makro seçilmedi'); }
  }
  return '';
}

function actionShort(r) {
  switch (actType(r)) {
    case 'key': return '→ ' + comboText(actionTarget(r));
    case 'open': return '▶ ' + baseName(r.path);
    case 'text': return t('✎ metin');
    case 'disable': return t('⦸ kapalı');
    case 'macro': { const m = S.config.macros.find(x => x.id === r.macroId); return '⚡ ' + (m ? m.name : '?'); }
  }
  return '';
}

// Etkinlik listesi için C++'a giden kısa ad
function actionLabel(r) {
  return `${r.fromName || keyName(r.from)}: ${actionSummary(r)}`;
}

function actionIcon(r) {
  return (ACTION_TYPES.find(a => a[0] === actType(r)) || ACTION_TYPES[0])[2];
}

function renderRemaps() {
  const el = $('#remap-list');
  const rs = S.config.remaps;
  if (!rs.length) {
    el.innerHTML = `<div class="card empty">${ic('swap')}<h3>${t('Tuş ataması yok')}</h3>
      <p>${t('Bir tuşa başka bir tuşun ya da kısayolun görevini verebilir, program veya site açtırabilir, metin yazdırabilir ya da tuşu kapatabilirsin.')}</p>
      <button class="btn primary" data-act="new-remap">${ic('plus')}${t('Yeni atama')}</button></div>`;
    return;
  }
  el.innerHTML = rs.map((r, i) => `
    <div class="remap ${r.enabled === false ? 'off' : ''} ${actionValid(r) ? '' : 'invalid'}">
      <div class="side"><span class="small">${t('Basılan tuş')}</span><span class="kbd">${esc(r.fromName || keyName(r.from))}</span></div>
      <div class="arrow">${ic('arrow')}</div>
      <div class="side"><span class="small">${esc((ACTION_TYPES.find(a => a[0] === actType(r)) || [])[1] || '')}</span>
        <div class="act-sum"><span class="act-ic">${ic(actionIcon(r))}</span><span>${esc(actionSummary(r))}</span></div></div>
      <label class="switch" title="${t('Etkin')}"><input type="checkbox" data-act="toggle" data-i="${i}" ${r.enabled !== false ? 'checked' : ''}><span></span></label>
      <button class="btn" data-act="edit" data-i="${i}">${t('Düzenle')}</button>
      <button class="btn ghost icon" data-act="del" data-i="${i}" title="${t('Sil')}">${ic('trash')}</button>
    </div>`).join('');
}

/* --- eylem düzenleyici penceresi --- */
function openActionEditor(fromVk, fromName) {
  const existing = S.config.remaps.find(r => r.from === fromVk);
  S.ae = existing
    ? Object.assign({ action: 'key' }, JSON.parse(JSON.stringify(existing)), { _existing: true })
    : { id: uid('r'), from: fromVk, fromName, enabled: true, action: 'key', _existing: false };
  renderActionEditor();
}

const QUICK_OPEN = [
  [t('Hesap Makinesi'), 'calc.exe'], [t('Not Defteri'), 'notepad.exe'], [t('Dosya Gezgini'), 'explorer.exe'],
  [t('Görev Yöneticisi'), 'taskmgr.exe'], ['YouTube', 'https://www.youtube.com'], ['Google', 'https://www.google.com'],
];

function renderActionEditor() {
  const d = S.ae;
  if (!d) return;
  const at = actType(d);
  let body = '';
  if (at === 'key') {
    body = `<div class="trigger-box">${d.to ? comboHtml(actionTarget(d)) : `<span class="muted">${t('Seçilmedi')}</span>`}
        <button class="btn" data-ae="pick-to">${ic('keyboard')}${t('Kısayol yakala')}</button></div>
      <div class="muted small" style="margin-top:8px">${t('Ctrl + C gibi bir kısayola basabilir ya da listeden medya tuşu seçebilirsin.')}</div>`;
  } else if (at === 'open') {
    body = `<div class="ae-row"><input class="input grow" id="ae-path" value="${esc(d.path || '')}" placeholder="${esc(t('C:\\...\\program.exe veya https://site.com'))}" spellcheck="false">
        <button class="btn" data-ae="browse">${ic('folder')}${t('Seç')}</button></div>
      <input class="input" id="ae-args" value="${esc(d.args || '')}" placeholder="${t('Parametreler (isteğe bağlı)')}" spellcheck="false" style="width:100%;margin-top:8px">
      <div class="muted small" style="margin:12px 0 6px">${t('Hızlı seçim')}</div>
      <div class="chips">${QUICK_OPEN.map(([n, p]) => `<button class="chip" data-ae="quick" data-path="${esc(p)}">${esc(n)}</button>`).join('')}</div>`;
  } else if (at === 'text') {
    body = `<textarea class="input" id="ae-text" rows="4" placeholder="${esc(t("Bu tuşa basınca yazılacak metin. Alt satıra geçmek Enter'a basmak gibidir."))}" spellcheck="false">${esc(d.text || '')}</textarea>`;
  } else if (at === 'disable') {
    body = `<div class="notice warn" style="margin:0">${ic('info')}<div>${t('Bu tuşa basınca hiçbir şey olmayacak. Geri açmak için atamayı kapat ya da kaldır.')}</div></div>`;
  } else if (at === 'macro') {
    const ms = S.config.macros;
    body = ms.length
      ? `<select class="input" id="ae-macro" style="width:100%"><option value="">${t('Makro seç…')}</option>
          ${ms.map(m => `<option value="${m.id}" ${d.macroId === m.id ? 'selected' : ''}>${esc(m.name || t('Adsız makro'))} (${t('{n} adım', { n: m.steps.length })})</option>`).join('')}</select>
         <div class="muted small" style="margin-top:8px">${t('Makronun kendi kısayolu olmasa da bu tuşla çalışır.')}</div>`
      : `<div class="notice" style="margin:0">${ic('info')}<div>${t('Henüz makro yok. Önce Makrolar sayfasından bir makro oluştur.')}</div></div>`;
  }

  const m = $('#modal');
  m.innerHTML = `<div class="modal-box wide">
    <h2>${t('Tuş eylemi')}</h2>
    <div class="ae-key"><span class="kbd big">${esc(d.fromName || keyName(d.from))}</span><span class="muted">${t('tuşuna basınca:')}</span></div>
    <div class="ae-types">${ACTION_TYPES.map(([k, l, i, desc]) => `
      <button class="ae-type ${at === k ? 'on' : ''}" data-ae="type" data-type="${k}">${ic(i)}<span><b>${l}</b><small>${desc}</small></span></button>`).join('')}</div>
    <div class="ae-body">${body}</div>
    <div class="modal-foot">
      ${d._existing ? `<button class="btn danger" data-ae="remove">${ic('trash')}${t('Atamayı kaldır')}</button>` : ''}
      <span style="flex:1"></span>
      <button class="btn" data-ae="cancel">${t('İptal')}</button>
      <button class="btn primary" data-ae="save">${ic('check')}${t('Ata')}</button>
    </div>
  </div>`;
  m.classList.remove('hidden');
  m.onclick = onActionEditorClick;
  m.oninput = onActionEditorInput;
  m.onchange = onActionEditorInput;
}

function onActionEditorInput(e) {
  const d = S.ae;
  if (!d) return;
  const el = e.target;
  if (el.id === 'ae-path') d.path = el.value;
  else if (el.id === 'ae-args') d.args = el.value;
  else if (el.id === 'ae-text') d.text = el.value;
  else if (el.id === 'ae-macro') d.macroId = el.value;
}

function closeActionEditor() {
  S.ae = null;
  const m = $('#modal');
  m.oninput = m.onchange = null;
  closeModal();
}

async function onActionEditorClick(e) {
  const d = S.ae;
  if (!d) return;
  if (e.target === $('#modal')) return closeActionEditor();
  const b = e.target.closest('[data-ae]');
  if (!b) return;
  switch (b.dataset.ae) {
    case 'type':
      d.action = b.dataset.type;
      renderActionEditor();
      break;
    case 'pick-to': {
      const r = await pickKey({ title: t('Gönderilecek tuş'), sub: t('Tek bir tuşa ya da Ctrl + C gibi bir kısayola bas.') });
      if (r) Object.assign(d, { to: r.vk, toName: r.name, ctrl: !!r.ctrl, shift: !!r.shift, alt: !!r.alt, win: !!r.win });
      renderActionEditor();  // pickKey pencereyi kullandı: düzenleyiciyi geri aç
      break;
    }
    case 'browse':
      send({ cmd: 'pickFile' });
      break;
    case 'quick':
      d.path = b.dataset.path;
      d.args = '';
      renderActionEditor();
      break;
    case 'cancel':
      closeActionEditor();
      break;
    case 'remove':
      S.config.remaps = S.config.remaps.filter(r => r.from !== d.from);
      closeActionEditor();
      afterRemapChange();
      toast(t('Atama kaldırıldı'), 'ok');
      break;
    case 'save': {
      if (!actionValid(d)) {
        const msg = { key: t('Gönderilecek tuşu seç'), open: t('Açılacak programı ya da siteyi seç'), text: t('Yazılacak metni gir'), macro: t('Bir makro seç') }[actType(d)];
        toast(msg || t('Eksik bilgi'), 'warn');
        break;
      }
      const r = Object.assign({}, d);
      delete r._existing;
      if (r.path) r.path = r.path.trim();
      r.label = actionLabel(r);
      const idx = S.config.remaps.findIndex(x => x.from === r.from);
      if (idx >= 0) S.config.remaps[idx] = r; else S.config.remaps.push(r);
      closeActionEditor();
      afterRemapChange();
      toast(`${r.fromName || keyName(r.from)}: ${actionSummary(r)}`, 'ok', 'check');
      break;
    }
  }
}

function afterRemapChange() {
  save();
  renderRemaps();
  renderKeyboard();
  renderKeyDetail();
}

async function newRemap() {
  if (S.view !== 'remap' && S.view !== 'keyboard') go('remap');
  const res = await pickKey({ title: t('Hangi tuş?'), sub: t('Görevini değiştirmek istediğin tuşa bas ya da listeden seç.') });
  if (!res) return;
  openActionEditor(res.vk, res.name);
}

async function onRemapClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act, r = S.config.remaps[+b.dataset.i];
  if (act === 'new-remap') return newRemap();
  if (!r) return;
  if (act === 'edit') openActionEditor(r.from, r.fromName);
  else if (act === 'del') { S.config.remaps.splice(+b.dataset.i, 1); afterRemapChange(); }
}

function onRemapChange(e) {
  const el = e.target;
  if (el.dataset.act !== 'toggle') return;
  const r = S.config.remaps[+el.dataset.i];
  if (r) { r.enabled = el.checked; afterRemapChange(); }
}

/* ================= ayarlar ================= */
const pct = v => (LANG === 'tr' ? '%' + v : v + '%');

// Dil değişince ayarı hemen kaydet ve arayüzü yeni dille yeniden yükle
function setLanguage(lang) {
  if (lang === LANG) return;
  S.config.settings.language = lang;
  clearTimeout(saveTimer);
  send({ cmd: 'saveConfig', config: S.config });
  setTimeout(() => {
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    u.hash = 'settings';
    location.replace(u.href);
  }, 150);
}

function toggleRow(key, title, desc) {
  return `<div class="setting"><div><div class="s-title">${title}</div><div class="s-desc">${desc}</div></div>
    <label class="switch"><input type="checkbox" data-setting="${key}" ${S.config.settings[key] ? 'checked' : ''}><span></span></label></div>`;
}

function renderSettings() {
  const s = S.config.settings, info = S.info;
  const row = (k, v) => `<div class="info-row"><span class="k">${k}</span><span>${esc(v)}</span></div>`;
  $('#settings').innerHTML = `
    <div class="card">
      <div class="design-head"><div class="card-title">${ic('grid')}${t('Arayüz tasarımı')}</div>
        <button class="btn" id="tour-start">${t('Tasarım turu')} →</button></div>
      <div class="designs">
        ${DESIGNS.map(([id, name, description]) => `
          <button class="design-choice" data-style="${id}" aria-pressed="${s.design === id}">
            <span class="sample" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <strong>${t(name)}</strong><span class="small muted">${t(description)}</span>
          </button>`).join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-title">${ic('sliders')}${t('Genel')}</div>
      ${toggleRow('autostart', t('Windows açılışında başlat'), t('Oturum açınca uygulama sistem tepsisinde gizli olarak başlar.'))}
      ${toggleRow('closeToTray', t('Kapatınca sistem tepsisine küçült'), t("Pencereyi kapatsan da makrolar çalışmaya devam eder. Tamamen kapatmak için tepsi simgesine sağ tıklayıp Çıkış'ı seç."))}
      <div class="setting"><div><div class="s-title">${t('Dil')}</div><div class="s-desc">${t('Uygulamanın dili')}</div></div>
        <div class="segmented" id="lang-seg">
          <button data-lang="tr" class="${LANG === 'tr' ? 'on' : ''}">Türkçe</button>
          <button data-lang="en" class="${LANG === 'en' ? 'on' : ''}">English</button>
        </div></div>
      <div class="setting"><div><div class="s-title">${t('Tema')}</div><div class="s-desc">${t('Uygulamanın görünümü')}</div></div>
        <div class="segmented" id="theme-seg">
          <button data-theme="dark" class="${s.theme !== 'light' ? 'on' : ''}">${t('Koyu')}</button>
          <button data-theme="light" class="${s.theme === 'light' ? 'on' : ''}">${t('Açık')}</button>
        </div></div>
    </div>
    <div class="card">
      <div class="card-title">${ic('battery')}${t('Pil')}</div>
      ${toggleRow('notify', t('Düşük pil bildirimi'), t('Pil eşiğin altına düşünce Windows bildirimi gösterilir.'))}
      <div class="setting"><div><div class="s-title">${t('Bildirim eşiği')}</div><div class="s-desc">${t('Pil bu yüzdeye inince uyar')}</div></div>
        <div class="range"><input type="range" min="5" max="50" step="5" id="low-range" value="${s.lowBattery}"><span class="val" id="low-val">${pct(s.lowBattery)}</span></div></div>
    </div>
    <div class="card">
      <div class="card-title">${ic('radio')}${t('Cihaz')}</div>
      ${toggleRow('pollDongle', t('2.4G bağlantısını algıla'), t('Alıcıya 4 saniyede bir salt okunur durum komutu (01) gönderir. Kapatırsan 2.4G modu algılanamaz.'))}
      <div class="info-rows">
        ${row(t('2.4G alıcı'), t('USB 32C2:0018 · kontrol kanalı 0xFFB5'))}
        ${row('Bluetooth', '32C2:6621 · Nordic nRF52')}
        ${row(t('Klavye kancası'), info.hookOk ? t('Çalışıyor') : t('Kurulamadı'))}
      </div>
    </div>
    <div class="card">
      <div class="card-title">${ic('download')}${t('Güncellemeler')}</div>
      ${toggleRow('autoUpdate', t('Güncellemeleri otomatik denetle'), t('Açılışta ve günde bir kez GitHub\'da yeni sürüm olup olmadığına bakar. Güncelleme sadece sen onaylayınca kurulur.'))}
      <div class="setting update-box" id="update-box"></div>
    </div>
    <div class="card">
      <div class="card-title">${ic('folder')}${t('Veri')}</div>
      <div class="setting"><div><div class="s-title">${t('Dışa aktar')}</div><div class="s-desc">${t('Makro ve tuş atamalarını bir JSON dosyasına kaydet.')}</div></div>
        <button class="btn" data-act="export">${ic('download')}${t('Dışa aktar')}</button></div>
      <div class="setting"><div><div class="s-title">${t('İçe aktar')}</div><div class="s-desc">${t('Dışa aktarılmış dosyadaki makro ve atamaları ekle.')}</div></div>
        <button class="btn" data-act="import">${ic('upload')}${t('İçe aktar')}</button></div>
      <div class="setting"><div><div class="s-title">${t('Ayar klasörü')}</div><div class="s-desc">${esc(info.configPath || '')}</div></div>
        <button class="btn" data-act="folder">${ic('folder')}${t('Klasörü aç')}</button></div>
    </div>`;
}

// sol menüdeki kart + Ayarlar'daki satır
function renderUpdate() {
  const u = S.update || {};
  const ver = (S.info && S.info.version) || '';
  const avail = u.state === 'available';
  const bar = `<div class="progress"><i style="width:${Math.max(0, u.pct || 0)}%"></i></div>`;
  const dlText = u.launched ? t('Kuruluyor… uygulama yeniden açılacak')
    : t('İndiriliyor… {p}', { p: u.pct >= 0 ? pct(u.pct) : '' });

  const card = $('#update-card');
  if (card) {
    card.classList.toggle('hidden', !avail);
    card.innerHTML = !avail ? '' : `
      <div class="label">${ic('download')}${esc(t('Yeni sürüm: {v}', { v: u.latest }))}</div>
      ${u.downloading ? `<div class="sub">${esc(dlText)}</div>${bar}`
        : `<button class="btn primary" data-update="install">${t('Güncelle')}</button>`}`;
  }

  const box = $('#update-box');
  if (box) {
    let desc = 'Zeron Control ' + esc(ver);
    if (u.checking) desc += ' · ' + t('Denetleniyor…');
    else if (avail) desc += ' · ' + esc(t('{v} sürümü hazır', { v: u.latest }));
    else if (u.state === 'none') desc += ' · ' + t('En güncel sürüm');
    else if (u.state === 'error') desc += ' · ' + t('Denetlenemedi');
    const actions = u.downloading
      ? `<span class="muted small">${esc(dlText)}</span>${bar}`
      : avail
        ? `<button class="btn" data-update="notes">${t('Neler yeni?')}</button><button class="btn primary" data-update="install">${ic('download')}${t('Güncelle')}</button>`
        : `<button class="btn" data-update="check" ${u.checking ? 'disabled' : ''}>${ic('refresh')}${t('Şimdi denetle')}</button>`;
    box.innerHTML = `<div><div class="s-title">${t('Sürüm')}</div><div class="s-desc">${desc}</div></div><div class="update-actions">${actions}</div>`;
  }
}

function onUpdateClick(e) {
  const b = e.target.closest('[data-update]');
  if (!b) return;
  const act = b.dataset.update;
  if (act === 'check') {
    S.update = Object.assign({}, S.update, { checking: true });
    renderUpdate();
    send({ cmd: 'checkUpdate' });
  } else if (act === 'install') {
    S.update = Object.assign({}, S.update, { downloading: true, pct: 0 });
    renderUpdate();
    send({ cmd: 'installUpdate' });
  } else if (act === 'notes') {
    const u = S.update || {};
    const m = $('#modal');
    m.innerHTML = `<div class="modal-box"><h2>${esc(t('Yeni sürüm: {v}', { v: u.latest }))}</h2>
      <div class="muted" style="white-space:pre-wrap;max-height:340px;overflow:auto">${esc(u.notes || '')}</div>
      <div class="modal-foot"><button class="btn" data-r="close">${t('Kapat')}</button><button class="btn primary" data-update="install">${ic('download')}${t('Güncelle')}</button></div></div>`;
    m.classList.remove('hidden');
    m.onclick = ev => {
      if (ev.target.closest('[data-update=install]')) { closeModal(); onUpdateClick(ev); }
      else if (ev.target === m || ev.target.closest('[data-r=close]')) closeModal();
    };
  }
}

function onSettingsChange(e) {
  const el = e.target;
  const key = el.dataset.setting;
  if (key) {
    S.config.settings[key] = el.checked;
    save();
    if (key === 'pollDongle') send({ cmd: 'refresh' });
  }
  if (el.id === 'low-range') { S.config.settings.lowBattery = +el.value; save(); }
}

function onSettingsInput(e) {
  if (e.target.id === 'low-range') $('#low-val').textContent = pct(e.target.value);
}

function onSettingsClick(e) {
  if (e.target.closest('[data-update]')) return onUpdateClick(e);
  const lg = e.target.closest('[data-lang]');
  if (lg) { setLanguage(lg.dataset.lang); return; }
  if (e.target.closest('#tour-start')) { startTour(); return; }
  const design = e.target.closest('.design-choice');
  if (design) {
    S.config.settings.design = design.dataset.style;
    applyTheme();
    $$('.design-choice').forEach(btn => btn.setAttribute('aria-pressed', String(btn === design)));
    save();
    return;
  }
  const th = e.target.closest('[data-theme]');
  if (th) { S.config.settings.theme = th.dataset.theme; save(); applyTheme(); renderSettings(); renderUpdate(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'folder') send({ cmd: 'openConfigFolder' });
  if (b.dataset.act === 'import') $('#import-file').click();
  if (b.dataset.act === 'export') {
    const data = { app: 'ZeronControl', format: 1, macros: S.config.macros, remaps: S.config.remaps };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'zeron-makrolar.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
}

function onImport(e) {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  f.text().then(txt => {
    const d = JSON.parse(txt);
    const ms = Array.isArray(d.macros) ? d.macros : [];
    const rs = Array.isArray(d.remaps) ? d.remaps : [];
    ms.forEach(m => S.config.macros.push(Object.assign({}, m, { id: uid('m'), steps: Array.isArray(m.steps) ? m.steps : [] })));
    rs.forEach(r => { if (!S.config.remaps.some(o => o.from === r.from)) S.config.remaps.push(Object.assign({}, r, { id: uid('r') })); });
    save();
    renderAll();
    toast(t('{m} makro, {r} atama içe aktarıldı', { m: ms.length, r: rs.length }), 'ok');
  }).catch(() => toast(t('Dosya okunamadı'), 'warn'));
}

/* ================= başlat ================= */
function startTour() {
  if (preview) return;
  const views = $$('#nav [data-view]').map(b => b.dataset.view);
  const dialog = document.createElement('dialog');
  dialog.id = 'tour';
  dialog.setAttribute('aria-label', t('Tasarım turu'));
  dialog.innerHTML = `<div class="tour-bar">
    <div class="segmented">${DESIGNS.map(([id, name]) => `<button data-look="${id}">${t(name)}</button>`).join('')}</div>
    <button class="btn" data-step="-1" aria-label="${t('Önceki')}">←</button>
    <strong aria-live="polite"></strong>
    <button class="btn" data-step="1" aria-label="${t('Sonraki')}">→</button>
    <span class="small muted">${t('Örnek veriler')}</span>
    <button class="btn" id="tour-theme"></button>
    <button class="btn primary" id="tour-apply">${t('Uygula')}</button>
    <button class="btn" id="tour-close">${t('Kapat')}</button>
  </div><iframe title="${t('Tasarım turu')}" tabindex="-1"></iframe>`;
  document.body.append(dialog);
  let index = 0, design = S.config.settings.design;
  let light = S.config.settings.theme === 'light';
  function show() {
    const view = views[index];
    dialog.querySelector('strong').textContent = `${index + 1}/${views.length} · ${$('#view-' + view + ' h1').textContent}`;
    dialog.querySelectorAll('[data-look]').forEach(b => {
      b.classList.toggle('on', b.dataset.look === design);
      b.setAttribute('aria-pressed', String(b.dataset.look === design));
    });
    dialog.querySelector('#tour-theme').textContent = light ? '☾ ' + t('Koyu') : '☀ ' + t('Açık');
    dialog.querySelector('iframe').src = `index.html?lang=${LANG}&design=${design}&theme=${light ? 'light' : 'dark'}&screen=${view}`;
  }
  dialog.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'tour-close') return dialog.close();
    if (b.id === 'tour-apply') {
      dialog.close();
      if (light !== (S.config.settings.theme === 'light')) {
        $('#theme-seg [data-theme="' + (light ? 'light' : 'dark') + '"]').click();
      }
      $('.design-choice[data-style="' + design + '"]').click();
      return;
    }
    if (b.dataset.look) design = b.dataset.look;
    if (b.id === 'tour-theme') light = !light;
    if (b.dataset.step) index = (index + Number(b.dataset.step) + views.length) % views.length;
    show();
  };
  const navigate = e => {
    if (e.source !== dialog.querySelector('iframe').contentWindow || !views.includes(e.data)) return;
    index = views.indexOf(e.data);
    show();
  };
  window.addEventListener('message', navigate);
  dialog.onclose = () => {
    window.removeEventListener('message', navigate);
    dialog.remove();
  };
  dialog.showModal();
  show();
}

function init() {
  translateDom();
  hydrateIcons();
  createSummaries();
  $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => (b.dataset.goto === 'macros' ? newMacro() : newRemap())));
  $('#btn-refresh').addEventListener('click', () => { send({ cmd: 'refresh' }); toast(t('Durum yenileniyor'), '', 'refresh'); });
  $('#btn-new-macro').addEventListener('click', () => newMacro());
  $('#btn-stop-all').addEventListener('click', () => { send({ cmd: 'stopMacros' }); toast(t('Çalışan makrolar durduruldu'), 'ok'); });
  $('#btn-new-remap').addEventListener('click', newRemap);
  $('#engine-toggle').addEventListener('change', e => {
    S.config.settings.enabled = e.target.checked;
    $('#engine-sub').textContent = e.target.checked ? t('Etkin') : t('Duraklatıldı');
    save();
  });

  $('#macro-list').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (!b || S.rec) return;
    S.selMacro = b.dataset.id;
    renderMacros();
  });
  const ed = $('#macro-editor');
  ed.addEventListener('click', onEditorClick);
  ed.addEventListener('input', onEditorInput);
  ed.addEventListener('change', e => { if (e.target.matches('select,[type=checkbox]')) onEditorInput(e); });

  const rl = $('#remap-list');
  rl.addEventListener('click', onRemapClick);
  rl.addEventListener('change', onRemapChange);

  const st = $('#settings');
  st.addEventListener('change', onSettingsChange);
  st.addEventListener('input', onSettingsInput);
  st.addEventListener('click', onSettingsClick);
  $('#import-file').addEventListener('change', onImport);

  $('#kb').addEventListener('click', e => {
    const b = e.target.closest('[data-key]');
    if (!b) return;
    S.kbSel = S.kbSel === b.dataset.key ? null : b.dataset.key;
    renderKeyboard();
    renderKeyDetail();
  });
  $('#key-detail').addEventListener('click', onKeyDetailClick);
  $('#update-card').addEventListener('click', onUpdateClick);
  new ResizeObserver(fitKeyboard).observe($('#kb-card'));

  if (host) {
    host.addEventListener('message', e => onMessage(e.data));
    send({ cmd: 'ready' });
    if (location.hash === '#settings') S.startView = 'settings';
  } else {
    // Tarayıcıda önizleme için örnek veri
    const params = new URLSearchParams(location.search);
    const demo = {
      settings: { design: params.get('design'), theme: params.get('theme') || 'dark' },
      macros: [
        { id: 'm1', name: t('E-posta imzası'), enabled: true, mode: 'once', trigger: { vk: 0x7C, name: 'F13' },
          steps: [{ t: 'text', s: t('Saygılarımla,') }, { t: 'delay', ms: 120 }, { t: 'key', vk: 0x0D, name: 'Enter', a: 'press' }] },
        { id: 'm2', name: t('Oyun: hızlı tıklama'), enabled: true, mode: 'toggle', trigger: { vk: 0x51, name: 'Q', ctrl: true, shift: true }, steps: [] },
        { id: 'm3', name: t('Ekran görüntüsü'), enabled: true, mode: 'once', trigger: { vk: 0x42, name: 'B', ctrl: true }, steps: [] },
      ],
      remaps: [{ id: 'r1', from: 0x14, fromName: 'Caps Lock', to: 0xA2, toName: t('Sol Ctrl'), enabled: true }, { id: 'r2', from: 0x2E, fromName: 'Del', to: 0xB3, toName: t('Oynat/Duraklat'), enabled: true }, { id: 'r3', from: 0xAD, fromName: t('Sessiz'), to: 0xB3, toName: t('Oynat/Duraklat'), enabled: true }, { id: 'r4', from: 0x24, fromName: 'Home', action: 'open', path: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe', enabled: true }, { id: 'r5', from: 0x23, fromName: 'End', action: 'text', text: t('Merhaba, nasılsın?'), enabled: true }, { id: 'r6', from: 0x5B, fromName: 'Win', action: 'disable', enabled: true }, { id: 'r7', from: 0x22, fromName: 'PgDn', action: 'macro', macroId: 'm1', enabled: true }],
    };
    onMessage({ type: 'init', config: demo, version: 'önizleme', hookOk: true, mica: false });
    document.body.classList.add('noanim');
    if (preview && $$('#nav [data-view]').some(b => b.dataset.view === params.get('screen'))) {
      S.kbSel = 'knob';
      go(params.get('screen'));
    }
    else if (location.hash === '#ae') { go('remap'); openActionEditor(0x24, 'Home'); }
    else if (location.hash) { const [v, sel] = location.hash.slice(1).split('='); S.kbSel = sel || 'knob'; go(v); }
    if (new URLSearchParams(location.search).has('upd')) onMessage({ type: 'update', state: 'available', latest: 'v1.2.0', current: '1.1.0', notes: '' });
    onMessage({ type: 'status', mode: 'BT1', dongle: { present: true, linked: 0, polled: true }, bt: [{ name: 'Rampage Zeron BT1', slot: 'BT1', connected: true, battery: 99 }], battery: 99, batteryTime: Date.now(), batterySource: 'live', time: Date.now() });
  }
}

if (preview) {
  document.addEventListener('click', e => {
    if (e.target.closest('.summary .more')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const nav = e.target.closest('[data-view],[data-goto-view],.open-device');
    if (nav) {
      const view = nav.dataset.view || nav.dataset.gotoView || nav.closest('.summary').id.slice('summary-'.length);
      window.parent.postMessage(view, '*');
    }
  }, true);
  document.addEventListener('keydown', e => e.stopImmediatePropagation(), true);
}
init();
if (!host && !preview && new URLSearchParams(location.search).has('tour')) startTour();
