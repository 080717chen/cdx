/**
 * Cloudflare Worker —— 画廊后台安全代理
 *
 * 作用：
 *  1. 校验管理员密码（密钥 ADMIN_PASSWORD，只存在 Worker 里）
 *  2. 校验通过后签发短期令牌
 *  3. 用 GitHub 令牌（密钥 GITHUB_TOKEN）代写仓库文件
 *  前端 / 仓库里都不含任何密码或令牌。
 *
 * 需要的环境变量（在 Cloudflare 里配置为 Secrets）：
 *  - ADMIN_PASSWORD : 你自己设定的后台密码
 *  - GITHUB_TOKEN   : 有 repo 写权限的 GitHub Personal Access Token
 *  - GITHUB_REPO    : 仓库，格式 "用户名/仓库名"
 *  - GITHUB_BRANCH  : 分支，默认 main
 *  - SESSION_SECRET : 可选，用于签名；不填则用 ADMIN_PASSWORD 派生
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};
const SESSION_HOURS = 12;
const ALLOWED_PREFIXES = ['assets/cards/', ''];  // 只允许写卡片图和 config.js

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (request.method !== 'POST') return json({ error: 'method' }, 405);

    try {
      const body = await request.json();
      const action = body.action;

      if (action === 'login') return handleLogin(body, env);
      if (action === 'upload' || action === 'writeFile') return handleWrite(body, env);
      return json({ error: 'unknown action' }, 400);
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS }
  });
}

/* ---------- 登录：校验密码，签发令牌 ---------- */
async function handleLogin(body, env) {
  if (!env.ADMIN_PASSWORD) return json({ error: 'server_not_configured' }, 500);
  if (body.password !== env.ADMIN_PASSWORD) return json({ ok: false }, 200);
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  const sig = await hmac(env, String(exp));
  return json({ ok: true, token: exp + '.' + sig });
}

/* ---------- 校验令牌 ---------- */
async function verifyToken(token, env) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const exp = Number(parts[0]);
  if (!exp || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmac(env, String(exp));
  return parts[1] === expected;
}

async function hmac(env, data) {
  const key = env.SESSION_SECRET || (env.ADMIN_PASSWORD + '::gallery-session-salt');
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(data));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- 写文件到 GitHub ---------- */
async function handleWrite(body, env) {
  if (!(await verifyToken(body.token, env))) return json({ error: 'auth' }, 401);
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: 'server_not_configured' }, 500);

  const path = String(body.path || '');
  // 安全：禁止路径穿越，只允许 assets/cards/ 下的图片或根目录 config.js
  if (path.includes('..') || path.startsWith('/') ||
      !(path.startsWith('assets/cards/') || path === 'config.js')) {
    return json({ error: 'bad_path' }, 400);
  }

  const branch = env.GITHUB_BRANCH || 'main';
  const api = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${encodeURI(path)}`;
  const headers = {
    'Authorization': 'Bearer ' + env.GITHUB_TOKEN,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'gallery-admin'
  };

  // 先取现有 sha（更新文件必须带 sha）
  let sha = null;
  const cur = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers });
  if (cur.status === 200) {
    const j = await cur.json();
    sha = j.sha;
  } else if (cur.status !== 404) {
    const t = await cur.text();
    return json({ error: 'github_read_failed: ' + cur.status + ' ' + t.slice(0, 120) }, 500);
  }

  const payload = {
    message: String(body.message || 'update via admin').slice(0, 200),
    content: String(body.content || ''),
    branch
  };
  if (sha) payload.sha = sha;

  const put = await fetch(api, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!put.ok) {
    const t = await put.text();
    return json({ error: 'github_write_failed: ' + put.status + ' ' + t.slice(0, 160) }, 500);
  }
  return json({ ok: true });
}
