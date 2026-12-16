/* ===== 管理后台逻辑：登录 + 上传图片 + 保存文字 =====
 * 所有写操作都发往 Cloudflare Worker，前端不保存任何密码 / 令牌。
 */
(function () {
  const cfg = window.SITE_CONFIG || {};
  const admin = cfg.admin || {};

  // Worker 地址：可在 config.js 的 admin.workerUrl 里写死；否则首次使用时让你输入并记住。
  let WORKER_URL = admin.workerUrl || localStorage.getItem('gallery_worker_url') || '';
  const TOKEN_KEY = 'gallery_session_token';

  const $ = id => document.getElementById(id);
  const loginView = $('loginView'), panelView = $('panelView');
  const loginMsg = $('loginMsg'), uploadMsg = $('uploadMsg'), saveMsg = $('saveMsg');

  // 应用后台文案（来自 config，全部可改）
  $('loginTitle').textContent = admin.title || '管理后台';
  $('loginSubtitle').textContent = admin.subtitle || '请输入密码';
  $('pwdLabel').textContent = admin.passwordLabel || '密码';
  $('loginBtn').textContent = admin.loginButton || '进入后台';
  $('panelTitle').textContent = admin.title || '管理后台';
  $('backLink').textContent = admin.referrer || '返回游客页面';
  $('tabImages').textContent = admin.tabImages || '图片管理';
  $('tabTexts').textContent = admin.tabTexts || '文字管理';
  $('uploadHint').textContent = admin.uploadHint || '';
  $('selectLabel').textContent = admin.selectCard || '选择卡片';
  $('chooseLabel').textContent = admin.chooseFile || '选择图片文件';
  $('uploadBtn').textContent = admin.uploadButton || '上传到网站';
  $('textsHint').textContent = admin.textsHint || '';
  $('saveBtn').textContent = admin.saveButton || '保存文字修改';

  function showMsg(el, text, ok) {
    el.textContent = text;
    el.className = 'msg ' + (ok ? 'ok' : 'err');
  }

  function ensureWorkerUrl() {
    if (WORKER_URL) return true;
    const url = prompt('请输入你的 Cloudflare Worker 地址（形如 https://xxx.workers.dev）：', '');
    if (!url) return false;
    WORKER_URL = url.replace(/\/$/, '');
    localStorage.setItem('gallery_worker_url', WORKER_URL);
    return true;
  }

  async function api(body) {
    const res = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return await res.json();
  }

  /* ---------- 登录 ---------- */
  $('loginBtn').addEventListener('click', async () => {
    if (!ensureWorkerUrl()) return;
    const password = $('passwordInput').value;
    $('loginBtn').disabled = true;
    try {
      const data = await api({ action: 'login', password });
      if (data.ok && data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        showPanel();
      } else {
        showMsg(loginMsg, admin.loginFailed || '密码错误，请重试', false);
      }
    } catch (e) {
      showMsg(loginMsg, '无法连接服务器：' + e.message, false);
    } finally {
      $('loginBtn').disabled = false;
    }
  });

  function token() { return localStorage.getItem(TOKEN_KEY) || ''; }

  function showPanel() {
    loginView.classList.add('hidden');
    panelView.classList.remove('hidden');
    buildCardSelect();
    loadConfigText();
  }

  // 若已有会话令牌，直接进后台
  if (token()) showPanel();

  $('logoutLink').addEventListener('click', e => {
    e.preventDefault();
    localStorage.removeItem(TOKEN_KEY);
    panelView.classList.add('hidden');
    loginView.classList.remove('hidden');
  });

  /* ---------- Tab 切换 ---------- */
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const isImages = tab.dataset.tab === 'images';
      $('pane-images').classList.toggle('hidden', !isImages);
      $('pane-texts').classList.toggle('hidden', isImages);
    });
  });

  /* ---------- 卡片下拉 ---------- */
  function buildCardSelect() {
    const sel = $('cardSelect');
    sel.innerHTML = '';
    (cfg.cards || []).forEach((c, i) => {
      const opt = document.createElement('option');
      opt.value = c.image;
      opt.textContent = (i + 1) + '. ' + c.title;
      sel.appendChild(opt);
    });
  }

  /* ---------- 图片上传 ---------- */
  $('uploadBtn').addEventListener('click', async () => {
    const path = $('cardSelect').value;
    const file = $('fileInput').files[0];
    if (!path || !file) { showMsg(uploadMsg, '请先选择卡片和图片文件', false); return; }
    if (file.size > 5 * 1024 * 1024) { showMsg(uploadMsg, '图片超过 5MB', false); return; }
    $('uploadBtn').disabled = true;
    showMsg(uploadMsg, admin.saving || '处理中…', true);
    try {
      const dataUrl = await readAsDataURL(file);
      const base64 = dataUrl.split(',')[1];
      const res = await api({
        action: 'upload', token: token(), path: path,
        content: base64, contentType: file.type,
        message: '更新图片: ' + path
      });
      if (res.ok) showMsg(uploadMsg, admin.uploadSuccess || '上传成功！', true);
      else if (res.error === 'auth') { localStorage.removeItem(TOKEN_KEY); showMsg(uploadMsg, '登录已过期，请重新登录', false); }
      else showMsg(uploadMsg, '上传失败：' + (res.error || '未知错误'), false);
    } catch (e) {
      showMsg(uploadMsg, '上传失败：' + e.message, false);
    } finally {
      $('uploadBtn').disabled = false;
    }
  });

  function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  /* ---------- 文字保存 ---------- */
  async function loadConfigText() {
    try {
      const res = await fetch('config.js?t=' + Date.now());
      const text = await res.text();
      $('configText').value = text;
    } catch (e) {
      $('configText').value = '// 无法读取 config.js';
    }
  }

  $('saveBtn').addEventListener('click', async () => {
    const content = $('configText').value;
    $('saveBtn').disabled = true;
    showMsg(saveMsg, admin.saving || '处理中…', true);
    try {
      const res = await api({ action: 'writeFile', token: token(), path: 'config.js', content: content, message: '更新网站文字配置' });
      if (res.ok) showMsg(saveMsg, admin.saveSuccess || '保存成功！', true);
      else if (res.error === 'auth') { localStorage.removeItem(TOKEN_KEY); showMsg(saveMsg, '登录已过期，请重新登录', false); }
      else showMsg(saveMsg, '保存失败：' + (res.error || '未知错误'), false);
    } catch (e) {
      showMsg(saveMsg, '保存失败：' + e.message, false);
    } finally {
      $('saveBtn').disabled = false;
    }
  });
})();
