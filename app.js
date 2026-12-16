/* ===== 游客页面逻辑：渲染 + 分类切换 + 灯箱 ===== */
(function () {
  const cfg = window.SITE_CONFIG;
  if (!cfg) { document.body.innerHTML = '<p style="padding:40px">配置未加载，请检查 config.js</p>'; return; }

  const ICONS = {
    film: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4" stroke="currentColor" stroke-width="1.6"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="9.5" r="2" stroke="currentColor" stroke-width="1.6"/><path d="M4 17l5-5 3.5 3 3-3L20 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" stroke="currentColor" stroke-width="1.7"/></svg>'
  };

  let currentCategory = (cfg.categories[0] && cfg.categories[0].id) || 'story';
  let visibleCards = [];

  function renderTexts() {
    document.title = cfg.site.name;
    document.getElementById('brandTitle').textContent = cfg.site.name;
    document.getElementById('collectedLabel').textContent = cfg.footer.collectedLabel;
    document.getElementById('collectedValue').textContent = cfg.footer.collected;
    document.getElementById('serialLabel').textContent = cfg.footer.serialLabel;
    document.getElementById('serialValue').textContent = cfg.footer.serial;
    document.getElementById('infoText').textContent = cfg.site.infoText;
  }

  function renderSidebar() {
    const sb = document.getElementById('sidebar');
    sb.innerHTML = '';
    cfg.categories.forEach(cat => {
      const el = document.createElement('button');
      el.className = 'cat' + (cat.id === currentCategory ? ' active' : '');
      el.innerHTML =
        '<span class="cat-icon">' + (ICONS[cat.icon] || ICONS.photo) + '</span>' +
        '<div class="cat-name">' + esc(cat.name) + '</div>' +
        '<div class="cat-en">' + esc(cat.en) + '</div>' +
        '<div class="cat-desc">' + esc(cat.desc) + '</div>';
      el.addEventListener('click', () => { currentCategory = cat.id; renderSidebar(); renderGrid(); });
      sb.appendChild(el);
    });
    const foot = document.createElement('div');
    foot.className = 'sidebar-foot';
    foot.textContent = cfg.site.code;
    sb.appendChild(foot);
  }

  function renderGrid() {
    const grid = document.getElementById('grid');
    grid.innerHTML = '';
    visibleCards = cfg.cards.filter(c => c.category === currentCategory);
    visibleCards.forEach((card, index) => {
      const el = document.createElement('div');
      el.className = 'card' + (card.featured ? ' featured' : '');
      el.innerHTML =
        '<div class="card-img-wrap">' +
          '<img class="card-img" src="' + escAttr(card.image) + '" alt="' + escAttr(card.title) + '" loading="lazy">' +
          '<span class="card-zoom">⤢</span>' +
        '</div>' +
        '<div class="card-title">' + esc(card.title) + '</div>';
      el.addEventListener('click', () => openLightbox(index));
      grid.appendChild(el);
    });
  }

  /* 灯箱 */
  const lb = document.getElementById('lightbox');
  const lbImage = document.getElementById('lbImage');
  const lbTitle = document.getElementById('lbTitle');
  const lbCounter = document.getElementById('lbCounter');
  let lbIndex = 0;

  function openLightbox(index) {
    if (!visibleCards.length) return;
    lbIndex = index;
    updateLightbox();
    lb.hidden = false;
  }
  function updateLightbox() {
    const card = visibleCards[lbIndex];
    lbImage.src = card.image;
    lbImage.alt = card.title;
    lbTitle.textContent = card.title;
    lbCounter.textContent = cfg.lightbox.counterPrefix + (lbIndex + 1) + ' / ' + visibleCards.length + cfg.lightbox.counterSuffix;
  }
  function closeLightbox() { lb.hidden = true; lbImage.src = ''; }
  function step(delta) { lbIndex = (lbIndex + delta + visibleCards.length) % visibleCards.length; updateLightbox(); }

  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lightboxBackdrop').addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').setAttribute('title', cfg.lightbox.prev);
  document.getElementById('lbNext').setAttribute('title', cfg.lightbox.next);
  document.getElementById('lbPrev').addEventListener('click', () => step(-1));
  document.getElementById('lbNext').addEventListener('click', () => step(1));
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  /* 说明弹窗 */
  const infoModal = document.getElementById('infoModal');
  document.getElementById('infoBtn').addEventListener('click', () => { infoModal.hidden = false; });
  document.getElementById('infoClose').addEventListener('click', () => { infoModal.hidden = true; });
  infoModal.addEventListener('click', e => { if (e.target === infoModal) infoModal.hidden = true; });
  document.getElementById('closeBtn').addEventListener('click', () => { window.location.href = 'admin.html'; });

  function esc(s) { return String(s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
  function escAttr(s) { return esc(s); }

  renderTexts();
  renderSidebar();
  renderGrid();
})();
