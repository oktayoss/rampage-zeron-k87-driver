'use strict';

// Fotoğraflar kurulumla birlikte gelir. SVG yalnızca görünür alanı belirler.
function keyboardPicture() {
  return `<svg viewBox="65 314 870 372" aria-hidden="true">
    <image href="rm-k87-zeron.png" width="1000" height="1000"/>
  </svg>`;
}

function createSummaries() {
  const [id, model, action, art] = ['keyboard', 'Rampage K87 Zeron', 'Tuşları düzenle', keyboardPicture];
  const device = $('.device');
  const summary = document.createElement('div');
  summary.className = 'summary';
  summary.id = 'summary-' + id;
  summary.innerHTML = `
    <div class="product">${art()}</div>
    <div class="identity"><h2>${model}</h2><span class="link-state">${t('Bağlanıyor…')}</span></div>
    <div class="level"><span>${ic('battery')}<span></span></span><b>—</b><div><i></i></div></div>
    <div class="device-actions">
      <button class="btn more" aria-expanded="false">${t('Ayrıntılar')}<span aria-hidden="true">⌄</span></button>
      <button class="btn open-device">${t(action)} <span aria-hidden="true">→</span></button>
    </div>`;
  summary.querySelector('.open-device').onclick = () => go(id);
  summary.querySelector('.more').onclick = e => {
    e.currentTarget.setAttribute('aria-expanded', String(device.classList.toggle('expanded')));
  };
  device.prepend(summary);
  updateSummary(id, t('Bağlanıyor…'), -1, false, '');
}

function updateSummary(id, mode, value, connected, label) {
  const card = $('#summary-' + id);
  const known = Number.isFinite(value) && value >= 0 && value <= 100;
  const status = card.querySelector('.link-state');
  status.textContent = mode;
  status.classList.toggle('online', !!connected);
  card.querySelector('.level span span').textContent = known && label ? label : t('Pil');
  card.querySelector('.level b').textContent = known ? pct(value) : '—';
  const fill = card.querySelector('.level i');
  fill.style.width = (known ? value : 0) + '%';
  fill.style.backgroundColor = known && value <= 20 ? 'var(--bad)' : '';
}
