# Longer MC 服务器官网

Longer MC 的官方网站源码，用于展示服务器信息与玩家引导。

- **网站地址**：https://mc.longer.xin/
- **服务器地址**：`play.mc.longer.xin`
- **当前版本**：Java 版 1.21.11 原版生存服（后续考虑加入起床战争、空岛战争等小游戏）

## 功能

- 顶部非营利声明公告条（金色像素棋盘纹理，可跳转完整声明）
- 首页主视觉场景化（等距草方块上橡树与小猫、漂浮钻石/金/煤矿石方块、三层像素云、星空闪烁、山丘剪影上的像素树与闪烁火把）
- 服务器状态实时显示（在线状态、在线人数、玩家列表）
- 一键复制服务器地址
- 生存服特色介绍（bento 卡片带主题色条与像素水印装饰：草方块场景 / 像素小屋 / 玩家头像堆 / 信号强度条，QUICK JOIN 附三步入服提示）
- 服务器介绍（领地保护、多世界、跨版本、AuthMe、EssentialsX、经济、箱子商店、皮肤等 8 项插件一览）
- 服务器基本规则（5 条，每条配像素图标与类别标签，红石主题）
- 非营利声明（SimpFun 公益服说明、承诺期限至 2027 年 10 月，金色编号徽章 + 角括号面板）
- 小游戏预告（起床战争 / 空岛战争插画场景化：TNT 与爆炸粒子、双岛木桥与瀑布宝箱、下界传送门黑曜石纹理与紫光池；附 ROADMAP 进度条、优先级徽章与玩法提案引导）
- 加入教程（四步引导，每步配像素图标与幽灵编号，含首次进服 AuthMe 注册说明）
- 适配手机端（底部 MC 物品栏快捷导航），纯静态无依赖
- 主站入口（导航栏「主站」按钮、页脚主站卡片，指向 www.longer.xin）
- 社区入口（加入区「QQ 群 / Discord」卡片：群号一键复制 + 加群 / Discord 跳转；页脚同步展示群号与 Discord 邀请链接）
- 白名单系统（`/whitelist`）：在线申请、状态自助查询、信息修改申请；`/admin/whitelist` 为人工审核后台
  - 邮箱六位数验证码 + Cloudflare Turnstile 人机验证（均服务端校验）
  - 审核通过只代表系统记录通过，原版白名单由管理员手动执行，另有「已人工加入原版白名单」标记
  - 详见 [DEPLOY.md](DEPLOY.md)

## 随机 Hero 与可嵌入推荐卡

- 首页 Hero 与可嵌入推荐卡 `/embed/` 每次打开都会随机抽一张，**共用同一份配置**
  `js/heroes.js` 的 `window.LMC_HEROES` 数组：
  `landscape`（横屏图）、`portrait`（竖屏图）、`title` / `subtitle`（与图配套的两行文字）。
  加图时把图片放进 `assets/images/backgrounds/hero/`，再往数组里加一项，两处同时生效；
  目前只有横屏图，`portrait` 填和 `landscape` 相同的路径即可。
  横竖屏切换由各自页面里的 `@media (orientation: portrait)` 按方向自动完成。
- 服务器推荐卡是独立页面 `https://mc.longer.xin/embed/`，任何网站都能直接 iframe 嵌入，
  样式、复制按钮、实时状态都自带，嵌入方不用写 CSS。
  **卡片直接复用站点自己的 `css/style.css` 与 `js/hero.js` / `js/status.js` / `js/main.js`**，
  不再维护第二套设计：站点改样式，卡片跟着变；卡片里只有「iframe 场景收敛」（紧凑留白、超宽自适应）
  和高度上报这两段专属代码。中文版同样有 `/zh-CN/embed/`：

  ```html
  <iframe src="https://mc.longer.xin/embed/" title="LongerMC 服务器推荐"
          width="100%" height="720" style="border:0" loading="lazy"></iframe>
  ```

  嵌入页会通过 `postMessage` 上报自身高度（消息 `{type:'lmc-embed-height', height:数字}`），
  父页面监听后设置 iframe 高度即可做到完全自适应。


