/**
 * ============================================================
 *  网站全部文字与内容配置（方案A：改这个文件即可改所有文字）
 * ============================================================
 *  游客页面和管理后台都读取这里的内容。
 *  你也可以在管理后台里可视化修改并保存，效果等同改本文件。
 */
window.SITE_CONFIG = {
  "site": {
    "name": "学院画廊",
    "code": "CODE 1117",
    "infoText": "这里收录了学院生活中的每一个精彩瞬间。点击任意图片可查看原图。",
    "closeText": "关闭"
  },
  "categories": [
    { "id": "story", "name": "故事结局", "en": "STORY ENDING", "desc": "记录每一次选择与相遇的最终章。", "icon": "film" },
    { "id": "daily", "name": "日常留影", "en": "DAILY PHOTO", "desc": "那些平凡却闪光的日常瞬间。", "icon": "photo" },
    { "id": "theme", "name": "主题曲", "en": "THEME SONG", "desc": "属于这段旅程的独特旋律。", "icon": "camera" }
  ],
  "cards": [
    { "image": "assets/cards/card-01.png", "title": "特殊结局：迈向明天", "category": "story", "featured": false },
    { "image": "assets/cards/card-02.png", "title": "相伴结局：焰火的温度", "category": "story", "featured": false },
    { "image": "assets/cards/card-03.png", "title": "相伴结局：自由的旅途", "category": "story", "featured": false },
    { "image": "assets/cards/card-04.png", "title": "专属结局：「真实」的世界", "category": "story", "featured": false },
    { "image": "assets/cards/card-05.png", "title": "隐藏结局：了不起的60U", "category": "story", "featured": false },
    { "image": "assets/cards/card-06.png", "title": "隐藏结局：学院偶像", "category": "story", "featured": false },
    { "image": "assets/cards/card-07.png", "title": "结局：人民教师", "category": "story", "featured": false },
    { "image": "assets/cards/card-08.png", "title": "结局：学术泰斗", "category": "story", "featured": true },
    { "image": "assets/cards/card-09.png", "title": "结局：投资战士", "category": "story", "featured": false },
    { "image": "assets/cards/card-10.png", "title": "结局：沉默的守护者", "category": "story", "featured": false },
    { "image": "assets/cards/card-11.png", "title": "结局：明日之星", "category": "story", "featured": false },
    { "image": "assets/cards/card-12.png", "title": "结局：毕业典礼", "category": "story", "featured": false },
    { "image": "assets/cards/card-02.png", "title": "午后图书馆", "category": "daily", "featured": false },
    { "image": "assets/cards/card-05.png", "title": "操场上的夕阳", "category": "daily", "featured": false },
    { "image": "assets/cards/card-09.png", "title": "雨天的走廊", "category": "daily", "featured": false },
    { "image": "assets/cards/card-03.png", "title": "启程的旋律", "category": "theme", "featured": false },
    { "image": "assets/cards/card-07.png", "title": "夏夜的回声", "category": "theme", "featured": false },
    { "image": "assets/cards/card-11.png", "title": "约定的尾声", "category": "theme", "featured": false }
  ],
  "footer": {
    "collectedLabel": "已收集：",
    "collected": "12/12",
    "serialLabel": "编号：",
    "serial": "1512282830"
  },
  "lightbox": {
    "prev": "上一张",
    "next": "下一张",
    "close": "关闭图片",
    "hint": "点击图片查看原图",
    "counterPrefix": "",
    "counterSuffix": ""
  },
  "admin": {
    "title": "管理后台",
    "subtitle": "请输入密码以管理图片与文字",
    "passwordLabel": "密码",
    "loginButton": "进入后台",
    "loginFailed": "密码错误，请重试",
    "logout": "退出登录",
    "tabImages": "图片管理",
    "tabTexts": "文字管理",
    "uploadTitle": "替换图片",
    "uploadHint": "选择一张卡片，上传新图片替换它（支持 JPG / PNG / WebP，最大 5MB）",
    "selectCard": "选择卡片",
    "chooseFile": "选择图片文件",
    "uploadButton": "上传到网站",
    "uploadSuccess": "上传成功！稍等片刻后刷新游客页面即可看到新图片。",
    "textsHint": "在这里修改所有文字，保存后游客页面刷新即可生效。",
    "saveButton": "保存文字修改",
    "saveSuccess": "保存成功！",
    "saving": "处理中…",
    "referrer": "返回游客页面"
  }
};
