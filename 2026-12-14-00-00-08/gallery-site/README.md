# 学院画廊 · 从零开始的傻瓜式操作手册

这份文档假设你**完全没做过网页**，所有按钮名称都按 GitHub 中文/英文界面写出来了。照着点就行，不需要懂代码。

---

## 最终效果

你会得到一个网址，比如 `https://你的用户名.github.io/你的仓库名/`，打开就是类似你发的截图的画廊：左边三个分类，右边一排排图片卡片。你随时可以在网页里点「进入编辑模式」换图、改标题、加卡片，点保存后写回 GitHub 仓库，页面自动更新。

---

## 总流程（一共 6 步）

1. 建一个 GitHub 仓库
2. 把我生成的文件传上去
3. 开启 GitHub Pages（让仓库变成网页）
4. 申请一个 Token（网页写回仓库的钥匙）
5. 在网页里填一次设置
6. 开始编辑并保存

---

## 第 0 步：先确认你有一个 GitHub 账号

打开 https://github.com ，右上角能登录就说明有。没有就点 **Sign up** 注册一个，邮箱验证通过即可。

注册后记住你的**用户名**，就是头像旁边那串英文，比如 `zhangsan`。

---

## 第 1 步：建仓库（约 1 分钟）

1. 打开 https://github.com
2. 看页面**右上角**，有一个 **`+`** 号，点它
3. 在下拉菜单里点 **New repository**（新建仓库）
4. 页面上有几个要填的：
   - **Repository name**（仓库名）：填英文小写，例如 `my-gallery`。不要用中文、不要有空格。
   - **Description**（描述）：可以不填。
   - **Public / Private**：**选 Public（公开）**。⚠️ 免费账号的 GitHub Pages 不支持私有仓库，选 Private 后面网页开不起来。
   - **Initialize this repository with：** 勾上 **Add a README file**
   - 其他下拉框（Add .gitignore、Choose a license）都别动。
5. 点最下面的绿色按钮 **Create repository**。

现在你在仓库页面了。看浏览器地址栏：`github.com/你的用户名/你的仓库名`，这两个就是后面要填的**用户名**和**仓库名**。

---

## 第 2 步：把文件传上去（约 2 分钟）

我在你电脑上的文件夹是：

```
E:\2026-12-14-00-00-08\gallery-site\
```

里面这些东西要传上去：

```
index.html
style.css
app.js
gallery.json
README.md
images\placeholder.svg
```

**注意：传的是文件夹里面的内容，不要把 `gallery-site` 这个文件夹本身整个拖进去。** 如果整个拖进去，网址会变成 `.../gallery-site/`，也能用，但后面填写路径容易乱。

### 上传方法（网页拖拽，最简单）

1. 在刚建好的仓库页面，找一排按钮，点 **Add file** → **Upload files**
2. 打开 Windows 文件资源管理器，进入 `E:\2026-12-14-00-00-08\gallery-site`
3. 把里面的 `index.html`、`style.css`、`app.js`、`gallery.json`、`README.md` 和 `images` 文件夹**全部选中**，一起拖到网页上出现的虚线框里
4. 等进度条走完，页面底部会出现 **Commit changes** 绿色按钮，点它
5. 回到仓库首页，能看到 `index.html` 等文件就成功了

> 如果拖 `images` 文件夹时 GitHub 没反应，就先进 `images` 文件夹，只拖 `placeholder.svg` 这一个文件；然后回到仓库，点 **Add file → Create new file**，文件名填 `images/placeholder.svg`，把文件内容粘进去。一般直接拖文件夹是支持的。

### 找不到 Add file 按钮时

先确认地址栏：必须是 `github.com/你的用户名/仓库名`，结尾不能是 `/settings` 或 `/pages`。如果多了后缀，点页面左上角的仓库名回到首页。

然后试这三种办法，任意一个都行：

