(function () {
  const filters = [
    ['all', 'Tüm platformlar'], ['GTA', 'GTA'],
    ['Streams', 'Yayınlar'], ['gaming', 'Oyun'],
  ];
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function affiliateLink(platform, label) {
    const link = element('a', 'campaign-join', label + ' ↗');
    link.href = platform.referral_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer sponsored';
    link.setAttribute('aria-label', link.textContent + ' · ' + platform.name + ' (yeni sekmede açılır)');
    const countClick = () => fetch('/campaigns/open', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: platform.id }), keepalive: true,
    }).catch(() => {});
    link.addEventListener('click', countClick);
    link.addEventListener('auxclick', event => { if (event.button === 1) countClick(); });
    return link;
  }

  function cardFor(platform) {
    const card = element('article', 'campaign-card');
    const mark = element('span', 'campaign-mark', platform.name[0]);
    mark.setAttribute('aria-hidden', 'true');
    const heading = element('header', 'campaign-card-title');
    heading.append(mark, element('h3', '', platform.name));
    const tags = element('div', 'campaign-tags');
    platform.good_for.forEach(tag => tags.append(element('span', '', tag)));

    const details = element('dl', 'campaign-details');
    const facts = [
      ['Ödeme', platform.pays], ['Hindistan ödemesi', platform.india ? 'Mevcut' : 'Doğrulanmadı'],
      ['Yöntem', platform.payout], ['Minimum', platform.min_payout],
    ];
    for (const [label, value] of facts) {
      if (value) details.append(element('dt', '', label), element('dd', '', value));
    }
    const footer = element('footer', 'campaign-card-footer');
    footer.append(element('span', 'campaign-disclosure', 'Ortaklık bağlantısı'));
    footer.append(affiliateLink(platform, platform.action || 'Katıl'));
    card.append(heading, tags, details);
    if (platform.note) card.append(element('small', 'campaign-note', platform.note));
    card.append(footer);
    return card;
  }

  const usd = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 0,
  });
  const wholeUsd = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  });

  function dealCard(deal) {
    const card = element('article', 'campaign-deal');
    const poster = element('div', 'campaign-poster');
    const img = element('img');
    img.src = deal.poster;
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    poster.append(img);

    const body = element('div', 'campaign-deal-body');
    const amount = element('div', 'campaign-money');
    const pool = deal.kind === 'pool';
    let price = pool ? wholeUsd.format(deal.amount) : usd.format(deal.amount);
    if (deal.variable) price = 'En fazla ' + price;
    else if (!pool && deal.minimum < deal.amount) price = usd.format(deal.minimum) + '–' + price;
    amount.append(element('strong', '', price),
      element('span', '', pool ? 'toplam ödül havuzu' : '1.000 uygun izlenme başına'));
    body.append(amount, element('h4', '', deal.title));
    const facts = [deal.organizer];
    if (pool && deal.shared_by_views) facts.push('İzlenmeye göre paylaşılır');
    else if (deal.budget) facts.push(wholeUsd.format(deal.budget) + ' toplam bütçe');
    body.append(element('p', '', facts.filter(Boolean).join(' · ')));
    const copy = element('button', 'mini-btn campaign-copy', 'Kampanya adını kopyala');
    copy.type = 'button';
    copy.setAttribute('aria-label', 'Kampanya adını kopyala · ' + deal.title);
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(deal.title);
        copy.textContent = 'Kopyalandı';
      } catch {
        copy.textContent = 'Kopyalama kullanılamıyor';
      }
    };
    const actions = element('div', 'campaign-deal-actions');
    actions.append(copy, element('span', 'campaign-deal-status', 'Klip kabul ediliyor'));
    body.append(actions);
    card.append(poster, body);
    return card;
  }

  const dialog = element('dialog', 'campaign-dialog');
  dialog.id = 'campaign-dialog';
  dialog.setAttribute('aria-labelledby', 'campaign-title');
  dialog.innerHTML = `<header class="campaign-header">
    <div><h2 id="campaign-title">Kampanyalar</h2>
      <p>Bir klipleme briefi bul ve uygun gönderilerden kazan.</p>
      <p class="campaign-disclosure" hidden>NeonClipping, Ortaklık bağlantısı olarak işaretlenen bağlantılar üzerinden komisyon kazanabilir.</p>
    </div>
    <button type="button" class="mini-btn" data-campaign-close autofocus>Kapat</button>
  </header>
  <section class="campaign-featured" aria-labelledby="campaign-featured-title" hidden>
    <div class="campaign-featured-header">
      <div><h3 id="campaign-featured-title">Öne çıkan ödemeler</h3>
        <p>Content Rewards üzerindeki açık klipleme kampanyaları</p>
      </div>
      <div class="campaign-featured-action"><span class="campaign-disclosure">Ortaklık bağlantısı</span></div>
    </div>
    <div class="campaign-deal-grid"></div>
    <p class="campaign-deal-note" role="status"></p>
  </section>
  <h3 class="campaign-directory-title">Partner platformlar</h3>
  <div class="campaign-filters" role="group" aria-label="Kampanya filtreleri"></div>
  <div class="campaign-feedback" role="status"></div>
  <div class="campaign-grid"></div>`;
  document.body.append(dialog);

  const chips = dialog.querySelector('.campaign-filters');
  const feedback = dialog.querySelector('.campaign-feedback');
  const grid = dialog.querySelector('.campaign-grid');
  const disclosure = dialog.querySelector('.campaign-disclosure');
  const featured = dialog.querySelector('.campaign-featured');
  const dealsGrid = dialog.querySelector('.campaign-deal-grid');
  const dealNote = dialog.querySelector('.campaign-deal-note');
  const featuredAction = dialog.querySelector('.campaign-featured-action');
  let currentFilter = 'all';
  let platforms = [];
  let loadNumber = 0;

  async function loadDeals(platform, attempt) {
    if (!platform) return;
    featured.hidden = false;
    featuredAction.replaceChildren(element('span', 'campaign-disclosure', 'Ortaklık bağlantısı'),
      affiliateLink(platform, platform.action || 'Content Rewards\'a katıl'));
    dealNote.textContent = 'Açık kampanyalar denetleniyor…';
    try {
      const reply = await fetch('/campaigns/deals', { cache: 'no-store' });
      if (!reply.ok) throw new Error('Genel fırsatlar kullanılamıyor');
      const data = await reply.json();
      if (attempt !== loadNumber) return;
      dealsGrid.replaceChildren(...data.deals.map(dealCard));
      const checked = data.checked && new Date(data.checked);
      dealNote.textContent = data.deals.length
        ? 'Denetlendi ' + checked.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
          ' · USD · Her brief için uygunluk ve ödeme koşullarını kontrol et.'
        : 'Şu anda öne çıkan fırsat yok.';
    } catch {
      if (attempt === loadNumber) dealNote.textContent = 'Öne çıkan fırsatlar geçici olarak kullanılamıyor.';
    }
  }

  function render() {
    for (const button of chips.children) {
      button.setAttribute('aria-pressed', button.dataset.filter === currentFilter);
    }
    const visible = platforms.filter(platform => {
      if (currentFilter === 'all') return true;
      if (currentFilter === 'gaming') return platform.good_for.some(tag => tag === 'GTA' || tag === 'Streams');
      return platform.good_for.includes(currentFilter);
    });
    feedback.textContent = visible.length ? '' : platforms.length ? 'Bu filtreyle eşleşen platform yok.' :
      'Ortaklık kampanyaları, partner bağlantıları hazır olduğunda burada görünecek.';
    grid.replaceChildren(...visible.map(cardFor));
  }

  for (const [key, label] of filters) {
    const button = element('button', 'campaign-filter', label);
    button.type = 'button';
    button.dataset.filter = key;
    button.addEventListener('click', () => {
      currentFilter = key;
      render();
    });
    chips.append(button);
  }

  async function open(filter = 'all') {
    const attempt = ++loadNumber;
    currentFilter = filter;
    chips.hidden = true;
    disclosure.hidden = true;
    featured.hidden = true;
    dealsGrid.replaceChildren();
    grid.replaceChildren();
    feedback.textContent = 'Kampanyalar yükleniyor…';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    try {
      const response = await fetch('/campaigns', { cache: 'no-store' });
      if (!response.ok) throw new Error('Kampanyalar kullanılamıyor');
      const data = await response.json();
      if (attempt !== loadNumber) return;
      platforms = data.platforms.filter(platform => platform.referral_url);
      disclosure.hidden = !platforms.length;
      chips.hidden = platforms.length < 2;
      if (chips.hidden) currentFilter = 'all';
      render();
      loadDeals(platforms.find(platform => platform.id === 'contentrewards'), attempt);
    } catch {
      if (attempt !== loadNumber) return;
      feedback.textContent = 'Kampanyalar yüklenemedi. ';
      const retry = element('button', 'mini-btn', 'Yeniden dene');
      retry.type = 'button';
      retry.onclick = () => open(currentFilter);
      feedback.append(retry);
    }
  }

  dialog.querySelector('[data-campaign-close]').onclick = () => dialog.close();
  document.getElementById('side-campaigns').onclick = () => open();
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-campaign-clip]');
    if (!trigger) return;
    const game = trigger.dataset.campaignClip;
    open(/\bgta|grand theft auto/i.test(game) ? 'GTA' : game ? 'gaming' : 'all');
  });
})();