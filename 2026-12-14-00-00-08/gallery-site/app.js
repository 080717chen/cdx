(function () {
  "use strict";

  const DEFAULT_DATA = {
    categories: [
      { id: "story", name: "故事结局", sub: "ENDING ARCHIVE" },
      { id: "daily", name: "日常留影", sub: "DAILY MOMENTS" },
      { id: "song", name: "主题曲", sub: "THEME SONGS" }
    ],
    cards: []
  };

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

  function pathPrefix() {
    const p = (loadConfig().path || "").trim();
    if (!p) return "";
    return p.replace(/^\/+/, "").replace(/\/+$/, "") + "/";
  }

  function showToast(msg, isError) {
    const t = el("toast");
    t.textContent = msg;
    t.style.background = isError ? "#9c2438" : "#17324a";
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, isError ? 8000 : 4000);
  }

  async function loadData() {
    try {
      const res = await fetch("gallery.json?t=" + Date.now(), { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.cards)) return json;
      }
    } catch (e) {
      /* 本地直接双击打开时会失败，使用内存数据 */
    }
    return DEFAULT_DATA;
  }

  function currentCards() {
    return data.cards.filter(function (c) { return c.category === currentCategory; });
  }

  function renderTitle() {
    el("site-title").textContent = data.title || "学院画廊";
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

  function removeCategory(cat) {
    if (data.categories.length <= 1) {
      showToast("至少保留一个分类。", true);
      return;
    }
    const count = data.cards.filter(function (c) { return c.category === cat.id; }).length;
    if (!confirm("确定删除分类「" + cat.name + "」吗？\n该分类下的 " + count + " 张卡片会一起删除。删除后点「保存全部」才生效。")) return;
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

  function renderGrid() {
    const grid = el("grid");
    grid.innerHTML = "";
    const cards = currentCards();
    cards.forEach(function (card) {
      const wrap = document.createElement("div");
      wrap.className = "card" + (card.highlight ? " highlight" : "") + (editing ? " editing" : "");
      wrap.draggable = editing;

      const img = document.createElement("img");
      img.className = "card-img";
      const preview = localPreview[card.id];
      img.src = preview || card.image || "images/placeholder.svg";
      img.alt = card.title || "";
      img.onerror = function () {
        if (!img.dataset.fallback) {
          img.dataset.fallback = "1";
          img.src = "images/placeholder.svg";
        }
      };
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
        delBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (!confirm("确定删除这张卡片吗？保存后才会真正生效。")) return;
          const idx = data.cards.findIndex(function (c) { return c.id === card.id; });
          if (idx >= 0) data.cards.splice(idx, 1);
          render();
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

  function render() {
    renderTitle();
    renderSidebar();
    renderGrid();
    updateCounter();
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

  function apiHeaders(withBody) {
    const cfg = loadConfig();
    const headers = {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + (cfg.token || ""),
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (withBody) headers["Content-Type"] = "application/json";
    return headers;
  }

  async function apiRequest(path, method, body) {
    const cfg = loadConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      throw new Error("请点右上角「设」填写用户名、仓库名和 Token");
    }
    const url = "https://api.github.com/repos/" + cfg.owner + "/" + cfg.repo + "/contents/" + path;
    const res = await fetch(url, {
      method: method || "GET",
      headers: apiHeaders(!!body),
      body: body ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch (e) { json = { message: text }; }
    if (!res.ok) throw new Error("GitHub 返回 " + res.status + "：" + (json.message || "请求失败"));
    return json;
  }

  async function putFile(relPath, base64Content, message) {
    const fullPath = pathPrefix() + relPath;
    let sha = null;
    try {
      const current = await apiRequest(fullPath, "GET", null);
      sha = current.sha;
    } catch (e) {
      if (e.message.indexOf("404") < 0) throw e;
    }
    const cfg = loadConfig();
    const body = {
      message: message,
      content: base64Content,
      branch: cfg.branch || "main"
    };
    if (sha) body.sha = sha;
    return apiRequest(fullPath, "PUT", body);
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
    editing = !editing;
    el("btn-edit").textContent = editing ? "浏览模式" : "进入编辑模式";
    el("toolbar").hidden = !editing;
    render();
  }

  function attachEvents() {
    el("btn-edit").addEventListener("click", toggleEdit);
    el("btn-exit").addEventListener("click", function () { if (editing) toggleEdit(); });
    el("btn-save").addEventListener("click", saveAll);

    el("btn-edit-title").addEventListener("click", function () {
      el("site-title-input").value = data.title || "学院画廊";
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

    el("btn-settings").addEventListener("click", function () {
      const cfg = loadConfig();
      el("cfg-owner").value = "080717chen";
      el("cfg-repo").value = "cdx";
      el("cfg-branch").value = "main";
      el("cfg-path").value = "2026-12-14-00-00-08/gallery-site/";
      el("cfg-token").value = cfg.token || "";
      el("settings-modal").hidden = false;
    });
    el("btn-cfg-cancel").addEventListener("click", function () { el("settings-modal").hidden = true; });
    el("btn-cfg-test").addEventListener("click", async function () {
      const token = el("cfg-token").value.trim();
      if (!token) { showToast("请先粘贴 Token 再测试。", true); return; }
      const btn = el("btn-cfg-test");
      btn.disabled = true; btn.textContent = "测试中...";
      try {
        const res = await fetch("https://api.github.com/repos/080717chen/cdx", {
          headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + token }
        });
        if (res.ok) {
          showToast("连接成功！令牌有效，点「保存设置」后即可编辑保存。");
        } else {
          let msg = "";
          try { msg = (await res.json()).message; } catch (e) {}
          showToast("连接失败（" + res.status + "）：" + (msg || "令牌无效或未授权 cdx 仓库"), true);
        }
      } catch (e) {
        showToast("测试失败：" + e.message, true);
      } finally {
        btn.disabled = false; btn.textContent = "测试连接";
      }
    });
    el("btn-cfg-clear-token").addEventListener("click", function () {
      el("cfg-token").value = "";
      saveConfig(Object.assign(loadConfig(), { token: "" }));
      el("cfg-token").focus();
      showToast("已清空 Token，请粘贴新的后点「保存设置」。");
    });
    el("btn-cfg-save").addEventListener("click", function () {
      saveConfig({
        owner: el("cfg-owner").value.trim(),
        repo: el("cfg-repo").value.trim(),
        branch: el("cfg-branch").value,
        path: el("cfg-path").value.trim(),
        token: el("cfg-token").value.trim()
      });
      el("settings-modal").hidden = true;
      showToast("设置已保存在本浏览器。");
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
    data = await loadData();
    if (!data.categories || !data.categories.length) data.categories = DEFAULT_DATA.categories;
    currentCategory = data.categories[0].id;
    attachEvents();
    render();
  }

  init();
})();