- **办法 A（最推荐）**：直接把文件从资源管理器拖到网页的文件列表区域，GitHub 会自动进入上传界面，不用找任何按钮。
- **办法 B**：在地址栏直接输入 `https://github.com/你的用户名/仓库名/upload/main` 后回车，会直接打开上传页（分支是 `master` 就把末尾的 `main` 换成 `master`）。
- **办法 C**：文件列表上方那行，左边是 `main` 分支下拉框，右边就是绿色 **Add file** 按钮（中文界面叫「添加文件」）。如果只看到 **Create new file** 一个按钮，点它旁边的小三角展开菜单，里面就是 **Upload files**（「上传文件」）。如果按钮显示成 `+`，点 `+` 也是同一个菜单。

---

## 第 3 步：开启 GitHub Pages（让仓库变成真网页）

1. 在仓库页面顶部找到 **Settings**（设置）标签，点它
   - 如果是中文界面就是「设置」
2. 左侧菜单往下滑，找到 **Pages**，点它
3. 页面中段有一块 **Build and deployment**
4. **Source** 那里默认是 **Deploy from a branch**，保持它
5. 下面出现 **Branch** 区域：
   - 第一个下拉框选 **main**（如果你的仓库是老仓库，可能是 `master`）
   - 第二个下拉框选 **/(root)**
6. 点 **Save**
7. 上面会出现一行绿色提示，说明网站正在生成。**等 1～2 分钟**再刷新这个页面，会显示你的网址：

```
https://你的用户名.github.io/你的仓库名/
```

8. 复制这个网址，新标签页打开。应该能看到画廊页面，12 张占位图。

> 如果打开显示 404：多半是还没部署完，等 2 分钟再试；或者第 1 步选了 Private 仓库。

---

## 第 4 步：申请 Token（关键一步，约 2 分钟）

Token 相当于一把钥匙，网页靠它把修改写回你的仓库。**它等于你的密码，不要发给任何人。**

1. 打开 GitHub 网站，点**右上角你的头像**
2. 点 **Settings**（设置）
3. 左侧菜单滑到最下面，点 **Developer settings**（开发者设置）
   - 快捷地址：https://github.com/settings/developers
4. 左侧点 **Personal access tokens** → **Fine-grained tokens**
5. 点右上角 **Generate new token** → **Generate new token (fine-grained)**
6. 填写：
   - **Token name**：填 `gallery-edit`（随便起，方便认）
   - **Expiration**：选 **90 days**（90 天，到期再重新申请一个）
   - **Description**：可以不填
7. **Repository access**：选 **Only select repositories**，然后在下拉框里选中你刚建的 `my-gallery`
8. 往下找到 **Permissions** → **Repository permissions**，展开后找到 **Contents**，右边下拉框选 **Read and write**（读写）
   - 其他权限全都保持 **No access**，不要乱开
9. 拉到最底，点 **Generate token**
10. 页面会显示一串以 `github_pat_` 开头的字符。**立刻点旁边的复制按钮**，粘贴到记事本里临时保存。
    - 这个字符串只显示这一次，离开页面就再也看不到了。
    - 如果不小心丢了，回来重新生成一个即可。

---

## 第 5 步：在网页里填一次设置

1. 打开你的画廊网址 `https://你的用户名.github.io/你的仓库名/`
2. 点右上角那个写着 **「设」** 的小圆按钮
3. 逐个填：
   - **用户名（owner）**：你的 GitHub 用户名
   - **仓库名（repo）**：`my-gallery`
   - **分支名**：`main`（第 3 步选的是 master 就填 master）
   - **访问令牌（Token）**：粘贴第 4 步复制的那串 `github_pat_...`
4. 点 **保存设置**

这些信息只存在**这个浏览器**里，不会写进仓库文件。换电脑或换浏览器要重新填一次。

---

## 第 6 步：开始编辑（以后每天就干这个）

1. 点右上角 **进入编辑模式**
2. 每张卡片左上角会出现两个小按钮：
   - **改**：弹出编辑框，可以改标题、换图片、打 NEW 角标、设黄色高亮
   - **删**：删除这张卡片
3. 在编辑模式下，还可以**直接按住卡片拖动**来排序
4. 想加新卡片，点下方工具栏的 **＋ 新增卡片**
5. 所有修改做完，必须点下方 **保存全部**
   - 程序先把新图片传上仓库，再把卡片数据写回 `gallery.json`
   - 看到「保存成功」的提示才算完
6. **等 1 分钟左右**，按 `Ctrl + F5` 强制刷新网页，新内容就出现了