## 目录结构

```
src/templates/        页面模板（唯一可手改的 HTML；根目录 HTML 都是生成产物）
i18n/en.json          英文文案（默认语言，占站点根路径）
i18n/zh-CN.json       简体中文文案（/zh-CN/ 前缀）
tools/i18n-build.mjs  零依赖生成器：模板 + 语言包 → 全部静态页面 / feed / sitemap
index.html            首页（生成产物；含全部 SVG 图标 symbol）
404.html              404 页（生成产物；自带精简版图标 symbol）
feed.xml              RSS 订阅（英文，生成产物；中文在 zh-CN/feed.xml）
sitemap.xml           站点地图（生成产物）
partials/nav.html     导航栏片段，由 js/nav.js 注入（生成产物）
partials/footer.html  页脚片段，由 js/footer.js 注入（生成产物）
partials/zh-CN/       中文版导航 / 页脚片段
zh-CN/                中文版全部页面（与根目录一一对应）
js/i18n.js            语言切换、系统语言提示横幅、选择记忆
js/heroes.js          随机 Hero 图片配置（文案在语言包里）
css/style.css         全站样式
js/nav.js             载入导航栏片段
js/footer.js          载入页脚片段
js/main.js            交互（复制、滚动、导航高亮等）
js/status.js          服务器状态（mcsrvstat.us）
js/icons.js           白名单 / 后台页面用的精简图标 sprite
js/whitelist.js       白名单：申请 / 查询 / 修改页逻辑
js/admin-whitelist.js 白名单审核后台逻辑
css/whitelist.css     白名单与后台样式
whitelist/            白名单前台页面（index / apply / inquire / modify）
admin/whitelist/      白名单审核后台页面（由 Cloudflare Access 保护 /admin*）
functions/            Cloudflare Pages Functions（后端接口）
  _lib/               共享模块（非路由）
  api/whitelist/      公开接口
  admin/api/whitelist/ 管理接口
migrations/           D1 数据库迁移
wrangler.toml         本地开发 + D1 迁移配置（database_id 需自行替换）
.dev.vars.example     环境变量示例（复制为 .dev.vars 使用，勿提交）
DEPLOY.md             部署与配置说明（含需要手动执行的 D1 迁移命令）
```

导航与页脚是公共片段，改一次即在首页与 404 页同时生效（本地直接双击打开时因 `fetch` 限制不会注入，需用静态服务器预览）。

## 多语言（i18n）与 SEO

站点提供 **英文（默认，占根路径）** 与 **简体中文（`/zh-CN/`）** 两套静态页面，
所有文案集中在 `i18n/*.json`，页面由 `tools/i18n-build.mjs` 生成。

**为什么不是「一份 HTML + JS 切文案」**：那样搜索引擎只能看到一种语言。
现在每个语言都是独立 URL、独立 HTML，`<html lang>`、canonical、hreflang 全部静态可读。

```bash
# 改了文案 / 模板后重新生成全部页面（零依赖，Node 18+ 即可，不需要 npm install）
node tools/i18n-build.mjs

# 只校验（键集 / 占位符 / 前端 T() 字面量 / 模板渲染），CI 友好，不写文件
node tools/i18n-build.mjs --check
```

| 语言 | 代码 | 路径 | 语言包 |
| --- | --- | --- | --- |
| 英文（默认） | `en` | `/`、`/whitelist/`… | `i18n/en.json` |
| 简体中文 | `zh-CN` | `/zh-CN/`、`/zh-CN/whitelist/`… | `i18n/zh-CN.json` |

**哪些文件能改、哪些不能改**

- ✅ 能改：`src/templates/**`（结构与占位符）、`i18n/*.json`（文案）、`css/`、`js/`
- ❌ 别改：根目录 `index.html` / `404.html` / `partials/*.html` / `feed.xml` / `zh-CN/**` / `sitemap.xml`
  —— 它们都是生成产物，下次构建会被覆盖。要改文案请改 `i18n/*.json`；RSS 条目在生成器的 `FEED_ITEMS`。

