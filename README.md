# 学院画廊网站（GitHub Pages + Cloudflare Worker）

一个还原「学院画廊」UI 的静态网站。游客可以浏览、点击图片放大看原图；只有你能通过密码在后台替换图片、修改文字。

---

## 一、这个网站怎么工作的

- **网站本身**：纯静态文件（HTML / CSS / JS），托管在 **GitHub Pages**，免费、全球可访问。
- **所有文字**：集中在 `config.js`，改这个文件就能改全部文字；也可以在后台「文字管理」里可视化修改。
- **图片**：放在 `assets/cards/`，后台上传会经 Cloudflare Worker 写回 GitHub 仓库。
- **密码保护**：密码和 GitHub 令牌只存在 **Cloudflare Worker 的环境变量**里，网站代码里没有任何秘密。游客看到的源码里找不到密码和令牌。

---

## 二、文件说明

| 文件 | 作用 |
|------|------|
| `index.html` | 游客看到的主页 |
| `styles.css` | 样式 |
| `app.js` | 游客页面交互（分类切换、图片灯箱放大） |
| `config.js` | **所有文字和卡片配置都在这里** |
| `admin.html` / `admin.js` | 后台管理页面（密码登录） |
| `worker/index.js` | Cloudflare Worker 代码（安全代理） |
| `assets/cards/*.png` | 卡片图片 |

---

## 三、部署步骤

### 第 1 步：把网站传到 GitHub 仓库

把本目录的所有文件上传到你的仓库（WorkBuddy 已连接 GitHub，可让我直接推送，或你手动上传）。

### 第 2 步：开启 GitHub Pages

1. 打开仓库 → **Settings** → 左侧 **Pages**
2. **Build and deployment** → Source 选择 **Deploy from a branch**
3. Branch 选 `main`，目录选 `/ (root)` → **Save**
4. 等待部署完成后，你会得到访问地址：`https://你的用户名.github.io/仓库名/`

> 如果仓库不是根目录而是子目录，需要在 Settings 里把站点生成路径选对，或告诉我调整。

### 第 3 步：创建 GitHub 令牌（给 Worker 写文件用）

1. GitHub 右上角头像 → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. **Generate new token (classic)**
3. 勾选权限：`repo` 全部（或只勾 `repo:status` + `public_repo`，私有仓库需要完整 `repo`）
4. 生成后**复制保存好令牌**（只显示一次）

### 第 4 步：部署 Cloudflare Worker

1. 注册并登录 [Cloudflare](https://dash.cloudflare.com/)（免费）
2. 左侧 **Workers & Pages** → **Create** → **Worker** → 起个名字（如 `gallery-admin`）→ **Deploy**
3. 部署后点 **Edit code**，把 `worker/index.js` 的全部内容粘贴进去，覆盖默认代码 → **Deploy**
4. 回到 Worker 页面 → **Settings** → **Variables** → 添加以下环境变量（选 **Secret** 类型）：

   | 变量名 | 值 |
   |--------|-----|
   | `ADMIN_PASSWORD` | 你自己设定的后台密码 |
   | `GITHUB_TOKEN` | 第 3 步生成的令牌 |
   | `GITHUB_REPO` | `你的用户名/仓库名` |
   | `GITHUB_BRANCH` | `main`（默认） |

5. 记下 Worker 的访问地址，形如 `https://gallery-admin.你的子域名.workers.dev`

### 第 5 步：连起来

打开后台页面 `https://你的用户名.github.io/仓库名/admin.html`：

- 首次进入会让你填写 Worker 地址（第 4 步记下的），填一次即可记住。
- 输入你设的密码登录。
- 现在可以：
  - **图片管理**：选一张卡片 → 选图片 → 上传（会写回 GitHub，稍等几十秒刷新主页即可看到）
  - **文字管理**：直接编辑全部文字 → 保存

> 也可以把 Worker 地址写进 `config.js` 的 `admin.workerUrl`，这样访问者首次进入时就不用手动填了。

---

## 四、怎么改文字（两种方式）

**方式 A：改配置文件**
打开 `config.js`，里面的文字都可以直接改。比如：

```js
"name": "学院画廊",              // 左上角标题
"cards": [
  { "title": "特殊结局：迈向明天", ... }   // 卡片标题
]
```

改完上传到 GitHub，等部署完成刷新页面即可。

**方式 B：后台改（推荐）**
进 `admin.html` → 「文字管理」→ 直接改 → 保存。

---

## 五、安全说明

- 游客**看不到**任何密码或令牌：它们只存在于 Cloudflare Worker 的 Secret 环境变量里。
- 游客可以正常查看网站源码、点击图片放大；但他们无法调用写接口，因为写接口需要有效令牌，而令牌由 Worker 用密码签发。
- 会话令牌有效期 12 小时，过期需重新登录。
- 建议 `ADMIN_PASSWORD` 设得复杂一些。

---

## 六、常见问题

**上传后图片没变化？**
GitHub Pages 部署有缓存，通常等 30 秒～2 分钟，然后强制刷新（Ctrl+F5）。

**后台提示"无法连接服务器"？**
检查 Worker 地址和 Worker 是否正常运行；确认 Cloudflare 里 4 个 Secret 都填了。

**上传失败 401？**
令牌无效或权限不够，重新生成一个勾选 `repo` 权限的令牌更新到 Worker。

**想换卡片图片以外的文字？**
`config.js` 里 `footer`、`categories`、`lightbox` 等所有字段都能改，后台文字管理里也都能编辑。