> 我给你准备的是占位图和示例标题，你第一件事就是把 12 张卡片挨个点「改」换成自己的图片和文字。

---

## 常见问题

**Q：点保存提示「GitHub 返回 401 / Bad credentials」**
Token 复制漏了字符，或者已经过期。回第 4 步重新生成，再到「设」里替换。

**Q：提示「GitHub 返回 404」**
用户名、仓库名或分支名写错了。去仓库首页看地址栏，逐字对照。也可能是 Token 没授权这个仓库。

**Q：提示「GitHub 返回 403」**
第 4 步第 8 小步的 **Contents** 没选 **Read and write**；或者这是组织仓库，Token 还需要组织管理员审批。

**Q：保存成功但网页没变化**
GitHub Pages 部署有延迟，等 1～2 分钟再 `Ctrl + F5`。同时去仓库看看 `gallery.json` 的提交记录有没有新增。

**Q：保存后只显示「GitHub Pages source saved」，没有网址**
这只是设置保存成功，网站还没构建好。按这个顺序查：
1. 在 Pages 页面按 F5 刷新，看页面最上方的 GitHub Pages 区域：出现 `Your site is live at ...` 或 `Your site is ready to be published at ...` 就说明成功了；显示转圈或 `Building` 就再等 5～10 分钟。第一次构建经常超过 2 分钟。
2. 仓库 Settings → General → 最底下 Danger Zone，确认 visibility 是 Public。免费账号的私有仓库不会生成网站。
3. 回仓库首页确认能看到 `index.html`。如果当初拖的是整个 `gallery-site` 文件夹，它会在子目录里，网址要加 `/gallery-site/`。
4. 点仓库顶部的 Actions，看 `pages build and deployment` 有没有红色失败记录。
5. 回 Pages 设置确认分支选的是 `main`（或 `master`）和 `/(root)`，再点一次 Save。

**Q：网址打开了，但页面只显示仓库名（比如一个大大的 `cdx`）**
这是 GitHub 用 README 自动生成的默认页面，说明**我给的文件根本没有上传到仓库**。去仓库首页看文件列表，只有 `README.md` 就是这种情况。
最简单的补救：直接在浏览器打开这个上传页（把用户名和仓库名换成你自己的）：
`https://github.com/你的用户名/你的仓库名/upload/main`
然后把 `gallery-site` 文件夹里的 `index.html`、`style.css`、`app.js`、`gallery.json`、`README.md` 和 `images` 文件夹全选拖进去，`Commit changes` 后等 1～2 分钟刷新网址。

**Q：网页打开是 404**
第 3 步没做完，或者仓库是 Private。免费账号请用 Public 仓库。

**Q：图片上传失败**
换一张 JPG 或 PNG 格式的小图试试。程序会自动压缩到 900×506，但源文件不能是损坏的。

**Q：想恢复之前的样子**
每次保存都是一次 git 提交。去仓库点 **Commits**，找到旧提交，点 **Browse files** 查看，或者用 **Revert** 撤销。

**Q：想在没有网的情况下本地看**
双击 `index.html` 也能看（会显示内置示例数据），但编辑和保存必须在网页版进行。

---

## 安全提醒

- Token 就是密码，**不要发到群里、不要截图给别人、不要写进代码文件**。
- 它只存在你当前浏览器的 localStorage 里，别人打开你的网站是看不到它的。
-  Token 到期后去 GitHub 重新生成一个，再在网页「设」里更新。
- 如果以后要很多人都能编辑，别把 Token 发给别人，那时应该改做 GitHub OAuth 登录 + 一个小后端。

---

## 文件都是干什么的（不用改，了解即可）

| 文件 | 作用 |
|---|---|
| `index.html` | 网页骨架，标题栏、侧边栏、卡片区、弹窗 |
| `style.css` | 外观：蓝色背景、卡片样式、手机适配 |
| `app.js` | 逻辑：读取 `gallery.json`、渲染、编辑、调 GitHub API 保存 |
| `gallery.json` | **你真正要改的数据**：分类和每张卡片的标题、图片路径 |
| `images/placeholder.svg` | 占位图，编辑时会被你上传的新图替换 |
