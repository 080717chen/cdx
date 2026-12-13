(function () {
  "use strict";

  const DEFAULT_DATA = {
    categories: [
      { id: "story", name: "故事结局", sub: "ENDING ARCHIVE" },
      { id: "daily", name: "日常留影", sub: "DAILY MOMENTS" },
      { id: "song", name: "主题曲", sub: "THEME SONGS" }
    ],
    cards: [
      { id: "s01", category: "story", title: "特殊结局：迈向明天", image: "images/placeholder.svg", tag: "NEW", highlight: false },
      { id: "s02", category: "story", title: "相伴结局：焰火的温度", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s03", category: "story", title: "相伴结局：自由的旅途", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s04", category: "story", title: "专属结局：「真实」的世界", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s05", category: "story", title: "隐藏结局：了不起的eU0", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s06", category: "story", title: "隐藏结局：学院偶像", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s07", category: "story", title: "结局：人民教师", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s08", category: "story", title: "结局：学术泰斗", image: "images/placeholder.svg", tag: "", highlight: true },
      { id: "s09", category: "story", title: "结局：投资战士", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s10", category: "story", title: "结局：星夜同行", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s11", category: "story", title: "结局：晚霞与约定", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "s12", category: "story", title: "结局：归途", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "d01", category: "daily", title: "日常：午后的走廊", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "d02", category: "daily", title: "日常：社团活动室", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "m01", category: "song", title: "主题曲：启程的旋律", image: "images/placeholder.svg", tag: "", highlight: false },
      { id: "m02", category: "song", title: "主题曲：星空的回响", image: "images/placeholder.svg", tag: "", highlight: false }
    ]
  };

  let data = DEFAULT_DATA;
  let currentCategory = "story";
  let editing = false;
  let pendingImages = [];
  let editingCardId = null;
  let chosenFile = null;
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
      btn.addEventListener("click", function () {
        currentCategory = cat.id;
        render();
      });
      box.appendChild(btn);
    });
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
      img.src = card.image || "images/placeholder.svg";
      img.alt = card.title || "";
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
    renderSidebar();
    renderGrid();
    updateCounter();
  }

  function openCardModal(card) {
    editingCardId = card.id;
    chosenFile = null;
    el("edit-title").value = card.title || "";
    el("edit-tag").value = card.tag || "";
    el("edit-highlight").checked = !!card.highlight;
    el("edit-image").value = "";
    el("edit-preview").src = card.image || "images/placeholder.svg";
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

  async function putFile(path, base64Content, message) {
    let sha = null;
    try {
      const current = await apiRequest(path, "GET", null);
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
    return apiRequest(path, "PUT", body);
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
    el("btn-add").addEventListener("click", function () {
      const card = {
        id: "c" + Date.now().toString(36),
        category: currentCategory,
        title: "新卡片标题",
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
      el("cfg-owner").value = cfg.owner || "";
      el("cfg-repo").value = cfg.repo || "";
      el("cfg-branch").value = cfg.branch || "main";
      el("cfg-token").value = cfg.token || "";
      el("settings-modal").hidden = false;
    });
    el("btn-cfg-cancel").addEventListener("click", function () { el("settings-modal").hidden = true; });
    el("btn-cfg-save").addEventListener("click", function () {
      saveConfig({
        owner: el("cfg-owner").value.trim(),
        repo: el("cfg-repo").value.trim(),
        branch: el("cfg-branch").value,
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
      reader.onload = function () { el("edit-preview").src = reader.result; };
      reader.readAsDataURL(file);
    });

    el("btn-card-cancel").addEventListener("click", function () { el("card-modal").hidden = true; });
    el("btn-card-save").addEventListener("click", async function () {
      const card = data.cards.find(function (c) { return c.id === editingCardId; });
      if (!card) return;
      card.title = el("edit-title").value.trim() || "未命名";
      card.tag = el("edit-tag").value;
      card.highlight = el("edit-highlight").checked;
      if (chosenFile) {
        try {
          const base64 = await compressImage(chosenFile);
          const path = "images/card-" + Date.now().toString(36) + ".jpg";
          pendingImages.push({ path: path, base64: base64 });
          card.image = path;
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