**文案怎么取**

- 模板里写占位符：`{{index.meta.title}}`、`{{home.hero.ctaJoin}}`
- 生成器还会替换内建变量：`{{lang}}`、`{{prefix}}`（英文是空串、中文是 `/zh-CN`）、
  `{{canonical}}`、`{{hreflang}}`、`{{ogLocale}}`、`{{langSwitch}}`
- 服务器地址 / 版本号 / QQ 群号只在生成器顶部的 `SITE_VARS` 写一次：模板用 `{{site.ip}}`、
  `{{site.version}}`、`{{site.qq}}`，语言包里写 `{ip}` / `{version}` / `{qq}`（构建期替换）
- 值里可以包含 HTML（例如整句带 `<b>` / `<a>`），中英文语序不同时这样最省事
- 前端脚本取词统一走 `window.LMC_T('键')`；构建时会把该页需要的那部分词条内联成
  `window.LMC_I18N`，不发额外请求

**页面内生成的内容**

每页自动生成：`<html lang>`、自指 canonical、所有语言 + `x-default` 的 hreflang、
`og:locale` / `og:locale:alternate`、`sitemap.xml` 里带 `xhtml:link` 的条目。
`noindex` 的页面（404、白名单申请/查询/修改、embed）**不进 sitemap**，这是有意的。

RSS 每种语言一份（`/feed.xml`、`/zh-CN/feed.xml`），语言页里的
`<link rel="alternate" type="application/rss+xml">` 指向各自那一份。
`sitemap.xml` 的 `lastmod` 自动取 git 里 `src/templates` / `i18n` 最近一次提交日期，
没有 `.git` 时退回内置常量，也可用 `I18N_LASTMOD=YYYY-MM-DD` 固定。

**中文 404 页**：Cloudflare Pages 对未匹配的路径只会返回**根目录**的 `404.html`，
`zh-CN/404.html` 不会被自动选中。`src/templates/404.html` 里有一小段内联脚本，
按 `location.pathname` 把 `/zh-CN/*` 交给 `zh-CN/404.html`（只看 URL 前缀、不看系统语言）。
之所以不用 `functions/zh-CN/_middleware.js`：Cloudflare 文档明确「Pages Functions 命中的
请求不应用 `_redirects` / `_headers`」，那样 `/zh-CN/...` 的目录 301 与安全响应头都会失效。

**系统语言提示横幅**

- 只有「系统首选语言在支持列表内、且与当前页面语言不同」时才显示
- 「切换」跳到同一页面的目标语言版本；「不再提示」写 `localStorage`；「×」只写
  `sessionStorage`（下次会话还会提示）
- 用户手动点过语言切换后写入 `localStorage('lmc-lang')`，之后不再出现横幅
- **不做任何基于系统语言的自动跳转**，根路径永远是英文

**加一种新语言**

1. 在 `tools/i18n-build.mjs` 顶部的 `LANGS` 里加一项（`code` / `prefix` / `label` / `short` / `ogLocale`）
2. 复制 `i18n/en.json` 为 `i18n/<code>.json` 并翻译；`js/i18n.js` 的 `normalize()` 里补该语言的前缀匹配
3. 跑 `node tools/i18n-build.mjs`
4. 在 `_redirects` 里给新目录加上与 `/zh-CN/` 同形的规范化 301 规则；
   若新语言也要独立 404 页，照 `404.html` 模板里那段按 pathname 的跳转再补一个前缀

**Cloudflare Pages 配置不变**

产物就是纯静态文件，放在仓库根目录，**不需要** Build command、**不需要** Output directory，
Git Push 即部署。也**不要**把 `tools/i18n-build.mjs` 配成 Build command——
构建产物已经提交在仓库里，Pages 上再跑一次只会重复劳动并增加出错面。

