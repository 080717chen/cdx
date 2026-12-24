(function () {
  "use strict";

  const SEED_DATA = {"title":"点击领取探花交流群美图","categories":[{"id":"story","name":"高级","sub":""},{"id":"daily","name":"朽叶千咲牛逼","sub":""},{"id":"song","name":"鸣潮牛逼","sub":""}],"cards":[{"id":"s01","category":"story","title":"天皇","image":"images/card-mxq24vrv.jpg","tag":"","highlight":false},{"id":"s02","category":"story","title":"天皇","image":"images/card-mxq25ei2.jpg","tag":"","highlight":false},{"id":"s03","category":"story","title":"鸡哥","image":"images/card-mxq2khne.jpg","tag":"","highlight":false},{"id":"s04","category":"story","title":"复仇者联盟吗","image":"images/card-mxq2m1iw.jpg","tag":"","highlight":false},{"id":"s05","category":"story","title":"猫","image":"images/card-mxq2mp1w.jpg","tag":"","highlight":false},{"id":"s06","category":"story","title":"狗","image":"images/card-mxq2mxts.jpg","tag":"","highlight":false},{"id":"s07","category":"story","title":"肉猪","image":"images/card-mxq2n6da.jpg","tag":"","highlight":false},{"id":"s08","category":"story","title":"崩铁玩家","image":"images/card-mxq2np7h.jpg","tag":"","highlight":true},{"id":"s09","category":"story","title":"鸣潮玩家代表","image":"images/card-mxq2oc62.jpg","tag":"","highlight":false},{"id":"s10","category":"story","title":"众生相","image":"images/card-mxq2opez.jpg","tag":"","highlight":false},{"id":"s11","category":"story","title":"依旧众生相","image":"images/card-mxq2p7kz.jpg","tag":"","highlight":false},{"id":"s12","category":"story","title":"又是众生相","image":"images/card-mxq2pylu.jpg","tag":"","highlight":false},{"id":"d01","category":"daily","title":"1111","image":"images/card-mxq2vu39.jpg","tag":"","highlight":false},{"id":"d02","category":"daily","title":"111111","image":"images/card-mxq2w2fc.jpg","tag":"","highlight":false},{"id":"m01","category":"song","title":"galgame","image":"images/card-mxq2xcjs.jpg","tag":"","highlight":false},{"id":"m02","category":"song","title":"好大","image":"images/card-mxq2z5wd.jpg","tag":"","highlight":false},{"id":"cmxq2pzr5","category":"story","title":"还是众生相","image":"images/card-mxq2qdvl.jpg","tag":"","highlight":false},{"id":"cmxq2qgg1","category":"story","title":"众生相pro","image":"images/card-mxq2r1wr.jpg","tag":"","highlight":false},{"id":"cmxq2r3e1","category":"story","title":"众生相promax","image":"images/card-mxq2rgqp.jpg","tag":"","highlight":false},{"id":"cmxq2z709","category":"song","title":"卡提希娅线","image":"images/card-mxq307h0.jpg","tag":"","highlight":false},{"id":"cmxq309bs","category":"song","title":"御姐牛逼","image":"images/card-mxq31jgv.jpg","tag":"","highlight":false},{"id":"cmxq31ko8","category":"song","title":"百合牛逼","image":"images/card-mxq323a8.jpg","tag":"","highlight":false}]};
  const DEFAULT_DATA = {
    categories: [
      { id: "story", name: "故事结局", sub: "ENDING ARCHIVE" },
      { id: "daily", name: "日常留影", sub: "DAILY MOMENTS" },
      { id: "song", name: "主题曲", sub: "THEME SONGS" }
    ],
    cards: []
  };

  // 写回走服务端代理：前端不含任何 GitHub 令牌与密码明文/哈希
  const WORKER_URL = "https://gallery-write-proxy.3150825721.workers.dev";
  let editPwd = "";
  let editUnlocked = false;

  let data = DEFAULT_DATA;
  let currentCategory = "story";
  let editing = false;
  let pendingImages = [];
  let editingCardId = null;
  let editingCatId = null;
  let chosenFile = null;
  let chosenPreview = null;
  const localPreview = {};
  let dragId = null;
  let toastTimer = null;

  const el = (id) => document.getElementById(id);

  function loadConfig() {
    try {
      return JSON.parse(localStorage.getItem("gallery-config") || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem("gallery-config", JSON.stringify(cfg));
  }

  function showToast(msg, isError) {
    const t = el("toast");
    t.textContent = msg;
    t.style.background = isError ? "#9c2438" : "#17324a";
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, isError ? 8000 : 4000);
  }

  // 页面内确认框：替代浏览器 confirm()，避免 iframe/WebView 里被静默拦截导致删除失效
  let confirmResolve = null;
  function askConfirm(msg, title) {
    return new Promise(function (resolve) {
      confirmResolve = resolve;
      el("confirm-title").textContent = title || "确认操作";
      el("confirm-msg").textContent = msg;
      el("confirm-modal").hidden = false;
    });
  }
  function closeConfirm(result) {
    el("confirm-modal").hidden = true;
    if (confirmResolve) {
      const r = confirmResolve;
      confirmResolve = null;
      r(result);
    }
  }

  const CACHE_KEY = "gallery-data-cache";

  function readCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      // 必须有真实卡片才作为首屏数据；空缓存(0张)不作为首屏，避免误显示空白
      if (cached && Array.isArray(cached.cards) && cached.cards.length > 0 &&
          Array.isArray(cached.categories) && cached.categories.length > 0) {
        // 老缓存里可能残留旧默认站点名，避免首屏闪出旧网页名
        if (cached.title === "Christmas" || cached.title === "学院画廊") {
          cached.title = "点击领取探花交流群美图";
        }
        return cached;
      }
    } catch (e) {}
    return null;
  }

  function writeCache(json) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(json)); } catch (e) {}
  }

  // 带超时的 fetch：手机网络差时 fetch 可能永远挂起，必须设上限
  function fetchWithTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      let done = false;
      const timer = setTimeout(function () {
        if (!done) { done = true; reject(new Error("timeout")); }
      }, ms);
      fetch(url, { cache: "no-store" })
        .then(function (res) { if (!done) { done = true; clearTimeout(timer); resolve(res); } })
        .catch(function (e) { if (!done) { done = true; clearTimeout(timer); reject(e); } });
    });
  }

  async function loadData(timeoutMs) {
    try {
      const res = await fetchWithTimeout("gallery.json?t=" + Date.now(), timeoutMs || 6000);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.cards)) {
          writeCache(json);
          return json;
        }
      }
    } catch (e) {
      /* 网络失败/超时：回退到本地缓存 */
    }
    return readCache() || SEED_DATA;
  }

  function currentCards() {
    return data.cards.filter(function (c) { return c.category === currentCategory; });
  }

  function renderTitle() {
    el("site-title").textContent = data.title || "点击领取探花交流群美图";
    el("btn-edit-title").hidden = !editing;
  }

  function renderSidebar() {
    const box = el("sidebar");
    box.innerHTML = "";
    data.categories.forEach(function (cat) {
      const btn = document.createElement("button");
      btn.className = "cat-btn" + (cat.id === currentCategory ? " active" : "");
      const name = document.createElement("span");
      name.className = "cat-name";
      name.textContent = cat.name;
      const sub = document.createElement("span");
      sub.className = "cat-sub";
      sub.textContent = cat.sub || "";
      btn.appendChild(name);
      btn.appendChild(sub);
      if (editing) {
        const tools = document.createElement("span");
        tools.style.cssText = "float:right;display:flex;gap:4px;";
        const edit = document.createElement("span");
        edit.textContent = "改";
        edit.style.cssText = "font-size:12px;padding:2px 7px;border-radius:6px;background:rgba(28,79,124,.9);color:#fff;";
        edit.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openCatModal(cat);
        });
        const del = document.createElement("span");
        del.textContent = "删";
        del.style.cssText = "font-size:12px;padding:2px 7px;border-radius:6px;background:#b23c4a;color:#fff;";
        del.addEventListener("click", function (ev) {
          ev.stopPropagation();
          removeCategory(cat);
        });
        tools.appendChild(edit);
        tools.appendChild(del);
        btn.appendChild(tools);
      }
      btn.addEventListener("click", function () {
        currentCategory = cat.id;
        render();
      });
      box.appendChild(btn);
    });
  }

  async function removeCategory(cat) {
    if (data.categories.length <= 1) {
      showToast("至少保留一个分类。", true);
      return;
    }
    const count = data.cards.filter(function (c) { return c.category === cat.id; }).length;
    const ok = await askConfirm(
      "确定删除分类「" + cat.name + "」吗？\n该分类下的 " + count + " 张卡片会一起删除。删除后点「保存全部」才生效。",
      "删除分类"
    );
    if (!ok) return;
    data.categories = data.categories.filter(function (c) { return c.id !== cat.id; });
    data.cards = data.cards.filter(function (c) { return c.category !== cat.id; });
    if (currentCategory === cat.id) currentCategory = data.categories[0].id;
    render();
  }

  function openCatModal(cat) {
    editingCatId = cat ? cat.id : null;
    el("cat-modal-title").textContent = cat ? "编辑分类" : "新增分类";
    el("cat-name").value = cat ? cat.name : "";
    el("cat-sub").value = cat ? (cat.sub || "") : "";
    el("cat-modal").hidden = false;
  }

  let lightboxIndex = 0;
  let focusRect = null;
  let lbZoom = 1, lbPanX = 0, lbPanY = 0, lbDragging = null, lbLastTap = 0, lbTouchZoomAt = 0;
  function resetZoom() {
    lbZoom = 1; lbPanX = 0; lbPanY = 0; lbDragging = null;
    const img = el("lb-img");
    if (img) {
      img.classList.remove("zoomed");
      img.style.transform = "";
      img.style.transition = "";
    }
    el("lightbox").classList.remove("zoomed");
    const zb = el("lb-zoom");
    if (zb) zb.setAttribute("aria-pressed", "false");
  }
  function applyZoom(smooth) {
    const img = el("lb-img");
    if (!img) return;
    img.style.transition = smooth ? "transform .22s ease-out" : "none";
    img.style.transform = "translate(" + lbPanX + "px," + lbPanY + "px) scale(" + lbZoom + ")";
    img.classList.toggle("zoomed", lbZoom > 1);
    el("lightbox").classList.toggle("zoomed", lbZoom > 1);
    el("lb-zoom").setAttribute("aria-pressed", lbZoom > 1 ? "true" : "false");
  }
  function toggleZoom(clientX, clientY) {
    const img = el("lb-img");
    if (!img) return;
    if (lbZoom > 1) { resetZoom(); return; }
    lbZoom = 2.2;
    const r = img.getBoundingClientRect();
    if (typeof clientX === "number" && typeof clientY === "number") {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      lbPanX = Math.max(-r.width * 0.6, Math.min(r.width * 0.6, (cx - clientX) * (lbZoom - 1)));
      lbPanY = Math.max(-r.height * 0.6, Math.min(r.height * 0.6, (cy - clientY) * (lbZoom - 1)));
    } else { lbPanX = 0; lbPanY = 0; }
    applyZoom(true);
  }
  function openLightbox(card, thumbImg) {
    const cards = currentCards();
    lightboxIndex = cards.findIndex(function (c) { return c.id === card.id; });
    if (lightboxIndex < 0) lightboxIndex = 0;
    focusRect = thumbImg ? thumbImg.getBoundingClientRect() : null;
    // 先把灯箱显示出来，再渲染图片，避免“点了没反应”的卡顿感
    el("lightbox").hidden = false;
    document.body.style.overflow = "hidden";
    renderLightbox(true);
    preloadAround();
  }
  function renderLightbox(focus) {
    const cards = currentCards();
    if (!cards.length) return;
    const card = cards[lightboxIndex];
    const preview = localPreview[card.id];
    const img = el("lb-img");
    // 若下一帧要显示的图片还没加载，先沿用上一张避免白屏；已加载则立即换图
    img.src = preview || card.image || "images/placeholder.svg";
    img.alt = card.title || "";
    el("lb-caption").textContent = card.title || "";
    el("lb-counter").textContent = "第 " + (lightboxIndex + 1) + " / " + cards.length + " 张";
    const src = preview || card.image || "images/placeholder.svg";
    const dl = el("lb-download");
    dl.href = src;
    const baseName = (card.image || "photo").split("/").pop().split("?")[0];
    const ext = (baseName.match(/\.[a-zA-Z0-9]{2,5}$/) || [".jpg"])[0];
    dl.setAttribute("download", (card.title || baseName).replace(/[\\/:*?"<>|]/g, "_") + ext);
    resetZoom();
    const commentLink = el("lb-comment");
    if (commentLink) {
      const base = "https://gallery-guestbook.app.workbuddy.host/?sharecode=JNP5ETIYV2";
      commentLink.href = base + "&photo=" + encodeURIComponent(card.id || "") + "&title=" + encodeURIComponent(card.title || "");
    }

    const figure = document.querySelector(".lb-figure");
    if (!figure) return;
    const animate = function () {
      if (focus && focusRect && focusRect.width) {
        // 从被点击缩略图的位置/尺寸，放大聚焦到画面中心的原图
        const target = figure.getBoundingClientRect();
        if (!target.width) return;
        const sx = focusRect.width / target.width;
        const sy = focusRect.height / target.height;
        const dx = (focusRect.left + focusRect.width / 2) - (target.left + target.width / 2);
        const dy = (focusRect.top + focusRect.height / 2) - (target.top + target.height / 2);
        figure.style.transition = "none";
        figure.style.transformOrigin = "center center";
        figure.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")";
        figure.style.opacity = "0.35";
        void figure.offsetWidth;
        figure.style.transition = "transform .42s cubic-bezier(.2,.8,.2,1), opacity .3s ease-out";
        figure.style.transform = "none";
        figure.style.opacity = "1";
      } else {
        // 切换图片时的聚焦放大
        figure.style.transition = "none";
        figure.style.transform = "scale(.94)";
        figure.style.opacity = "0.65";
        void figure.offsetWidth;
        figure.style.transition = "transform .28s ease-out, opacity .28s ease-out";
        figure.style.transform = "none";
        figure.style.opacity = "1";
      }
      focusRect = null;
    };
    // 动画立即开始，不等待整张图下载完，点开更跟手
    requestAnimationFrame(animate);
  }

  // 预热当前分类里相邻的图片，左右切换时秒开
  const warmCache = {};
  function warmImage(url) {
    if (!url || warmCache[url]) return;
    warmCache[url] = true;
    const im = new Image();
    im.decoding = "async";
    im.src = url;
  }
  function preloadAround() {
    const cards = currentCards();
    if (!cards.length) return;
    for (let d = -2; d <= 2; d++) {
      const i = (lightboxIndex + d + cards.length) % cards.length;
      const c = cards[i];
      warmImage(localPreview[c.id] || c.image);
    }
  }
  function closeLightbox() {
    el("lightbox").hidden = true;
    document.body.style.overflow = "";
    focusRect = null;
    resetZoom();
  }
  function stepLightbox(delta) {
    const cards = currentCards();
    if (!cards.length) return;
    lightboxIndex = (lightboxIndex + delta + cards.length) % cards.length;
    renderLightbox(false);
    preloadAround();
  }

  function renderGrid() {
    const grid = el("grid");
    grid.innerHTML = "";
    const cards = currentCards();
    cards.forEach(function (card, index) {
      const wrap = document.createElement("div");
      wrap.className = "card" + (card.highlight ? " highlight" : "") + (editing ? " editing" : "");
      wrap.draggable = editing;

      const img = document.createElement("img");
      img.className = "card-img";
      // 图片组优先全部显示：不加 lazy，前几张给高优先级；图片本身很小，全部加载很快
      img.fetchPriority = index < 6 ? "high" : "auto";
      img.decoding = "async";
      const preview = localPreview[card.id];
      img.src = preview || card.image || "images/placeholder.svg";
      img.alt = card.title || "";
      img.onerror = function () {
        if (!img.dataset.fallback) {
          img.dataset.fallback = "1";
          img.src = "images/placeholder.svg";
        }
      };
      if (!editing) {
        img.style.cursor = "zoom-in";
        img.addEventListener("click", function () {
          openLightbox(card, img);
        });
      }
      wrap.appendChild(img);

      const body = document.createElement("div");
      body.className = "card-body";
      const title = document.createElement("div");
      title.className = "card-title";
      title.textContent = card.title || "";
      body.appendChild(title);
      wrap.appendChild(body);

      if (card.tag) {
        const tag = document.createElement("span");
        tag.className = "tag-new";
        tag.textContent = card.tag;
        wrap.appendChild(tag);
      }

      if (editing) {
        const tools = document.createElement("div");
        tools.className = "card-tools";
        const editBtn = document.createElement("button");
        editBtn.textContent = "改";
        editBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openCardModal(card);
        });
        const delBtn = document.createElement("button");
        delBtn.textContent = "删";
        delBtn.addEventListener("mousedown", function (ev) { ev.stopPropagation(); });
        delBtn.addEventListener("touchstart", function (ev) { ev.stopPropagation(); });
        delBtn.addEventListener("click", async function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          const ok = await askConfirm("确定删除这张卡片吗？删除后点「保存全部」才会真正生效。", "删除卡片");
          if (!ok) return;
          const idx = data.cards.findIndex(function (c) { return c.id === card.id; });
          if (idx >= 0) data.cards.splice(idx, 1);
          render();
          showToast("已删除，记得点「保存全部」。");
        });
        tools.appendChild(editBtn);
        tools.appendChild(delBtn);
        wrap.appendChild(tools);

        wrap.addEventListener("dragstart", function () {
          dragId = card.id;
          wrap.classList.add("dragging");
        });
        wrap.addEventListener("dragend", function () { wrap.classList.remove("dragging"); });
        wrap.addEventListener("dragover", function (ev) { ev.preventDefault(); });
        wrap.addEventListener("drop", function (ev) {
          ev.preventDefault();
          if (!dragId || dragId === card.id) return;
          const from = data.cards.findIndex(function (c) { return c.id === dragId; });
          const to = data.cards.findIndex(function (c) { return c.id === card.id; });
          if (from < 0 || to < 0) return;
          const moved = data.cards.splice(from, 1)[0];
          data.cards.splice(to, 0, moved);
          dragId = null;
          render();
        });
      }

      grid.appendChild(wrap);
    });
  }

  function updateCounter() {
    el("counter").textContent = data.cards.length + "/" + data.cards.length;
  }

  document.title = "点击领取探花交流群美图";

  function render() {
    renderTitle();
    renderSidebar();
    renderGrid();
    updateCounter();
    // 图片组已优先加载；浏览器空闲时再把所有分类图片预热进缓存，
    // 这样切分类、点开任意一张大图都能秒开（已在缓存的会被浏览器自动去重）
    const warmAll = function () {
      data.cards.forEach(function (c) { warmImage(c.image); });
    };
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(warmAll);
    } else {
      setTimeout(warmAll, 800);
    }
  }

  function fillCategorySelect() {
    const sel = el("edit-category");
    sel.innerHTML = "";
    data.categories.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      sel.appendChild(opt);
    });
  }

  function openCardModal(card) {
    fillCategorySelect();
    editingCardId = card.id;
    chosenFile = null;
    el("edit-title").value = card.title || "";
    el("edit-tag").value = card.tag || "";
    el("edit-highlight").checked = !!card.highlight;
    el("edit-category").value = card.category;
    el("edit-image").value = "";
    chosenPreview = localPreview[card.id] || null;
    el("edit-preview").src = chosenPreview || card.image || "images/placeholder.svg";
    el("card-modal").hidden = false;
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error("读取图片失败")); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error("图片格式无法识别")); };
        img.onload = function () {
          const maxW = 900, maxH = 506;
          const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.82).split(",")[1]);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  // 所有写回请求经服务端代理，令牌与密码校验都在服务端完成
  async function workerCall(op, extra) {
    const url = WORKER_URL + (WORKER_URL.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ op: op, pwd: editPwd }, extra || {}))
      });
    } catch (e) {
      throw new Error("无法连接服务端代理，请检查网络或稍后重试");
    }
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch (e) { json = { ok: false, error: text }; }
    if (!res.ok || json.ok === false) throw new Error(json.error || ("服务端返回 " + res.status));
    return json;
  }

  async function putFile(relPath, base64Content, message) {
    const current = await workerCall("get", { path: relPath });
    const body = { path: relPath, content: base64Content, message: message };
    if (current && current.sha) body.sha = current.sha;
    return workerCall("put", body);
  }

  function setBusy(isBusy) {
    el("btn-save").disabled = isBusy;
    el("btn-save").textContent = isBusy ? "保存中..." : "保存全部";
  }

  async function saveAll() {
    setBusy(true);
    try {
      for (let i = 0; i < pendingImages.length; i++) {
        const item = pendingImages[i];
        showToast("正在上传图片 " + (i + 1) + "/" + pendingImages.length);
        await putFile(item.path, item.base64, "上传图片 " + item.path);
      }
      pendingImages = [];
      showToast("正在保存画廊内容...");
      await putFile("gallery.json", utf8ToBase64(JSON.stringify(data, null, 2)), "更新画廊内容");
      showToast("保存成功！约 1 分钟后刷新网页即可看到新内容。");
    } catch (e) {
      showToast("保存失败：" + e.message, true);
    } finally {
      setBusy(false);
    }
  }

  function toggleEdit() {
    if (editing) {
      editing = false;
      editUnlocked = false;
      editPwd = "";
      el("btn-edit").textContent = "改";
      el("toolbar").hidden = true;
      render();
      return;
    }
    if (!editUnlocked) {
      el("pwd-input").value = "";
      el("pwd-error").hidden = true;
      el("pwd-modal").hidden = false;
      setTimeout(function () { el("pwd-input").focus(); }, 50);
      return;
    }
    editing = true;
    el("btn-edit").textContent = "浏览模式";
    el("toolbar").hidden = false;
    render();
  }

  // 背景音乐：单曲循环、自动播放；滑块调音量（记忆），按钮切换静音
  function setupBgm() {
    const bgm = el("bgm");
    const btn = el("btn-bgm");
    const slider = el("vol-slider");
    if (!bgm || !btn) return;

    // 读取上次保存的音量（0~1），默认 0.6
    let volume = 0.6;
    try {
      const saved = parseFloat(localStorage.getItem("gallery-volume"));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) volume = saved;
    } catch (e) {}
    bgm.volume = volume;
    let muted = false;
    try { muted = localStorage.getItem("gallery-muted") === "1"; } catch (e) {}
    bgm.muted = muted;

    function updateIcon() {
      const effective = muted ? 0 : bgm.volume;
      btn.textContent = effective <= 0 ? "🔇" : (effective < 0.5 ? "🔉" : "🔊");
      btn.title = muted ? "开启背景音乐" : "关闭背景音乐";
    }

    if (slider) {
      slider.value = String(Math.round(volume * 100));
      slider.addEventListener("input", function () {
        const val = Math.max(0, Math.min(1, Number(slider.value) / 100));
        bgm.volume = val;
        try { localStorage.setItem("gallery-volume", String(val)); } catch (e) {}
        if (val > 0) {
          muted = false;
          bgm.muted = false;
          tryPlay();
        }
        updateIcon();
      });
      // 滑块点击不要触发页面首次交互的自动播放恢复逻辑
      slider.addEventListener("click", function (e) { e.stopPropagation(); });
    }
    updateIcon();

    let started = false, pendingSeek = null;
    function applySeek() {
      if (pendingSeek == null) return;
      try { bgm.currentTime = pendingSeek; } catch (e) {}
      pendingSeek = null;
    }
    bgm.addEventListener("loadedmetadata", applySeek);
    function tryPlay(seek) {
      // 音频改为首次交互才加载（2.3MB），避免首屏抢占图片带宽
      if (!started) {
        started = true;
        bgm.src = "images/bgm.m4a";
        bgm.load();
      }
      if (typeof seek === "number" && seek > 0) {
        pendingSeek = seek;
        if (bgm.readyState >= 1) applySeek();
      }
      const p = bgm.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    }
    // 浏览器禁止未经交互自动播放：首次点击/触摸后再加载并播放，
    // 这样首屏图片优先加载，手机打开更快
    const resume = function () {
      if (!muted) tryPlay();
      document.removeEventListener("click", resume);
      document.removeEventListener("touchstart", resume);
    };
    document.addEventListener("click", resume);
    document.addEventListener("touchstart", resume);
    // 从开始页点击进入：封面已在用户手势中启动并预热音频，
    // 这里立即加载并带上进度续播，无需再点一次
    try {
      if (sessionStorage.getItem("gallery-bgm-continue") === "1") {
        sessionStorage.removeItem("gallery-bgm-continue");
        const t = parseFloat(sessionStorage.getItem("gallery-bgm-time") || "0");
        sessionStorage.removeItem("gallery-bgm-time");
        // 保留 resume 作为兜底：万一浏览器在跳转后拦截自动播放，
        // 用户下一次点击仍能恢复声音
        if (!muted) tryPlay(isNaN(t) ? 0 : t);
      }
    } catch (e) {}
    // 页面从后台切回时继续播放
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !muted && started) tryPlay();
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      muted = !muted;
      bgm.muted = muted;
      try { localStorage.setItem("gallery-muted", muted ? "1" : "0"); } catch (err) {}
      updateIcon();
      if (!muted && bgm.volume > 0) tryPlay();
    });
  }

  function attachEvents() {
    setupBgm();
    el("btn-edit").addEventListener("click", toggleEdit);
    el("btn-exit").addEventListener("click", function () { if (editing) toggleEdit(); });
    el("btn-save").addEventListener("click", saveAll);

    el("lb-close").addEventListener("click", closeLightbox);
    el("lb-prev").addEventListener("click", function () { stepLightbox(-1); });
    el("lb-next").addEventListener("click", function () { stepLightbox(1); });
    el("lb-zoom").addEventListener("click", function () { toggleZoom(); });
    el("lightbox").addEventListener("click", function (e) {
      if (e.target === el("lightbox")) closeLightbox();
    });
    const lbImg = el("lb-img");
    lbImg.addEventListener("dblclick", function (e) {
      e.preventDefault();
      if (Date.now() - lbTouchZoomAt < 700) return;
      toggleZoom(e.clientX, e.clientY);
    });
    // 手机双击放大/还原
    lbImg.addEventListener("touchend", function (e) {
      if (e.touches.length) return;
      const now = Date.now();
      const t = e.changedTouches[0];
      if (now - lbLastTap < 320) {
        lbLastTap = 0;
        lbTouchZoomAt = now;
        e.preventDefault();
        toggleZoom(t.clientX, t.clientY);
      } else {
        lbLastTap = now;
      }
    }, { passive: false });
    // 放大后拖动平移查看细节
    lbImg.addEventListener("pointerdown", function (e) {
      if (lbZoom <= 1 || (e.pointerType === "touch" && e.isPrimary === false)) return;
      lbDragging = { x: e.clientX, y: e.clientY, px: lbPanX, py: lbPanY, id: e.pointerId };
      try { lbImg.setPointerCapture(e.pointerId); } catch (err) {}
    });
    lbImg.addEventListener("pointermove", function (e) {
      if (!lbDragging || lbDragging.id !== e.pointerId) return;
      lbPanX = lbDragging.px + (e.clientX - lbDragging.x);
      lbPanY = lbDragging.py + (e.clientY - lbDragging.y);
      applyZoom(false);
    });
    const endDrag = function () { lbDragging = null; };
    lbImg.addEventListener("pointerup", endDrag);
    lbImg.addEventListener("pointercancel", endDrag);
    document.addEventListener("keydown", function (e) {
      if (el("lightbox").hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepLightbox(-1);
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "+" || e.key === "=") { if (lbZoom <= 1) toggleZoom(); }
      else if (e.key === "-") { if (lbZoom > 1) resetZoom(); }
    });

    el("btn-edit-title").addEventListener("click", function () {
      el("site-title-input").value = data.title || "点击领取探花交流群美图";
      el("title-modal").hidden = false;
    });
    el("btn-title-cancel").addEventListener("click", function () { el("title-modal").hidden = true; });
    el("btn-title-save").addEventListener("click", function () {
      const value = el("site-title-input").value.trim();
      if (!value) { showToast("标题不能为空。", true); return; }
      data.title = value;
      el("title-modal").hidden = true;
      render();
      showToast("标题已修改，记得点「保存全部」。");
    });

    el("btn-add-cat").addEventListener("click", function () { openCatModal(null); });
    el("btn-cat-cancel").addEventListener("click", function () { el("cat-modal").hidden = true; });
    el("btn-cat-save").addEventListener("click", function () {
      const name = el("cat-name").value.trim();
      const sub = el("cat-sub").value.trim();
      if (!name) { showToast("分类名称不能为空。", true); return; }
      if (editingCatId) {
        const cat = data.categories.find(function (c) { return c.id === editingCatId; });
        if (cat) { cat.name = name; cat.sub = sub; }
      } else {
        const id = "cat" + Date.now().toString(36);
        data.categories.push({ id: id, name: name, sub: sub });
        currentCategory = id;
      }
      el("cat-modal").hidden = true;
      render();
      showToast("分类已更新，记得点「保存全部」。");
    });

    el("btn-add").addEventListener("click", function () {
      const card = {
        id: "c" + Date.now().toString(36),
        category: currentCategory,
        title: "点击「改」输入标题",
        image: "images/placeholder.svg",
        tag: "",
        highlight: false
      };
      data.cards.push(card);
      render();
      openCardModal(card);
    });

    // 清空空白：删除所有仍使用占位图的卡片（真正有图的不受影响）
    el("btn-clear-empty").addEventListener("click", async function () {
      const empties = data.cards.filter(function (c) {
        return !c.image || c.image.indexOf("placeholder") >= 0;
      });
      if (!empties.length) { showToast("没有空白占位卡片。"); return; }
      const ok = await askConfirm(
        "检测到 " + empties.length + " 张空白占位卡片，确定全部删除吗？\n已上传真实图片的卡片不会受影响。删除后点「保存全部」才生效。",
        "清空空白卡片"
      );
      if (!ok) return;
      const ids = empties.map(function (c) { return c.id; });
      data.cards = data.cards.filter(function (c) { return ids.indexOf(c.id) < 0; });
      render();
      showToast("已删除 " + ids.length + " 张空白卡片，记得点「保存全部」。");
    });

    // 自定义确认框按钮
    el("btn-confirm-cancel").addEventListener("click", function () { closeConfirm(false); });
    el("btn-confirm-ok").addEventListener("click", function () { closeConfirm(true); });

    async function submitPassword() {
      const val = el("pwd-input").value;
      if (!val) { el("pwd-error").hidden = false; return; }
      const btn = el("btn-pwd-ok");
      btn.disabled = true;
      btn.textContent = "验证中…";
      try {
        editPwd = val;
        await workerCall("check");
        editUnlocked = true;
        el("pwd-modal").hidden = true;
        el("pwd-error").hidden = true;
        editing = true;
        el("btn-edit").textContent = "退";
        el("toolbar").hidden = false;
        render();
        showToast("已解锁编辑模式。");
      } catch (e) {
        editPwd = "";
        el("pwd-error").textContent = e && e.message ? e.message : "密码错误，请重试。";
        el("pwd-error").hidden = false;
        el("pwd-input").value = "";
        el("pwd-input").focus();
      } finally {
        btn.disabled = false;
        btn.textContent = "确定";
      }
    }
    el("btn-pwd-ok").addEventListener("click", submitPassword);
    el("btn-pwd-cancel").addEventListener("click", function () { el("pwd-modal").hidden = true; });
    el("pwd-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") submitPassword();
    });

    el("btn-info").addEventListener("click", function () { el("info-modal").hidden = false; });
    el("btn-info-close").addEventListener("click", function () { el("info-modal").hidden = true; });

    el("edit-image").addEventListener("change", function (ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      chosenFile = file;
      const reader = new FileReader();
      reader.onload = function () {
        chosenPreview = reader.result;
        el("edit-preview").src = chosenPreview;
      };
      reader.readAsDataURL(file);
    });

    el("btn-card-cancel").addEventListener("click", function () { el("card-modal").hidden = true; });
    el("btn-card-save").addEventListener("click", async function () {
      const card = data.cards.find(function (c) { return c.id === editingCardId; });
      if (!card) return;
      card.title = el("edit-title").value.trim() || "未命名";
      card.tag = el("edit-tag").value;
      card.highlight = el("edit-highlight").checked;
      const newCat = el("edit-category").value;
      if (newCat) card.category = newCat;
      if (chosenFile) {
        try {
          const base64 = await compressImage(chosenFile);
          const path = "images/card-" + Date.now().toString(36) + ".jpg";
          pendingImages.push({ path: path, base64: base64 });
          card.image = path;
          localPreview[card.id] = "data:image/jpeg;base64," + base64;
        } catch (e) {
          showToast("图片处理失败：" + e.message, true);
          return;
        }
      }
      el("card-modal").hidden = true;
      render();
      showToast("已应用到这张卡片，记得点「保存全部」。");
    });
  }

  async function init() {
    // 第一步：立刻用本地缓存渲染，杜绝白屏（手机网络差时 fetch 可能挂起很久）
    const cached = readCache();
    if (cached) data = cached;
    if (!data.categories || !data.categories.length) data.categories = DEFAULT_DATA.categories;
    currentCategory = data.categories[0].id;
    attachEvents();
    render();

    // 第二步：后台拉最新数据，成功则刷新界面
    const fresh = await loadData(6000);
    if (fresh && JSON.stringify(fresh) !== JSON.stringify(data)) {
      data = fresh;
      if (!data.categories || !data.categories.length) data.categories = DEFAULT_DATA.categories;
      const stillExists = data.categories.some(function (c) { return c.id === currentCategory; });
      if (!stillExists) currentCategory = data.categories[0].id;
      render();
    }
  }

  init();
})();
