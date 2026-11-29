// Left sidebar helpers: Storage (free space, clean-up, data folder) and Supporters as a small toggle.
(function () {
  const $ = id => document.getElementById(id);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const gb = b => b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB' : Math.max(0, Math.round(b / 1048576)) + ' MB';
  async function api(path, body) {
    const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || 'İstek başarısız oldu');
    return j;
  }

  function init() {
    const side = document.querySelector('aside.sidebar');
    if (!side || $('side-storage')) return;
    const anchor = $('report-side') || side.querySelector('.side-note');

    // ---- Storage card
    const card = document.createElement('button');
    card.type = 'button';
    card.id = 'side-storage';
    card.className = 'side-card';
    card.innerHTML = '<span class="sc-title">▤ Depolama</span><span class="sc-line" id="side-storage-line">kontrol ediliyor…</span><span class="sc-bar"><i id="side-storage-bar"></i></span>';
    if (anchor) anchor.before(card); else side.append(card);

    const dlg = document.createElement('dialog');
    dlg.id = 'storage-dialog';
    dlg.innerHTML = '<div class="sd-head"><b>Depolama</b><button type="button" id="sd-close" class="mini-btn">Kapat</button></div>' +
      '<div id="sd-body" class="sd-body">Yükleniyor…</div>';
    document.body.append(dlg);
    $('sd-close').onclick = () => dlg.close();
    card.onclick = () => { dlg.showModal(); render(); };

    const ACTIONS = [
      ['temp', 'Geçici dosyaları temizle', 'Tamamlanmamış indirmeler, geçici ses dosyaları ve önizlemeler. Güvenli: gerektiğinde yeniden oluşturulur.', false],
      ['recordings', 'Canlı kayıtları sil', 'Canlı klip alırken oluşan büyük kayıtlar. Bunlardan kesilmiş klipler korunur.', false],
      ['orphans', 'Kullanılmayan kaynak videoları sil', 'Hiçbir tamamlanmış klipin kullanmadığı indirilmiş veya yüklenmiş videolar.', false],
      ['sources', 'Tamamlanmış kliplerin kaynak videolarını sil', 'Kliplerin kalır ama artık kaydedilmiş kaynaktan yeniden düzenleyemezsin.', true],
    ];

    async function line() {
      try {
        const s = await api('/storage');
        $('side-storage-line').textContent = gb(s.total) + ' kullanılıyor · ' + gb(s.free) + ' boş';
        const pct = Math.min(100, Math.round(100 * (s.disk_total - s.free) / s.disk_total));
        $('side-storage-bar').style.width = pct + '%';
        card.classList.toggle('low', s.free < 5 * 1073741824);
        return s;
      } catch (e) { $('side-storage-line').textContent = 'kullanılamıyor'; return null; }
    }

    async function render() {
      const s = await line();
      if (!s) { $('sd-body').textContent = 'Depolama bilgisi kullanılamıyor.'; return; }
      const rows = ACTIONS.map(([key, title, why, warn]) => {
        const a = s.actions[key] || { count: 0, bytes: 0 };
        return '<div class="sd-row"><div><b>' + esc(title) + '</b><small>' + esc(why) + '</small></div>' +
          '<button type="button" class="' + (warn ? 'mini-btn warn' : 'mini-btn') + '" data-clean="' + key + '"' + (a.count ? '' : ' disabled') + (s.busy ? ' title="Bir iş çalışıyor"' : '') + '>' +
          (a.count ? 'Boşalt ' + gb(a.bytes) + ' (' + a.count + ')' : 'Temizlenecek bir şey yok') + '</button></div>';
      }).join('');
      $('sd-body').innerHTML =
        '<div class="sd-summary"><div><b>' + gb(s.total) + '</b><small>NeonClipping tarafından kullanılıyor</small></div><div><b>' + gb(s.free) + '</b><small>bu sürücüde boş</small></div>' +
        '<div><b>' + s.clips.count + ' klip</b><small>' + gb(s.clips.bytes) + '</small></div><div><b>' + gb(s.models) + '</b><small>Yapay zekâ modelleri</small></div></div>' +
        (s.busy ? '<p class="sd-warn">Bir iş çalışıyor. Temizlik, iş bitene kadar duraklatıldı.</p>' : '') +
        rows +
        '<div class="sd-row"><div><b>Eski klipleri sil</b><small>Seçtiğin günden eski tamamlanmış klipleri (video, altyazı, kapak) siler. Bu işlem geri alınamaz. Önce saklamak istediklerini indir.</small></div>' +
        '<div class="sd-inline"><input type="number" id="sd-days" min="1" max="3650" value="30" aria-label="Gün"><span>gün</span><button type="button" class="mini-btn warn" id="sd-old">Kontrol et</button></div></div>' +
        '<div class="sd-row"><div><b>Klasörü aç</b><small>Kliplerini ve indirmelerini dosya gezgininde göster.</small></div><button type="button" class="mini-btn" id="sd-open">Klasörü aç</button></div>' +
        '<div class="sd-folder"><b>NeonClipping dosyalarını nereye kaydediyor</b><small id="sd-current">' + esc(s.folder) + (s.configured ? '' : ' (varsayılan)') + '</small>' +
        '<div class="sd-inline"><input type="text" id="sd-path" placeholder="D:\\NeonClippingData" value="' + esc(s.configured || '') + '" aria-label="Veri klasörü"><button type="button" class="mini-btn" id="sd-folder-save">Kaydet ve yeniden başlat</button></div>' +
        '<small>Daha fazla boş alanı olan bir sürücü seç. NeonClipping onu kullanmak için yeniden başlar. Zaten kaydedilmiş dosyalar eski klasörde kalır; bu yüzden önce yukarıdan onları sil ya da o klasörü kendin kopyala. Varsayılana dönmek için boş bırak.</small></div>' +
        '<p id="sd-msg" class="sd-msg" role="status"></p>';
    }

    dlg.addEventListener('click', async e => {
      const msg = t => { const m = $('sd-msg'); if (m) m.textContent = t; };
      const clean = e.target.closest('[data-clean]');
      if (clean) {
        const key = clean.dataset.clean;
        try {
          const p = await api('/storage/plan?action=' + key);
          if (!p.count) { msg('Temizlenecek bir şey yok.'); return; }
          const extra = key === 'sources' ? '\n\nBundan sonra bu klipleri yeniden düzenleyemeyeceksin.' : '';
          if (!confirm('Sil ' + p.count + ' öğe ve ' + gb(p.bytes) + ' boşalt?' + extra)) return;
          const r = await api('/storage/clean', { action: key, confirm: true });
          msg('Boşaltıldı: ' + gb(r.freed) + ' (' + r.deleted + ' silindi' + (r.failed ? ', ' + r.failed + ' silinemedi' : '') + ').');
          render();
        } catch (err) { msg(err.message); }
        return;
      }
      if (e.target.id === 'sd-old') {
        try {
          const days = Math.max(1, parseInt($('sd-days').value, 10) || 30);
          const p = await api('/storage/plan?action=old_clips&days=' + days);
          if (!p.count) { msg(days + ' günden eski klip yok.'); return; }
          if (!confirm('Kalıcı olarak ' + days + ' günden eski kliplerin dosyaları silinsin mi? Bu ' + p.count + ' dosya ve ' + gb(p.bytes) + ' demek. Bu işlem geri alınamaz.')) return;
          const r = await api('/storage/clean', { action: 'old_clips', days, confirm: true });
          msg('Boşaltıldı: ' + gb(r.freed) + ' (' + r.deleted + ' dosya).');
          render();
        } catch (err) { msg(err.message); }
        return;
      }
      if (e.target.id === 'sd-open') { try { await api('/storage/open', {}); } catch (err) { msg(err.message); } return; }
      if (e.target.id === 'sd-folder-save') {
        try {
          const path = $('sd-path').value.trim();
          if (!confirm(path ? 'Yeni dosyalar ' + path + ' klasörüne kaydedilsin ve NeonClipping şimdi yeniden başlatılsın mı?' : 'Varsayılan klasöre dönülsün ve NeonClipping şimdi yeniden başlatılsın mı?')) return;
          await api('/storage/folder', { path, restart: true });
          msg('Yeniden başlatılıyor… bu sayfa kendi kendine yenilenir.');
          for (let i = 0; i < 90; i++) {
            await new Promise(r => setTimeout(r, 2000));
            try { const h = await fetch('/healthz'); if (h.ok && i > 2) { location.reload(); return; } } catch (err) { /* still restarting */ }
          }
        } catch (err) { msg(err.message); }
      }
    });
    line();
    window.__storageLine = line;
    setInterval(() => { if (!document.hidden && !dlg.open) line(); }, 60000);

    // ---- Version card: current version and a one-click update check
    const ver = document.createElement('button');
    ver.type = 'button';
    ver.id = 'side-version';
    ver.className = 'side-card';
    ver.innerHTML = '<span class="sc-title">⟳ Güncellemeler</span><span class="sc-line" id="side-version-line">kontrol ediliyor…</span>';
    (card.after ? card : side).after(ver);
    async function versionLine(force) {
      try {
        const u = await api('/update/status');
        const line = $('side-version-line');
        if (u.checkout) line.textContent = 'Geliştirici sürümü (git ile güncelle)';
        else if (u.available) { line.textContent = 'Yeni sürüm hazır'; ver.classList.add('low'); }
        else line.textContent = 'Güncel' + (u.current ? ' · ' + u.current : '');
      } catch (e) { $('side-version-line').textContent = 'Kontrol edilemedi'; }
    }
    ver.onclick = () => { const bar = $('update-bar'); if (bar && !bar.hidden) bar.scrollIntoView({ block: 'center', behavior: 'smooth' }); else versionLine(); };
    versionLine();

    // ---- Supporters as a small toggle
    const sup = $('supporters');
    if (sup) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'side-toggle';
      sup.before(toggle);
      sup.classList.add('collapsed');
      const label = () => {
        const n = sup.querySelectorAll('.supporter').length;
        toggle.innerHTML = '<span>♥ Destekçiler' + (n ? ' (' + n + ')' : '') + '</span><span class="chev">' + (sup.classList.contains('collapsed') ? '▸' : '▾') + '</span>';
        toggle.hidden = sup.hidden;
      };
      toggle.onclick = () => { sup.classList.toggle('collapsed'); label(); };
      new MutationObserver(label).observe(sup, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
      label();
    }
  }
  if (document.readyState === 'complete') setTimeout(init, 400);
  else window.addEventListener('load', () => setTimeout(init, 400));
})();