**白名单邮件跟随页面语言**：前端提交时带 `lang`，记录写入 `applications.locale` /
`modification_requests.locale`，验证码、审核结果等邮件按该语言发送（见 `functions/_lib/templates.js`）。
新增迁移 `migrations/0006_i18n_locale.sql`，部署时必须手动执行 `--remote`（见 DEPLOY.md）。

## 技术栈

- HTML5 + CSS3 + 原生 JavaScript
- 界面设计语言：Minecraft OreUI（色板 / 按钮斜面 / 硬边取自 minecraft.net 官方组件库 `mc-components.css`：0 圆角、2px `#171615` 描边、`inset 0 ±6px` 斜面、`#1157be` 焦点色）
- 服务器状态数据来自 [mcsrvstat.us](https://api.mcsrvstat.us/)
- 无框架、无构建步骤，直接部署即可
- 白名单系统：Cloudflare Pages Functions + D1 + Turnstile + Resend（无第三方运行时依赖）

## 复刻本项目

白名单系统依赖的外部服务都需要换成你自己的：

1. 复制 `.dev.vars.example` 为 `.dev.vars` 并填写（本地开发可全部留空，进入模拟模式）
2. 创建 D1 数据库并把 `database_id` 填进 `wrangler.toml`
3. 申请你自己的 Turnstile 站点密钥与 Resend API Key（并验证你自己的发件域名）
4. 按 [DEPLOY.md](DEPLOY.md) 配置 Pages 环境变量、D1 绑定与 Cloudflare Access
5. **替换「全人工通道」的联系方式**：不配 `FALLBACK_QQ_GROUP` / `FALLBACK_DISCORD_INVITE`
   时，`functions/_lib/env.js` 里的默认值会把用户引导到 **LongerMC 自己的 QQ 群与 Discord**。
   复刻时务必通过环境变量（或在该文件里改默认值）换成你自己的，
   否则你的玩家会跑到别人的群里问白名单。

仓库中不包含任何真实密钥、API Key 或私有地址；`.dev.vars`、`.wrangler/` 已在 `.gitignore` 中忽略。

## 本地预览

```bash
git clone https://github.com/你的用户名/仓库名.git
cd 仓库名
# 改文案后（可选）先重新生成页面，再起静态服务器：
node tools/i18n-build.mjs
python3 -m http.server 8080
```

然后访问 `http://localhost:8080`。

## 自定义

需要修改服务器地址时，搜索以下两处：

- `index.html` 中的 `play.mc.longer.xin`
- `index.html` 脚本中的 `var SERVER_IP = 'play.mc.longer.xin';`

社区入口（QQ 群号、加群链接、Discord 邀请链接）出现在以下位置，需要修改时请一并替换：

- `index.html` 加入区的 `#community` 卡片（群号、复制按钮、`加群` / `Discord` 按钮）
- `index.html` 首屏状态行的 QQ 群号
- `partials/footer.html` 的 `footer-qq` 与 `footer-discord`

> 注意：QQ 群 `1130448476` 是 **LongerMC 服务器专属群**（只聊服务器），与主站 www.longer.xin 的群不是同一个。

其他可替换资源：

- 站点 Logo：根目录 `icon.jpg`（导航、页脚、服务器图标与 favicon 共用）
- 像素英文字体：`assets/fonts/press-start-2p.woff2`（SIL OFL，许可证见同目录 `OFL.txt`）
- 像素中文字体：`assets/fonts/ark-pixel-12px-proportional-zh_hans.woff2`（Ark Pixel，SIL OFL，许可证见同目录 `OFL-ark-pixel.txt`）
- 在线玩家头像：由 [minotar.net](https://minotar.net/) 根据玩家名实时获取，加载失败时回退为内置像素头像

## 开源协议

本项目基于 [MIT License](LICENSE) 开源。

## 版权

© 2026 龙ger_longer（Longer MC）

本站为玩家自建服务器官网，与 Mojang Studios、Microsoft 无任何隶属或关联关系。