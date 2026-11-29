// Speed modes as three big tiles (Fast / Balanced / Best), a "What runs" panel where every feature is a tile you can switch on or off,
// and a "Put your API key" window with free providers (Groq, Google Gemini, NVIDIA, xAI Grok, OpenRouter).
// Endpoints: GET /modes, GET/POST /llm/settings, POST /llm/models, POST /llm/test. Feature choices are kept in this browser.
(function () {
  const $ = id => document.getElementById(id);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MODE_INFO = {
    fast: ['⚡', 'Hızlı', 'Yaklaşık 2-3 dk. Her bilgisayar. Özelliklerin çoğu açık.'],
    balanced: ['⚖', 'Dengeli', 'Biraz daha yavaş. Yapay zekâ yazım hatalarını düzeltir ve tüm konuşmayı okur.'],
    deep: ['🔬', 'En iyi', 'En yavaş. Tam video taraması ve en adil karşılaştırma.'],
  };
  const LOAD = { light: ['Hafif', 'l'], medium: ['Orta', 'm'], heavy: ['Ağır', 'h'] };
  let cat = null, own = {};
  try { own = JSON.parse(localStorage.getItem('nc-features') || '{}') || {}; } catch (e) { own = {}; }
  const saveOwn = () => { try { localStorage.setItem('nc-features', JSON.stringify(own)); } catch (e) { } };
  const mode = () => (($('mode') || {}).value) || 'fast';
  const isOn = f => (f.key in own) ? own[f.key] : f.modes.includes(mode());
  let panelOpen = false;          // closed by default: the home screen stays calm
  const whatLabel = () => { const n = Object.keys(own).length, on = cat ? cat.features.filter(isOn).length : 0;
    return '☰ ' + esc((MODE_INFO[mode()] || [, mode()])[1]) + ' modunda neler çalışır <small>' + on + ' açık</small>' + (n ? ' <i>' + n + ' değişti</i>' : '') + ' <b>' + (panelOpen ? '▴' : '▾') + '</b>'; };

  function ensureBalancedOption() {
    const sel = $('mode'); if (!sel || [...sel.options].some(o => o.value === 'balanced')) return;
    const o = document.createElement('option'); o.value = 'balanced'; o.textContent = '⚖ Dengeli'; sel.insertBefore(o, sel.options[1] || null);
    sel.options[0].textContent = '⚡ Hızlı'; if (sel.options[2]) sel.options[2].textContent = '🔬 En iyi';
  }

  function draw() {
    const box = $('mode-tiles'); if (!box || !cat) return;
    const m = mode(), extra = Object.keys(own).length;
    box.innerHTML = '<div class="mt-row">' + cat.modes.map(x => { const [ic, name, line] = MODE_INFO[x.key] || ['', x.label, '']; return '<button type="button" class="mt' + (x.key === m ? ' on' : '') + '" data-mode="' + x.key + '"><span class="mt-ic">' + ic + '</span><b>' + esc(name) + '</b><small>' + esc(line) + '</small></button>'; }).join('') +
      '</div><div class="mt-foot"><button type="button" class="mt-link what' + (panelOpen ? ' open' : '') + '" id="mt-what" aria-expanded="' + panelOpen + '">' + whatLabel() + '</button></div>' +
      '<div class="mt-panel" id="mt-panel"' + (panelOpen ? '' : ' hidden') + '></div>';
    if (panelOpen) drawPanel();
  }

  function drawPanel() {
    const p = $('mt-panel'); if (!p || !cat) return;
    p.innerHTML = '<div class="mt-panel-head"><b>' + esc((MODE_INFO[mode()] || [, mode()])[1]) + ' modunda neler çalışır</b><small>Açıp kapatmak için bir kutuya dokun. Seçimin bir dahaki sefere de kalır.</small>' +
      (Object.keys(own).length ? '<button type="button" class="mt-link" id="mt-reset">Modun seçimine dön</button>' : '') + '</div><div class="mt-feats">' +
      cat.features.map(f => { const on = isOn(f), [ln, lc] = LOAD[f.load] || ['', '']; return '<button type="button" class="mf' + (on ? ' on' : '') + (f.key in own ? ' own' : '') + '" data-feat="' + f.key + '" aria-pressed="' + on + '"><span class="mf-top"><b>' + esc(f.name) + '</b><span class="ld ' + lc + '">' + ln + '</span></span><small>' + esc(f.line) + '</small><span class="mf-sw">' + (on ? 'AÇIK' : 'KAPALI') + '</span></button>'; }).join('') + '</div>';
  }

  // ---------- Settings (left sidebar): AI key and Shortcut live here, not on the home screen
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
  function settingsDialog(tab) {
    let d = $('key-dialog');
    if (!d) { d = document.createElement('dialog'); d.id = 'key-dialog'; d.className = 'key-dialog'; document.body.append(d); }
    d.innerHTML = '<div class="kd-head"><b>⚙ Ayarlar</b><button type="button" class="mt-link" data-kd="close">✕</button></div>' +
      '<div class="st-tabs"><button type="button" data-st="key"' + (tab !== 'shortcut' ? ' class="on"' : '') + '>🔑 AI anahtarı (ücretsiz)</button><button type="button" data-st="shortcut"' + (tab === 'shortcut' ? ' class="on"' : '') + '>📌 Kısayol</button><button type="button" data-st="auto"' + (tab === 'auto' ? ' class="on"' : '') + '>⚙ Otomasyon</button></div><div id="st-body"></div>';
    if (!d.open) d.showModal();
    if (tab === 'shortcut') shortcutPane(); else if (tab === 'auto') autoPane(); else keyDialog();
  }
  // ---------- Automation: watch folder, webhook, words to avoid
  async function autoPane() {
    const b = $('st-body'); b.innerHTML = 'Yükleniyor…'; let s = {};
    try { s = await request('/automation'); } catch (e) { b.textContent = e.message; return; }
    b.innerHTML = '<div class="au-card"><label class="au-sw"><input type="checkbox" id="au-on"' + (s.watch_on ? ' checked' : '') + '><b>📂 Bir klasörü izle</b></label>' +
      '<small>Bitmiş bir kaydı bu klasöre bırak, klipler kendiliğinden oluşsun, gece boyunca bile. Durum: <b id="au-status">' + esc(s.status || 'kapalı') + '</b>' + (s.last ? ' · son: ' + esc(s.last) : '') + '</small>' +
      '<input id="au-folder" placeholder="Tam klasör yolu, örn. D:\Recordings" value="' + esc(s.watch_folder || '') + '">' +
      '<div class="kd-row"><label>Video başına klip <input id="au-count" type="number" min="1" max="12" value="' + (s.watch_count || 4) + '" style="width:70px"></label>' +
      '<label>Mod <select id="au-mode"><option value="fast"' + (s.watch_mode === 'fast' ? ' selected' : '') + '>Hızlı</option><option value="balanced"' + (s.watch_mode === 'balanced' ? ' selected' : '') + '>Dengeli</option><option value="deep"' + (s.watch_mode === 'deep' ? ' selected' : '') + '>En iyi</option></select></label></div></div>' +
      '<div class="au-card"><b>🔔 Klip hazır olunca haber ver</b><small>Bir web adresi (Discord webhook, Zapier, kendi betiğin). Yalnızca başlık, kanca, puan ve hashtag\'ler gönderilir; video asla gönderilmez.</small>' +
      '<input id="au-hook" placeholder="https://… (yoksa boş bırak)" value="' + esc(s.webhook_url || '') + '"></div>' +
      '<div class="au-card"><b>🚫 Kaçınılacak kelimeler</b><small>Başlığı, kancası, açıklaması veya altyazıları bunlardan birini içeren klip kırmızı "Paylaşmadan önce kontrol et" etiketi alır.</small>' +
      '<textarea id="au-banned" rows="3" placeholder="her satıra bir kelime veya virgülle ayır">' + esc((s.banned || []).join(', ')) + '</textarea></div>' +
      '<div class="kd-row"><button type="button" class="primary" data-au="save">Kaydet</button><span class="muted" id="au-note"></span></div>';
  }
  async function autoSave() {
    const note = t => { const n = $('au-note'); if (n) n.textContent = t; };
    note('Kaydediliyor…');
    try {
      const s = await request('/automation', { watch_folder: $('au-folder').value.trim(), watch_on: $('au-on').checked, watch_count: Number($('au-count').value) || 4, watch_mode: $('au-mode').value, webhook_url: $('au-hook').value.trim(), banned: $('au-banned').value });
      note('✓ Kaydedildi' + (s.watch_on ? ' · izleniyor ' + s.watch_folder : ''));
    } catch (e) { note('✗ ' + e.message); }
  }

  function shortcutPane() {
    $('st-body').innerHTML = '<p class="muted">NeonClipping\'e tek tıkla geri dön. Kısayol çalışıyorsa açar, çalışmıyorsa başlatır.</p>' +
      '<div class="kd-grid"><button type="button" class="kd-p" data-sc="desk"><b>🖥 Masaüstü + Başlat Menüsü</b><small>Masaüstünde ve Başlat Menüsünde bir simge (Windows) veya Masaüstünde (Mac / Linux).</small></button>' +
      '<button type="button" class="kd-p" data-sc="app"><b>⬇ Uygulama olarak yükle</b><small>Chrome veya Edge\'den kendi penceresi ve görev çubuğu simgesi, tarayıcı sekmeleri yok.</small></button></div><p class="muted" id="sc-note"></p>';
  }
  async function shortcutAction(kind) {
    const note = t => { const n = $('sc-note'); if (n) n.innerHTML = t; };
    if (kind === 'desk') { note('Oluşturuluyor…'); try { const r = await request('/shortcut', {}); note(r.made && r.made.length ? '✓ ' + esc(r.note) : '✗ ' + esc(r.note)); } catch (e) { note('✗ ' + esc(e.message)); } return; }
    if (installPrompt) { installPrompt.prompt(); const c = await installPrompt.userChoice.catch(() => ({})); note(c.outcome === 'accepted' ? '✓ Yüklendi. NeonClipping\'i Başlat Menüsünde / uygulamalarda bul.' : 'Yüklenmedi.'); installPrompt = null; return; }
    note('Chrome\'da: menü <b>⋮</b> → <b>Yayınla, kaydet ve paylaş</b> → <b>Sayfayı uygulama olarak yükle</b>. Edge\'de: menü <b>…</b> → <b>Uygulamalar</b> → <b>Bu siteyi uygulama olarak yükle</b>.');
  }
  function addSidebarItem() {
    const side = document.querySelector('aside.sidebar'); if (!side || $('side-settings')) return;
    const navs = side.querySelectorAll('.nav'); const last = navs[navs.length - 1]; if (!last) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nav'; b.id = 'side-settings'; b.innerHTML = '⚙ &nbsp; Ayarlar';
    b.onclick = () => settingsDialog('key');
    const campaigns = $('side-campaigns');
    if (campaigns) campaigns.before(b); else last.after(b);
  }

  // ---------- API key pane
  function keyDialog() {
    const d = $('key-dialog');
    $('st-body').innerHTML = '<p class="muted">Ücretsiz bir anahtar, çevrimiçi yapay zekânın düşünmesini sağlar (anları, kancaları, başlıkları, yazımı seçer), böylece yavaş bir bilgisayar yine de hızlı hissettirir. Yalnızca klibin <b>metni</b> gönderilir; videon ve sesin bu bilgisayarda kalır. İstediğin zaman kapatabilirsin.</p>' +
      '<div class="kd-grid" id="kd-grid">Yükleniyor…</div><div class="kd-steps" id="kd-steps" hidden></div>';
    request('/llm/settings').then(s => {
      const order = ['groq', 'gemini', 'nvidia', 'xai', 'openrouter', 'openai', 'lmstudio'], pr = s.presets || {};
      $('kd-grid').innerHTML = order.filter(k => pr[k]).map(k => '<button type="button" class="kd-p" data-prov="' + k + '"><b>' + esc(pr[k].label) + '</b><small>' + esc(pr[k].free || '') + '</small></button>').join('');
      d.dataset.presets = JSON.stringify(pr);
      if (s.ready) $('kd-grid').insertAdjacentHTML('beforebegin', '<p class="kd-ok">✓ Şu an çalışıyor: ' + esc(s.model) + '</p>');
    }).catch(e => { $('kd-grid').textContent = e.message; });
  }
  function keySteps(k) {
    const d = $('key-dialog'), p = JSON.parse(d.dataset.presets || '{}')[k]; if (!p) return;
    d.dataset.prov = k;
    const st = $('kd-steps'); st.hidden = false;
    st.innerHTML = '<div class="kd-step"><span>1</span><div><b>Ücretsiz anahtar al</b><a class="kd-go" href="' + esc(p.key_url) + '" target="_blank" rel="noopener">' + esc(p.label) + ' aç ↗</a><small>Giriş yap, "Create API key" düğmesine bas, kopyala.</small></div></div>' +
      '<div class="kd-step"><span>2</span><div><b>Buraya yapıştır</b><input id="kd-key" type="password" autocomplete="off" placeholder="anahtarı yapıştır"></div></div>' +
      '<div class="kd-step"><span>3</span><div><b>Model</b><div class="kd-row"><input id="kd-model" value="' + esc(p.model) + '" placeholder="&quot;Modelleri bul&quot;a bas"><button type="button" class="mt-link" data-kd="models">Modelleri bul</button></div><div id="kd-list" class="kd-list"></div></div></div>' +
      '<div class="kd-row"><button type="button" class="primary" data-kd="save">Kaydet ve test et</button><span class="muted" id="kd-note"></span></div>';
  }
  async function keyAction(a) {
    const d = $('key-dialog'), p = JSON.parse(d.dataset.presets || '{}')[d.dataset.prov] || {}, note = t => { const n = $('kd-note'); if (n) n.textContent = t; };
    if (a === 'close') { d.close(); return; }
    if (a === 'models') {
      const l = $('kd-list'); l.textContent = 'Sağlayıcıya soruluyor…';
      try { const r = await request('/llm/models', { base_url: p.base_url, api_key: $('kd-key').value }); l.innerHTML = (r.models || []).slice(0, 40).map(m => '<button type="button" class="kd-m" data-model="' + esc(m) + '">' + esc(m) + '</button>').join('') || 'Listelenen model yok.'; }
      catch (e) { l.textContent = e.message; }
      return;
    }
    if (a === 'save') {
      note('Kaydediliyor ve test ediliyor…');
      try {
        await request('/llm/settings', { enabled: true, base_url: p.base_url, model: $('kd-model').value.trim(), api_key: $('kd-key').value.trim() });
        const r = await request('/llm/test', {});
        note(r.ok ? '✓ Çalışıyor (' + r.ms + ' ms). Klipler artık şunu kullanacak: ' + r.model + '.' : '✗ ' + (r.error || 'İşe yaramadı. Anahtarı ve modeli kontrol et.'));
        if (r.ok) { $('kd-key').value = ''; const sum = $('mt-key'); if (sum) sum.classList.add('ok'); }
      } catch (e) { note('✗ ' + e.message); }
    }
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-qs="close"]')) { try { localStorage.setItem('nc-quick', '1'); } catch (x) { } const q = $('quick-start'); if (q) q.remove(); return; }
    const b = e.target.closest('[data-mode]'); if (b && $('mode')) { $('mode').value = b.dataset.mode; $('mode').dispatchEvent(new Event('change', { bubbles: true })); draw(); return; }
    if (e.target.closest('#mt-what')) { panelOpen = !panelOpen; draw(); return; }
    if (e.target.closest('#mt-reset')) { own = {}; saveOwn(); draw(); return; }
    if (e.target.closest('[data-au="save"]')) { autoSave(); return; }
    if (e.target.closest('[data-sc]')) { shortcutAction(e.target.closest('[data-sc]').dataset.sc); return; }
    const f = e.target.closest('[data-feat]'); if (f && cat) { const feat = cat.features.find(x => x.key === f.dataset.feat); const def = feat.modes.includes(mode()); const next = !isOn(feat); if (next === def) delete own[feat.key]; else own[feat.key] = next; saveOwn(); draw(); return; }
    const stt = e.target.closest('[data-st]'); if (stt) { document.querySelectorAll('.st-tabs button').forEach(x => x.classList.toggle('on', x === stt)); if (stt.dataset.st === 'shortcut') shortcutPane(); else if (stt.dataset.st === 'auto') autoPane(); else keyDialog(); return; }
    const pv = e.target.closest('[data-prov]'); if (pv) { document.querySelectorAll('.kd-p').forEach(x => x.classList.toggle('on', x === pv)); keySteps(pv.dataset.prov); return; }
    const mm = e.target.closest('[data-model]'); if (mm) { $('kd-model').value = mm.dataset.model; return; }
    const ka = e.target.closest('[data-kd]'); if (ka) keyAction(ka.dataset.kd);
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'mode') { draw(); const p = $('mt-panel'); if (p && !p.hidden) drawPanel(); } });

  // every Make clips request carries the feature tiles you changed
  const wrap = () => {
    if (!window.request || window.request._modes) return;
    const orig = window.request;
    window.request = function (path, body) { if (path === '/make' && body && Object.keys(own).length) body = { ...body, features: { ...own } }; return orig(path, body); };
    window.request._modes = true;
  };

  async function init() {
    ensureBalancedOption(); wrap(); addSidebarItem(); setTimeout(addSidebarItem, 800);
    const ls = $('link-status');      // the default help line under the link box only shows once something happens
    if (ls) { const upd = () => ls.classList.toggle('quiet', /^Frames arrive first/.test(ls.textContent.trim())); upd(); new MutationObserver(upd).observe(ls, { childList: true, characterData: true, subtree: true }); }
    let seen = false; try { seen = localStorage.getItem('nc-quick') === '1'; } catch (e) { }      // first-run quick start: three steps, gone for good after one click
    const row = $('make') && $('make').closest('.url-row');
    if (!seen && row && !$('quick-start')) {
      const q = document.createElement('div'); q.id = 'quick-start'; q.className = 'qs';
      q.innerHTML = '<div class="qs-steps"><span><b>1</b> Bir video bağlantısı yapıştır</span><i>→</i><span><b>2</b> <em>Hızlı</em> seç</span><i>→</i><span><b>3</b> <em>Klip oluştur</em>\'a bas</span></div>' +
        '<small>Hepsi bu. Geri kalan her şey (altyazı stili, düzen, Ayarlar) isteğe bağlıdır ve Klip oluştur\'a bastığında uygulanır.</small><button type="button" data-qs="close">Anladım</button>';
      row.before(q);
    }
    const make = document.querySelector('.make-row') || ($('make') && $('make').closest('.url-row'));
    if (!make || $('mode-tiles')) return;
    const box = document.createElement('div'); box.id = 'mode-tiles'; box.className = 'mode-tiles'; make.after(box);
    try { cat = await request('/modes'); } catch (e) { box.remove(); return; }
    draw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
