// NeonClipping extras: style panel, caption animation, SRT/ASS import, facecam finder, AI parts.
// Loaded after app.js. It only adds to the page and wraps request()/exportSettings()/openSavedClip(); app.js stays as it is.
(function () {
  const $ = id => document.getElementById(id);
  const STYLE_KEYS = ['template', 'tpl_name', 'tpl_handle', 'bg_mode', 'bg_color', 'bg_color2', 'bg_image', 'bg_dim', 'bg_blur', 'padding', 'radius',
    'watermark_image', 'watermark_pos', 'watermark_size', 'watermark_opacity', 'credit', 'outro_text', 'outro_seconds',
    'music', 'music_volume', 'music_peak', 'music_riser', 'caption_anim',
    'caption_font','caption_size','caption_color','caption_active','caption_outline','caption_max_words','hook_duration','hook_background','hook_enabled','fade_inout','hook_style','cam_contrast','cam_brightness','cam_saturation','cam_clarity'];
  const BRAND_KEYS=['caption_font','caption_size','caption_color','caption_active','caption_outline','caption_max_words'];
  const assets = { bg_image: '', watermark_image: '', music: '' };

  // ---- reading / writing the style fields
  function raw() {
    const v = {
      template: $('st-template').value, tpl_name: $('st-tpl-name').value.trim(), tpl_handle: $('st-tpl-handle').value.trim(),
      bg_mode: $('st-bg-mode').value === 'none' ? '' : $('st-bg-mode').value, bg_color: $('st-bg-color').value, bg_color2: $('st-bg-color2').value,
      bg_image: assets.bg_image, bg_dim: Number($('st-bg-dim').value) / 100, padding: Number($('st-padding').value), radius: Number($('st-radius').value),
      watermark_image: assets.watermark_image, watermark_pos: $('st-wm-pos').value, watermark_size: Number($('st-wm-size').value),
      watermark_opacity: Number($('st-wm-opacity').value) / 100, credit: $('st-credit').value.trim(), outro_text: $('st-outro').value.trim(),
      outro_seconds: Number($('st-outro-sec').value), music: assets.music, music_volume: Number($('st-music-vol').value) / 100,
      music_peak: Number($('st-music-peak').value) / 100, music_riser: Number($('st-music-riser').value),
      caption_anim: $('caption-anim') ? $('caption-anim').value : 'highlight'
    };
    return v;
  }
  // only what is switched on (Make / export), so plain exports stay exactly as before
  function styleFields() {
    const v = raw(), o = {};
    if (v.template !== 'none') { o.template = v.template; o.tpl_name = v.tpl_name; o.tpl_handle = v.tpl_handle; }
    if (v.bg_mode) { o.bg_mode = v.bg_mode; o.bg_color = v.bg_color; o.bg_color2 = v.bg_color2; o.bg_dim = v.bg_dim; if (v.bg_mode === 'image' && v.bg_image) o.bg_image = v.bg_image; }
    if (v.padding > 0) { o.padding = v.padding; o.radius = v.radius; } else if (v.radius > 0 && v.bg_mode) { o.radius = v.radius; }
    if (v.watermark_image) { o.watermark_image = v.watermark_image; o.watermark_pos = v.watermark_pos; o.watermark_size = v.watermark_size; o.watermark_opacity = v.watermark_opacity; }
    if (v.credit) o.credit = v.credit;
    if (v.outro_text) { o.outro_text = v.outro_text; o.outro_seconds = v.outro_seconds; }
    if (v.music) { o.music = v.music; o.music_volume = v.music_volume; o.music_peak = v.music_peak; o.music_riser = v.music_riser; }
    if (v.caption_anim && v.caption_anim !== 'highlight') o.caption_anim = v.caption_anim;
    for(const key of BRAND_KEYS){const value=$('brand-'+key)?.value;if(value)o[key]=['caption_size','caption_max_words'].includes(key)?Number(value):value;}
    o.hook_duration=Number($('hook-duration')?.value||8);o.hook_background=$('hook-background')?.checked!==false;o.hook_enabled=$('hook-enabled')?.checked!==false;o.fade_inout=!!$('fade-inout')?.checked;o.hook_style=$('hook-style')?.value||'impact';['contrast','brightness','saturation','clarity'].forEach(k=>{const el=$('cam-'+k);if(el)o['cam_'+k]=Number(el.value);});
    return o;
  }
  // every key, '' when off: used when editing saved clips so a switched-off option really turns off
  function styleState() {
    const on = styleFields(), s = {};
    for (const k of STYLE_KEYS) s[k] = on[k] === undefined ? (k === 'template' ? 'none' : k === 'caption_anim' ? 'highlight' : '') : on[k];
    return s;
  }
  function setRange(id, outId, value, scale) { if ($(id)) $(id).value = value; if ($(outId)) $(outId).textContent = Math.round(Number($(id).value) * (scale || 1)); }
  function loadStyleFields(s) {
    s = s || {};
    $('st-template').value = s.template || 'none'; $('st-tpl-name').value = s.tpl_name || ''; $('st-tpl-handle').value = s.tpl_handle || '';
    $('st-bg-mode').value = s.bg_mode || 'none'; if (s.bg_color) $('st-bg-color').value = s.bg_color; if (s.bg_color2) $('st-bg-color2').value = s.bg_color2;
    setRange('st-padding', 'st-padding-o', s.padding || 0); setRange('st-radius', 'st-radius-o', s.radius || 0);
    setRange('st-bg-dim', 'st-dim-o', Math.round((s.bg_dim === undefined ? .25 : s.bg_dim) * 100));
    assets.bg_image = s.bg_image || ''; assets.watermark_image = s.watermark_image || ''; assets.music = s.music || '';
    $('st-bg-name').textContent = assets.bg_image ? 'görsel ayarlandı' : ''; $('st-wm-name').textContent = assets.watermark_image ? 'logo ayarlandı' : 'logo yok';
    $('st-music-name').textContent = assets.music ? 'müzik ayarlandı' : 'müzik yok';
    $('st-wm-pos').value = s.watermark_pos || 'tr'; setRange('st-wm-size', 'st-wm-size-o', s.watermark_size || 16);
    setRange('st-wm-opacity', 'st-wm-op-o', Math.round((s.watermark_opacity === undefined ? .85 : s.watermark_opacity) * 100));
    $('st-credit').value = s.credit || ''; $('st-outro').value = s.outro_text || ''; $('st-outro-sec').value = s.outro_seconds || 3;
    setRange('st-music-vol', 'st-mv-o', Math.round((s.music_volume === undefined ? .15 : s.music_volume) * 100));
    setRange('st-music-peak', 'st-mp-o', Math.round((s.music_peak === undefined ? .85 : s.music_peak) * 100));
    $('st-music-riser').value = s.music_riser || 4;
    if ($('caption-anim')) $('caption-anim').value = s.caption_anim || 'highlight';
    for(const key of BRAND_KEYS){if($('brand-'+key))$('brand-'+key).value=s[key]||'';}
    if($('hook-duration'))$('hook-duration').value=s.hook_duration||8;
    if($('hook-background'))$('hook-background').checked=s.hook_background!==false;
    if($('hook-enabled'))$('hook-enabled').checked=s.hook_enabled!==false;
    if($('fade-inout'))$('fade-inout').checked=!!s.fade_inout;
    if($('hook-style'))$('hook-style').value=s.hook_style||'impact';
    ['contrast','brightness','saturation','clarity'].forEach(k=>{const el=$('cam-'+k);if(el&&s['cam_'+k]!==undefined&&s['cam_'+k]!==null){el.value=s['cam_'+k];el.dispatchEvent(new Event('input'));}});
  }

  // ---- uploads (logo, wallpaper, music)
  async function uploadAsset(file, kind, nameEl, key) {
    nameEl.textContent = 'yükleniyor…';
    const fd = new FormData(); fd.append('file', file);
    try {
      const r = await fetch('/upload-asset?kind=' + kind, { method: 'POST', body: fd });
      const j = await r.json();
      if (!r.ok) throw Error(j.detail || 'Yükleme başarısız oldu');
      assets[key] = j.id; nameEl.textContent = j.name || 'yüklendi';
    } catch (e) { assets[key] = ''; nameEl.textContent = '⚠ ' + e.message; }
  }
  const hook = (id, fn) => { const el = $(id); if (el) el.addEventListener('change', fn); };
  hook('st-bg-file', e => { const f = e.target.files[0]; if (f) { uploadAsset(f, 'image', $('st-bg-name'), 'bg_image'); if ($('st-bg-mode').value === 'none') $('st-bg-mode').value = 'image'; } });
  hook('st-wm-file', e => { const f = e.target.files[0]; if (f) uploadAsset(f, 'image', $('st-wm-name'), 'watermark_image'); });
  hook('st-music-file', e => { const f = e.target.files[0]; if (f) uploadAsset(f, 'audio', $('st-music-name'), 'music'); });
  [['st-padding', 'st-padding-o', 1], ['st-radius', 'st-radius-o', 1], ['st-bg-dim', 'st-dim-o', 1], ['st-wm-size', 'st-wm-size-o', 1], ['st-wm-opacity', 'st-wm-op-o', 1], ['st-music-vol', 'st-mv-o', 1], ['st-music-peak', 'st-mp-o', 1]]
    .forEach(([i, o]) => { const el = $(i); if (el) el.addEventListener('input', () => { $(o).textContent = el.value; }); });
  if ($('st-reset')) $('st-reset').onclick = () => loadStyleFields({});

  // ---- caption animation + SRT/ASS import (added to the "Give it a voice" panel next to the language picker)
  if($('mode')){const panel=document.createElement('details');panel.className='caption-brand';panel.innerHTML='<summary>Yapay zekâya ne istediğini söyle (konu, zaman, stil)</summary><p class="muted">Açık yaz: bir konu, bir zaman (<b>1:35:00</b>, <b>10:00-12:00</b>, <b>end mein</b>, <b>shuru mein</b>) ve bir stil (<b>funny</b>, <b>chase</b>, <b>reaction</b>). <b>Yalnızca bir zaman</b> yaz (<b>1:35:00</b> veya <b>1:35:00 to 1:36:00</b>) ve tam o klip oluşturulur. Kelimeler ekle (funny, chase); o zaman zamanlar puan ve ekstra anlar katan ipuçlarına dönüşür. Konu sıralamayı yönlendirir. Zorunlu ve hariç tutulan ifadeler sert metin dökümü filtreleridir; daha az klip eşleşebilir.</p><label>Metin odağı<textarea id="focus-brief" rows="2" maxlength="800" placeholder="Önce komik anlar, sonlara doğru polis kovalamacası, 1:35:00 civarından daha fazla…"></textarea></label><label>En az bir ifadeyi içermeli<input id="focus-include" placeholder="marka adı, ürün adı (virgülle ayrılmış)"></label><label>Şunlardan bahseden bölümleri hariç tut<input id="focus-exclude" placeholder="sponsor, abone ol (virgülle ayrılmış)"></label>';$('mode').closest('label').parentNode.append(panel);}
  const lang = $('language');
  if($('mode')){const label=document.createElement('label');label.textContent='An karışımı';const select=document.createElement('select');select.id='moment-profile';select.innerHTML='<option value="balanced">Dengeli: aksiyon + diyalog + hikâye</option><option value="action">Aksiyon / yüksek enerji</option><option value="dialogue">Diyalog, mizah ve içgörüler</option>';label.append(select);$('mode').closest('label').after(label);}
  if($('hook')){const duration=document.createElement('label');duration.textContent='Açılış başlığı süresi (saniye)';const input=document.createElement('input');input.id='hook-duration';input.type='number';input.min='2';input.max='60';input.value='8';duration.append(input);$('hook').closest('label').after(duration);const backing=document.createElement('label');backing.className='check';backing.innerHTML='<input id="hook-background" type="checkbox" checked> Açılış başlığının arkasında siyah zemin';duration.after(backing);const improve=document.createElement('button');improve.textContent='Açılış başlığını iyileştir';improve.onclick=async()=>{try{const selected=collectWords();if(!selected?.length)throw Error('Önce bu klibin altyazılarını oluştur veya içe aktar.');improve.disabled=true;status('Yerel modelle metne dayalı bir başlık yazılıyor…');const result=await request('/hooks/suggest',{text:selected.map(w=>w.text).join(' ')});$('hook').value=result.hook;status('Başlık hazır. İfadeyi gözden geçir, sonra uygula veya dışa aktar.');}catch(error){status(error.message);}finally{improve.disabled=false;}};backing.after(improve);const en=document.createElement('label');en.className='check';en.innerHTML='<input id="hook-enabled" type="checkbox" checked> Klipte açılış başlığını göster';$('hook').closest('label').after(en);const fd=document.createElement('label');fd.className='check';fd.innerHTML='<input id="fade-inout" type="checkbox"> Giriş / çıkış sönümü (0.3 s, görüntü ve ses)';en.after(fd);const hs=document.createElement('label');hs.textContent='Başlık görünümü';const sel=document.createElement('select');sel.id='hook-style';[['impact','Impact (kalın vurgu)'],['neon','Neon parıltısı'],['banner','Banner şerit'],['box','Klasik kutu']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;sel.append(o);});hs.append(sel);fd.after(hs);}
  if(lang){
    const panel=document.createElement('details');panel.className='caption-brand';
    const summary=document.createElement('summary');summary.textContent='Özel altyazı görünümü ve kayıtlı profiller';panel.append(summary);
    const hint=document.createElement('p');hint.className='muted';hint.textContent='Seçili stili kullanmak için alanı boş bırak. Yazı tipleri bu bilgisayarda kurulu olmalı; olmayanlar yedeğe döner. İşlenmiş sonucu görmek için uygula veya dışa aktar.';panel.append(hint);
    const names={caption_font:'Yazı tipi ailesi',caption_size:'Yazı boyutu (1080 × 1920 referans)',caption_color:'Metin rengi (#RRGGBB)',caption_active:'Etkin kelime rengi (#RRGGBB)',caption_outline:'Kontur rengi (#RRGGBB)',caption_max_words:'Altyazı başına en fazla kelime'};
    for(const key of BRAND_KEYS){const label=document.createElement('label');label.textContent=names[key];const input=document.createElement('input');input.id='brand-'+key;input.placeholder='Stil varsayılanı';if(['caption_size','caption_max_words'].includes(key)){input.type='number';input.min=key==='caption_size'?'24':'1';input.max=key==='caption_size'?'140':'12';input.step='1';}label.append(input);panel.append(label);}
    const label=document.createElement('label');label.textContent='Kaydedilmiş altyazı profili';const profiles=document.createElement('select');profiles.id='brand-profiles';label.append(profiles);panel.append(label);
    const name=document.createElement('input');name.placeholder='Yeni profil adı';name.setAttribute('aria-label','Altyazı profili adı');panel.append(name);
    const save=document.createElement('button');save.textContent='Altyazı profilini kaydet';panel.append(save);
    const reset=document.createElement('button');reset.textContent='Stil varsayılanlarını kullan';reset.onclick=()=>{for(const key of BRAND_KEYS)$('brand-'+key).value='';status('Altyazı görünümü sıfırlandı. Videoyu güncellemek için uygula veya dışa aktar.');};panel.append(reset);
    (lang.closest('label')||lang).parentNode.append(panel);
    let stored={};async function refresh(){const data=await request('/brands');stored=data.profiles;profiles.replaceChildren(new Option('Bir profil seç',''));for(const key of Object.keys(stored))profiles.add(new Option(key,key));}
    profiles.onchange=()=>{const config=stored[profiles.value];if(config){for(const key of BRAND_KEYS)$('brand-'+key).value=config[key]||'';name.value=profiles.value;status('Altyazı profili yüklendi. Videoyu güncellemek için uygula veya dışa aktar.');}};
    save.onclick=async()=>{try{const settings={};for(const key of BRAND_KEYS){const value=$('brand-'+key).value;if(value)settings[key]=value;}await request('/brands',{name:name.value,settings});await refresh();profiles.value=name.value;status('Altyazı profili bu bilgisayara kaydedildi.');}catch(error){status(error.message);}};
    refresh().catch(error=>status(error.message));
  }
  if (lang && !$('caption-anim')) {
    const anchor = lang.closest('label') || lang;
    const sel = document.createElement('label');
    sel.innerHTML = 'Altyazı animasyonu<select id="caption-anim"><option value="highlight">Vurgu (kelime kelime)</option><option value="pop_in">Ani belirme</option>' +
      '<option value="pop_in_line">Satırca ani belirme</option><option value="one_by_one">Tek tek</option><option value="build_up">Birikerek</option><option value="full_line">Tam satır</option></select>';
    anchor.parentNode.insertBefore(sel, anchor.nextSibling);
    const up = document.createElement('label');
    up.className = 'upload'; up.innerHTML = '↑ .srt / .ass / .vtt içe aktar<input id="srt-file" type="file" accept=".srt,.ass,.ssa,.vtt" hidden>';
    sel.parentNode.insertBefore(up, sel.nextSibling);const basis=document.createElement('label');basis.textContent='İçe aktarılan altyazı zamanlaması';const basisSelect=document.createElement('select');basisSelect.id='caption-basis';basisSelect.innerHTML='<option value=clip>Bu klibe göre</option><option value=source>Tam kaynak zaman damgaları</option>';basis.append(basisSelect);up.after(basis);
    async function importText(text,name){
      const absolute=$('caption-basis')?.value==='source';const j=await request('/captions/parse',{text,start:absolute?(Number($('start').value)||0):0,end:absolute?Number($('end').value):(Number($('end').value)-Number($('start').value))});
      words=j.words;wordRange=signature();renderWords();$('captions').checked=true;
      status('İçe aktarıldı: '+j.words.length+' altyazı kelimesi, kaynak '+name+' ('+j.cues+' satır). İşaret içi kelime zamanlamaları tahminidir; uygulamadan önce gözden geçir.');
    }
    const paste=document.createElement('details');paste.className='caption-brand';const title=document.createElement('summary');title.textContent='Altyazı metnini yapıştır';paste.append(title);
    const text=document.createElement('textarea');text.rows=6;text.setAttribute('aria-label','Altyazı dosyası içeriği');text.placeholder='SRT, ASS veya WebVTT içeriğini buraya yapıştır';paste.append(text);
    const importButton=document.createElement('button');importButton.textContent='Yapıştırılan altyazıları içe aktar';importButton.onclick=async()=>{try{await importText(text.value,'yapıştırılan metin');}catch(error){status(error.message);}};paste.append(importButton);basis.after(paste);
    $('srt-file').addEventListener('change', async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        await importText(await f.text(),f.name);
      } catch (err) { status(err.message); }
    });
  }

  // ---- facecam finder + "find it automatically for Make clips"
  const row = document.querySelector('.preset-row');
  if (row && !$('find-cam')) {
    const b = document.createElement('button');
    b.className = 'chip'; b.id = 'find-cam'; b.textContent = '🔎 Facecam\'imi bul';
    const none = row.querySelector('[data-preset=none]');
    row.insertBefore(b, none || null);
    const lab = document.createElement('label');
    lab.className = 'check'; lab.innerHTML = '<input id="cam-auto" type="checkbox" checked> Klip oluştur\'a bastığımda facecam\'i otomatik bul';
    row.appendChild(lab);
    b.onclick = async () => {
      if (!id) { $('preset-note').textContent = 'Önce bir video ekle (yüklenmesini bekle).'; return; }
      b.disabled = true; $('preset-note').textContent = 'Facecam aranıyor (birkaç saniye)…';
      try {
        const r = await request('/facecam/detect', { id });
        if (r.found) {
          rectEdited = true; $('cam-auto').checked=false; rect = { cam: { ...r.cam }, game: { ...r.game } };
          document.querySelectorAll('[data-preset]').forEach(x => x.classList.remove('on'));
          $('preset-note').textContent = 'Facecam bulundu (' + Math.round(r.confidence * 100) + '% emin, ' + r.method + '). Kutular ayarlandı; gerekirse 03. adımda ince ayar yap.';
          const stack = document.querySelector('[data-layout=stack]'); if (stack) stack.click();
        } else {
          $('preset-note').textContent = 'Facecam bulunamadı: ' + (r.reason || 'ikna edici bir şey yok') + '. Bir konum seç ya da kutuları kendin çiz.';
        }
      } catch (e) { $('preset-note').textContent = e.message; } finally { b.disabled = false; }
    };
  }

  // ---- automatic facecam: when a fresh video is ready, find the streamer's webcam and select it (nothing to click)
  async function autoFindCam() {
    try {
      if (!id || ($('saved-edit') && !$('saved-edit').hidden)) return;
      const auto = $('cam-auto');
      if (!auto || !auto.checked || window.__autoCamFor === id || typeof $('find-cam').onclick !== 'function') return;
      window.__autoCamFor = id;
      await $('find-cam').onclick();
      auto.checked = true;                                     // keep looking automatically for the next video
      const note = $('preset-note') && $('preset-note').textContent;
      if (note && typeof status === 'function') status(note);
    } catch (e) { /* the manual button still works */ }
  }
  if (typeof setSource === 'function' && !window.__camHook) {
    window.__camHook = true;
    const originalSetSource = setSource;
    window.setSource = function () { const r = originalSetSource.apply(this, arguments); setTimeout(autoFindCam, 700); return r; };
  }

  // ---- wrap the app.js helpers
  const baseRequest = window.request;
  window.request = function (path, body) {
    if(body&&(path==='/live/start'||path==='/creators'||/^\/creators\/[^/]+\/layout$/.test(path)))body={...styleFields(),...body};
    if (path === '/make' && body) {
      const extra = { ...styleFields(), cam_auto: !!($('cam-auto') && $('cam-auto').checked), credit_auto: !!$('st-credit-auto').checked };
      body = { ...extra, ...body, moment_profile:$('moment-profile')?.value||'balanced',focus_brief:$('focus-brief')?.value||'',include_phrases:$('focus-include')?.value||'',exclude_phrases:$('focus-exclude')?.value||'' };
      if (window.__aiMoments) { body.moments = window.__aiMoments; window.__aiMoments = null; }
    }
    if (path === '/live/start' && body && window.__liveOpts) body = { ...styleFields(), ...window.__liveOpts(), ...body };
    if (typeof path === 'string' && /^\/live\/[^/]+\/clip-now$/.test(path) && window.__liveOpts) body = { seconds: Number($('lv-len').value) || 38, ...(body || {}) };
    if (path === '/clips/reedit' && body && body.changes) body = { ...body, changes: { ...body.changes, ...styleState() } };
    const p = baseRequest(path, body);
    if (typeof path === 'string' && path.startsWith('/make/')) {
      return p.then(r => {
        if (r && r.facecam && $('preset-note')) {
          $('preset-note').textContent = r.facecam.found ? 'Facecam otomatik bulundu (' + Math.round((r.facecam.confidence || 0) * 100) + '% emin) ve her klipte kullanıldı.'
            : (r.facecam.layout_fallback ? 'Facecam bulunamadı, bu yüzden tam kare bulanık düzen kullanıldı (boş kutu yok). Facecam düzeni kullanmak için 03. adımda facecam kutusunu çiz.'
            : 'Facecam otomatik bulunamadı; seçtiğin kutular kullanıldı.');
        }
        return r;
      });
    }
    return p;
  };
  const baseExport = window.exportSettings;
  window.exportSettings = function (...a) { return Object.assign(baseExport.apply(this, a), styleFields()); };
  const baseOpen = window.openSavedClip;
  window.openSavedClip = async function (file) {
    await baseOpen(file);
    try { const saved = await baseRequest('/clips/' + file + '/edit'); loadStyleFields(saved.settings); } catch (e) { /* the clip loaded; style fields keep their values */ }
  };


  // ---- live clipping: clip length, hook source, captions switch, chat-hype meter, phone access box
  const liveBox = $('live-box');
  if (liveBox && !$('lv-len')) {
    const opts = document.createElement('div');
    opts.className = 'controls'; opts.id = 'live-opts';
      opts.innerHTML = '<label>Klip uzunluğu<select id="lv-len"><option value="10">10 s (kısa)</option><option value="20" selected>20 s (reel)</option><option value="30">30 s (viral)</option><option value="0">Otomatik (38 s)</option></select></label>' +
        '<label>Otomatik klipler<select id="lv-every"><option value="0">Yalnızca sohbet artışları</option><option value="2">Ayrıca her 2 dakikada bir</option><option value="5">Ayrıca her 5 dakikada bir</option><option value="10">Ayrıca her 10 dakikada bir</option><option value="15">Ayrıca her 15 dakikada bir</option></select></label>' +
      '<label>Kanca metni<select id="lv-hook"><option value="ai">Yapay zekâ yazsın</option><option value="title">Yayın başlığı</option><option value="custom">Kendi metnim</option></select></label>' +
      '<label id="lv-hook-wrap" hidden>Kancan<input id="lv-hook-text" type="text" maxlength="70" placeholder="Üstteki kanca metni"></label>' +
      '<label class="check"><input id="lv-caps" type="checkbox" checked> Canlı kliplerde altyazılar (kapalı = daha hızlı)</label>';
    liveBox.parentNode.insertBefore(opts, liveBox);
    $('lv-hook').addEventListener('change', () => { $('lv-hook-wrap').hidden = $('lv-hook').value !== 'custom'; });
    const hype = document.createElement('div');
    hype.className = 'hype';
    hype.innerHTML = '<div class="hype-top"><b>🔥 Sohbet coşkusu</b><span id="lv-hype-label" class="muted">bekleniyor…</span></div><div class="meter"><i id="lv-hype-bar"></i></div><small class="muted" id="lv-hype-info"></small>';
    liveBox.insertBefore(hype, liveBox.firstChild);
    const phoneBox = document.createElement('div');
    phoneBox.className = 'import-note'; phoneBox.id = 'phone-box'; phoneBox.textContent = 'Telefon erişimi: kontrol ediliyor…';
    liveBox.parentNode.insertBefore(phoneBox, opts.nextSibling);
    const PRE = { 10: [7, 3], 20: [12, 8], 30: [20, 10], 0: [24, 14] };
    window.__liveOpts = () => {
      const len = Number($('lv-len').value), [before, after] = PRE[len];
        return { before, after, clip_every: Number($('lv-every').value), captions: $('lv-caps').checked, hook_mode: $('lv-hook').value, hook_text: $('lv-hook-text').value.trim() };
    };
    setInterval(async () => {
      if (typeof liveId === 'undefined' || !liveId || document.hidden) return;
      try {
        const s = await baseRequest('/live/' + liveId);
        const h = s.hype || 0;
        $('lv-hype-bar').style.width = h + '%'; $('lv-hype-label').textContent = h + '% · ' + (s.hype_label || '');
        $('lv-hype-info').textContent = (s.msgs30 || 0) + ' yorum (son 30 s) (olağan ' + s.baseline + ' / 10 s)' + (s.title ? ' · ' + s.title.slice(0, 60) : '');
      } catch (e) { /* the session ended or the app restarted */ }
    }, 2000);
    async function loadPhone() {
      try {
        const p = await baseRequest('/phone/status');
        if (!p.enabled) {
          phoneBox.innerHTML = '📱 <b>Telefon erişimi kapalı.</b> Telefonundan canlı kırpmayı yönetmek ve klipleri izlemek için NeonClipping\'i kapat ve <b>NeonClipping (phone access)</b> kısayoluyla başlat. Windows bir kez özel ağlarda izin isteyebilir: İzin ver\'i seç.';
        } else {
          const urls = p.urls.length ? p.urls.map(u => '<b>' + u + '</b>').join(' veya ') : '(Wi-Fi adresi bulunamadı)';
          phoneBox.innerHTML = '📱 <b>Telefon erişimi açık.</b> Aynı Wi-Fi\'ye bağlı bir telefondan ' + urls + ' adresini aç ve PIN\'i gir <b style="color:var(--lime);font-size:18px;letter-spacing:.1em">' + p.pin + '</b> <button class="secondary" id="phone-newpin" style="margin-left:8px;padding:4px 10px">Yeni PIN</button>' +
            '<br><span class="muted">Yalnızca Wi-Fi\'nde olup PIN\'i bilen kişiler açabilir. Yüklemeler ve dosya araçları bu bilgisayarda kalır.</span>';
          $('phone-newpin').onclick = async () => { await baseRequest('/phone/newpin', {}); loadPhone(); };
        }
      } catch (e) { phoneBox.textContent = ''; }
    }
    loadPhone();
  }

  // ---- keyboard shortcuts for trimming: I = in point, O = out point, Space = play / pause
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select', 'button'].includes(tag) || e.ctrlKey || e.metaKey || e.altKey) return;
    const vid = $('video');
    if (!vid || !id || $('editor-view').hidden) return;
    const k = e.key.toLowerCase();
    const t = Math.round(vid.currentTime * 100) / 100;
    if (k === 'i') {
      const end = Number($('end').value);
      window.setRange(t, end > t + 1 ? end : Math.min(t + 30, sourceDuration || t + 30));
      status('Başlangıç noktası ' + t.toFixed(2) + ' s olarak ayarlandı');
    } else if (k === 'o') {
      const start = Number($('start').value);
      if (t > start + .5) { window.setRange(start, t); status('Bitiş noktası ' + t.toFixed(2) + ' s olarak ayarlandı'); } else status('Önce videoyu başlangıç noktasının ötesine taşı.');
    } else if (k === ' ') { e.preventDefault(); if (vid.paused) vid.play(); else vid.pause(); }
  });
  const endBox = $('end');
  if (endBox && endBox.parentNode && !$('kbd-hint')) {
    const h = document.createElement('div'); h.id = 'kbd-hint'; h.className = 'muted'; h.textContent = 'Kısayollar: I = başlangıcı buraya ayarla · O = bitişi buraya ayarla · Space = oynat / duraklat';
    (endBox.closest('.controls') || endBox.parentNode).appendChild(h);
  }

  // ---- AI parts
  let aiInfo = null, aiMoments = [];
  const aiStatus = t => { $('ai-status').textContent = t; };
  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    const old = btn.textContent; btn.textContent = 'Kopyalandı ✓'; setTimeout(() => { btn.textContent = old; }, 1500);
  }
  if ($('ai-split')) {
    $('ai-split').onclick = async () => {
      const url = $('ai-url').value.trim(); if (!url) { aiStatus('Önce bir YouTube bağlantısı yapıştır.'); return; }
      $('ai-split').disabled = true; aiStatus('Video ve altyazıları okunuyor…'); $('ai-list').replaceChildren();
      try {
        const body = { url, per_part: Number($('ai-per').value) || 3 }; if ($('ai-parts').value) body.parts = Number($('ai-parts').value);
        body.min_len = Number($('minlen') ? $('minlen').value : 30); body.max_len = Number($('length') ? $('length').value : 60);
        aiInfo = await request('/ai/parts', body);
        aiStatus(aiInfo.parts.length + ' parça: “' + aiInfo.title + '”. Her istemi bir sohbet botuna yapıştır (parça başına bir sohbet en iyisi), sonra tüm yanıtları aşağıya yapıştır.');
        for (const p of aiInfo.parts) {
          const d = document.createElement('div'); d.className = 'queue-item';
          const t = document.createElement('b'); t.textContent = 'Parça ' + p.index + ' · ' + p.label;
          const m = document.createElement('small'); m.textContent = p.lines + ' satır · ' + Math.round(p.chars / 1000) + 'k karakter';
          const c = document.createElement('button'); c.className = 'secondary'; c.textContent = 'İstemi kopyala'; c.onclick = () => copyText(p.prompt, c);
          d.append(t, m, c); $('ai-list').append(d);
        }
      } catch (e) { aiStatus('⚠ ' + e.message); } finally { $('ai-split').disabled = false; }
    };
    $('ai-read').onclick = async () => {
      try {
        const r = await request('/ai/answers', { text: $('ai-answers').value, duration: aiInfo ? aiInfo.duration : null });
        aiMoments = r.moments; $('ai-moments').replaceChildren();
        r.moments.forEach((m, i) => {
          const d = document.createElement('label'); d.className = 'queue-item';
          const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = true; cb.dataset.i = i;
          const t = document.createElement('b'); t.textContent = m.start_label + ' → ' + m.end_label + ' · ' + (m.title || 'An ' + (i + 1));
          d.append(cb, t); $('ai-moments').append(d);
        });
        if (r.rejected.length) { const n = document.createElement('small'); n.textContent = r.rejected.length + ' satır atlandı: ' + r.rejected.slice(0, 3).map(x => x.why).join(', '); $('ai-moments').append(n); }
        $('ai-make').disabled = false; aiStatus(r.moments.length + ' an hazır.');
      } catch (e) { aiStatus('⚠ ' + e.message); $('ai-make').disabled = true; }
    };
    $('ai-make').onclick = () => {
      const picked = [...$('ai-moments').querySelectorAll('input[type=checkbox]')].filter(c => c.checked).map(c => aiMoments[Number(c.dataset.i)]);
      if (!picked.length) { aiStatus('En az bir an işaretle.'); return; }
      const url = (aiInfo && aiInfo.url) || $('ai-url').value.trim();
      $('url').value = url; window.__aiMoments = picked.map(m => ({ start: m.start, end: m.end, title: m.title, hook: m.hook }));
      aiStatus(picked.length + ' klip oluşturuluyor… ilerlemeyi 01. adımda / Klip oluştur\'da izle.');
      $('make').scrollIntoView({ behavior: 'smooth' }); $('make').click();
    };
  }
})();
