#!/usr/bin/env node
/* ============================================================
   LongerMC 多语言静态站点生成器（零依赖，仅用 Node 内置模块）

   用法：
     node tools/i18n-build.mjs            生成全部语言页面
     node tools/i18n-build.mjs --check    只校验（语言包键集 / 占位符 / 前端字面量 /
                                          模板渲染），不写文件

   输入：
     src/templates/**       页面模板（含 {{中文键}} 占位符）
     i18n/en.json           英文文案（默认语言，占根路径）
     i18n/zh-CN.json        简体中文文案（/zh-CN/ 前缀）

   输出（全部为纯静态文件，直接由 Cloudflare Pages 托管，无需 Build command）：
     /index.html               /zh-CN/index.html
     /404.html                 /zh-CN/404.html
     /whitelist/...            /zh-CN/whitelist/...
     /embed/                   /zh-CN/embed/
     /partials/nav.html        /partials/zh-CN/nav.html
     /partials/footer.html     /partials/zh-CN/footer.html
     /feed.xml                 /zh-CN/feed.xml
     /sitemap.xml

   注意：根目录的 HTML / feed.xml、zh-CN/** 与 sitemap.xml 都是本脚本的产物，
   不要直接改；要改文案请改 i18n/*.json（模板里写 {{site.ip}} 这类站点变量）。
   ============================================================ */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = path.join(ROOT, 'src/templates');
const I18N = path.join(ROOT, 'i18n');

const SITE = 'https://mc.longer.xin';

/**
 * 站点级变量：IP / 版本 / QQ 群号只在这里写一次。
 *   - 模板里写 {{site.ip}} / {{site.version}} / {{site.qq}}
 *   - 语言包里写 {ip} / {version} / {qq}（构建时替换成实际值）
 * 换域名、升版本、换群号时不要再全站手改。
 */
const SITE_VARS = {
  ip: 'play.mc.longer.xin',
  version: '1.21.11',
  qq: '1130448476',
};
const SITE_TOKEN = /\{(ip|version|qq)\}/g;
function fillSiteVars(text) {
  return text.replace(SITE_TOKEN, (m, k) => SITE_VARS[k]);
}

/**
 * sitemap 的 lastmod：优先取环境变量（I18N_LASTMOD），其次 git 里
 * src/templates 与 i18n 最近一次提交的日期，最后退回常量。
 * 本机没有 .git（例如拿到的发布包）时也能正常构建。
 */
function resolveLastmod() {
  const pinned = process.env.I18N_LASTMOD;
  if (pinned && /^\d{4}-\d{2}-\d{2}$/.test(pinned)) return pinned;
  try {
    const out = execSync('git log -1 --format=%cs -- src/templates i18n', {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).toString().trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch (e) {
    /* 没有 git 或没有历史提交：忽略 */
  }
  /* 兜底值必须等于仓库里已提交产物的日期，否则拿发布包（无 .git）重建会改 sitemap / feed。 */
  return '2026-12-16';
}
const LASTMOD = resolveLastmod();

/** 语言定义：code = <html lang> / hreflang；prefix = URL 前缀；dir = 语言包目录名 */
const LANGS = [
  { code: 'en', prefix: '', label: 'English', short: 'EN', ogLocale: 'en_US' },
  { code: 'zh-CN', prefix: '/zh-CN', label: '中文', short: '中文', ogLocale: 'zh_CN' },
];
const DEFAULT_LANG = 'en';

/**
 * 页面表
 *   from       模板路径（相对 src/templates）
 *   slug       英文版 URL 路径（'' = 站点根）
 *   sitemap    是否写入 sitemap.xml
 *   changefreq / priority  sitemap 字段
 *   jsKeys     页面内联给前端脚本用的文案前缀白名单
 */
const PAGES = [
  { from: 'index.html', slug: '', sitemap: true, changefreq: 'weekly', priority: '1.0', jsKeys: ['status.', 'js.', 'theme.', 'hero.', 'home.hero.'] },
  { from: '404.html', slug: '404.html', sitemap: false, jsKeys: ['status.', 'js.', 'theme.'] },
  { from: 'whitelist/index.html', slug: 'whitelist/', sitemap: true, changefreq: 'monthly', priority: '0.8', jsKeys: ['status.', 'js.', 'theme.', 'wl.'] },
  { from: 'whitelist/apply/index.html', slug: 'whitelist/apply/', sitemap: false, jsKeys: ['status.', 'js.', 'theme.', 'wl.'] },
  { from: 'whitelist/inquire/index.html', slug: 'whitelist/inquire/', sitemap: false, jsKeys: ['status.', 'js.', 'theme.', 'wl.'] },
  { from: 'whitelist/modify/index.html', slug: 'whitelist/modify/', sitemap: false, jsKeys: ['status.', 'js.', 'theme.', 'wl.'] },
  { from: 'embed/index.html', slug: 'embed/', sitemap: false, jsOnly: true, jsKeys: ['status.', 'js.', 'hero.'] },
];

/** 只生成、不进 sitemap 的公共片段 */
const PARTIALS = ['partials/nav.html', 'partials/footer.html'];

/**
 * RSS 订阅：每种语言一份（英文 /feed.xml，中文 /zh-CN/feed.xml）。
 * 以前只有一份中文 feed，英文页的 <link rel="alternate" type="rss"> 也指向它，
 * 语言标注与实际内容对不上。
 *   url  = 英文版站内路径（中文版自动补 /zh-CN 前缀）
 *   date = 该条目的发布日期
 */
const FEED_CHANNEL = {
  en: {
    title: "LongerMC · 龙ger_longer's interesting Minecraft survival server",
    desc:
      'LongerMC official site feed: server overview, whitelist entry, features and rules. ' +
      'Minecraft Java Edition {version} vanilla survival at {ip} — long-term world, non-profit, no top-ups.',
  },
  'zh-CN': {
    title: 'LongerMC · 龙ger_longer の神奇 Minecraft 生存服务器',
    desc:
      'LongerMC 官方站点订阅：服务器总览、白名单入口、玩法与规则。Minecraft Java 版 {version} 原版生存，' +
      '服务器地址 {ip}，长期存档、非营利、无充值。',
  },
};

const FEED_ITEMS = [
  {
    url: '/',
    date: '2026-11-08',
    title: {
      en: 'LongerMC home · Minecraft Java {version} vanilla survival server',
      'zh-CN': 'LongerMC 首页 · Minecraft Java {version} 原版生存服务器',
    },
    desc: {
      en:
        'Server address: {ip}. On top of vanilla survival: claim protection, multi-world management, ' +
        'cross-version support, account protection, chest shops, handy commands, permissions & economy, custom skins. ' +
        'Long-term world, friendly community, stable performance, and no top-up options for now.',
      'zh-CN':
        '服务器地址 {ip}。原版生存基础上提供领地保护、多世界管理、跨版本进入、账号保护、箱子商店、' +
        '实用指令、权限与经济、自定义皮肤；长期运营、长期存档、友善社区、稳定流畅，暂不提供任何充值入口。',
    },
  },
  {
    url: '/whitelist/',
    date: '2026-11-08',
    title: {
      en: 'Whitelist Application & Status · LongerMC',
      'zh-CN': '白名单申请与查询 · LongerMC',
    },
    desc: {
      en:
        'LongerMC uses the vanilla Minecraft whitelist. Apply online (email verification + human verification), check your ' +
        'review status yourself, and request changes to your whitelist info. This system only collects applications ' +
        'and records manual reviews; an admin adds you to the vanilla whitelist by hand.',
      'zh-CN':
        'LongerMC 使用 Minecraft 原版白名单。可在线提交申请（邮箱验证 + 人机验证）、自助查询审核进度、申请修改白名单信息；' +
        '系统只负责收集与人工审核记录，最终由管理员在服务器上手动加入。',
    },
  },
  {
    url: '/#join',
    date: '2026-11-08',
    title: {
      en: 'Server status and the four-step join guide',
      'zh-CN': '服务器状态与四步加入流程',
    },
    desc: {
      en:
        'See the live server status on the home page. Four steps in: launch Minecraft Java Edition ({version} recommended; ' +
        'with ViaVersion plugins other versions can join too) → Multiplayer → Add Server → enter {ip} → ' +
        'register a password with AuthMe on your first join. Apply for the whitelist at /whitelist/ first; Bedrock Edition ' +
        'is not supported yet.',
      'zh-CN':
        '首页可查看服务器实时在线状态。四步进入世界：启动 Minecraft Java 版（推荐 {version}，装了 ViaVersion 系列插件，' +
        '其它版本也可进入）→ 多人游戏添加服务器 → 地址填 {ip} → 首次进服用 AuthMe 注册密码。' +
        '进服前请先到 /zh-CN/whitelist/ 申请白名单；基岩版暂不互通。',
    },
  },
  {
    url: '/#features',
    date: '2026-11-08',
    title: {
      en: 'Server features and plugins',
      'zh-CN': '服务器特色与插件介绍',
    },
    desc: {
      en:
        'Beyond vanilla, the fun of plugins: build freely, a friendly community, stable and smooth. Claim protection, ' +
        'multi-world management, cross-version support, account protection, handy commands, permissions & economy, ' +
        'chest shops and custom skins.',
      'zh-CN':
        '原版之上，插件之趣：自由建造、友善社区、稳定流畅；领地保护、多世界管理、跨版本进入、账号保护、' +
        '实用指令、权限与经济、箱子商店、自定义皮肤。',
    },
  },
  {
    url: '/#rules',
    date: '2026-11-08',
    title: {
      en: 'Server ground rules',
      'zh-CN': '服务器基本规则',
    },
    desc: {
      en:
        'LongerMC has five ground rules covering spawn, claims, cheats and mods, chat and content, and server performance. ' +
        'Read them before you join and help keep the survival community friendly.',
      'zh-CN':
        'LongerMC 服务器基本规则共 5 条，涉及出生点、领地使用、作弊与模组、聊天与内容、服务器性能；' +
        '进服前请先阅读，共同维护友善的生存社区。',
    },
  },
  {
    url: '/#coming',
    date: '2026-11-08',
    title: {
      en: 'Roadmap: Bed Wars, Sky Wars and more',
      'zh-CN': '未来玩法规划：起床战争、空岛战争等小游戏',
    },
    desc: {
      en:
        'Bed Wars, Sky Wars and other minigames are under consideration and may be added step by step depending on the ' +
        'community; for now the server is focused on vanilla survival.',
      'zh-CN':
        '起床战争、空岛战争等小游戏正在考虑之中，未来将视社区情况逐步加入；当前仍以原版生存为主。',
    },
  },
];

function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------------------------------------------------------------- 工具 */

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function relOut(prefix, slug) {
  const base = prefix.replace(/^\//, '');
  if (!slug) return path.posix.join(base, 'index.html');
  if (slug.endsWith('.html')) return path.posix.join(base, slug);
  return path.posix.join(base, slug, 'index.html');
}

function pageUrl(prefix, slug) {
  // slug '' → / 或 /zh-CN/；目录型 slug 以 / 结尾
  return SITE + prefix + '/' + slug;
}

/* 把站内导航链接改写成当前语言前缀。
   必须在替换 {{canonical}} 之前跑，避免误伤 canonical。 */
function localizeLinks(html, prefix) {
  if (!prefix) return html;
  return html.replace(/href="([^"]*)"/g, (whole, url) => {
    let abs = '';
    let rest = url;
    if (url.startsWith(SITE)) {
      abs = SITE;
      rest = url.slice(SITE.length) || '/';
    }
    if (!rest.startsWith('/')) return whole;
    if (!/^\/(#|$|index\.html|404\.html|whitelist|embed)/.test(rest)) return whole;
    return 'href="' + abs + prefix + (rest === '/' ? '/' : rest) + '"';
  });
}

function hreflangBlock(slug) {
  const rows = LANGS.map(
    (l) => `  <link rel="alternate" hreflang="${l.code}" href="${pageUrl(l.prefix, slug)}" />`
  );
  rows.push(`  <link rel="alternate" hreflang="x-default" href="${pageUrl('', slug)}" />`);
  return rows.join('\n');
}

function ogLocaleBlock(lang) {
  const others = LANGS.filter((l) => l.code !== lang.code);
  const rows = [`  <meta property="og:locale" content="${lang.ogLocale}" />`];
  for (const o of others) rows.push(`  <meta property="og:locale:alternate" content="${o.ogLocale}" />`);
  return rows.join('\n');
}

/** 生成内联的语言资源 + 取词函数（同步执行，供后续脚本直接使用） */
function inlineI18n(lang, dict, prefixes, slug) {
  const subset = {};
  for (const [k, v] of Object.entries(dict)) {
    if (prefixes.some((p) => k.startsWith(p))) subset[k] = v;
  }
  const json = JSON.stringify(subset).replace(/<\//g, '<\\/');
  // 横幅文案要按「用户系统语言」书写，因此把每种语言的横幅词条都带上。
  // 这里只读已解析过的 dicts——文案一律来自语言包，不在构建器里写英文兜底。
  const banner = {};
  for (const l of LANGS) {
    const d = dicts[l.code];
    banner[l.code] = {
      aria: d['banner.aria'],
      text: d['banner.text'],
      switch: d['banner.switch'],
      never: d['banner.never'],
      close: d['banner.close'],
    };
  }

  const alts = {};
  for (const l of LANGS) alts[l.code] = slug === undefined ? l.prefix + '/' : pageUrl(l.prefix, slug).slice(SITE.length);
  // 语言清单：js/i18n.js 用它判断「系统语言是否本站支持」，缺了它横幅永远不出现
  const langsMeta = LANGS.map((l) => ({ code: l.code, prefix: l.prefix, label: l.label, short: l.short }));
  return `<script>
    window.LMC_LANG = ${JSON.stringify(lang.code)};
    window.LMC_I18N = ${json};
    window.LMC_ALTS = ${JSON.stringify(alts)};
    window.LMC_LANGS = ${JSON.stringify(langsMeta)};
    window.LMC_BANNER = ${JSON.stringify(banner)};
    /* 取词：LMC_T('key') / LMC_T('key', {n: 3}) —— 占位符写 {n} */
    window.LMC_T = function (key, vars) {
      var s = (window.LMC_I18N && window.LMC_I18N[key]) || '';
      if (vars) s = s.replace(/\\{(\\w+)\\}/g, function (m, k) { return vars[k] === undefined ? m : vars[k]; });
      return s;
    };
  </script>`;
}

/** 语言切换链接组（导航 / 页脚各一份，靠 window.LMC_ALTS 精确跳转同一页面） */
function langSwitchMarkup(active, ariaLabel) {
  const items = LANGS.map((l) => {
    const cur = l.code === active ? ' aria-current="page"' : '';
    return (
      `<a class="lang-opt${l.code === active ? ' is-active' : ''}" href="${l.prefix || ''}/" ` +
      `hreflang="${l.code}" lang="${l.code}" data-lang="${l.code}"${cur}>${l.short}</a>`
    );
  });
  return (
    `<nav class="lang-switch" data-lang-switch aria-label="${escAttr(ariaLabel)}">\n        ` +
    items.join('\n        ') +
    `\n      </nav>`
  );
}

/* ---------------------------------------------------------------- 校验 */

const dicts = {};
for (const lang of LANGS) {
  const d = readJson(path.join(I18N, lang.code + '.json'));
  // 语言包里的 {ip} / {version} / {qq} 在构建期就换成实际值：
  // 这样页面上、内联给前端的 LMC_I18N 里都不会残留占位符。
  for (const k of Object.keys(d)) d[k] = fillSiteVars(d[k]);
  dicts[lang.code] = d;
}

const allKeys = new Set();
for (const lang of LANGS) for (const k of Object.keys(dicts[lang.code])) allKeys.add(k);

let errors = 0;
for (const lang of LANGS) {
  const d = dicts[lang.code];
  const missing = [...allKeys].filter((k) => d[k] === undefined);
  const extra = Object.keys(d).filter((k) => !allKeys.has(k));
  if (missing.length) {
    console.error(`[${lang.code}] 缺少 ${missing.length} 个键：`, missing.slice(0, 15));
    errors += missing.length;
  }
  if (extra.length) {
    console.error(`[${lang.code}] 多出 ${extra.length} 个键：`, extra.slice(0, 15));
    errors += extra.length;
  }
}
if (errors) {
  console.error(`\n语言包不一致（${errors} 处），已中止。`);
  process.exit(1);
}

/**
 * 语言提示横幅的词条是构建期直接内联的（见 inlineI18n），
 * 缺一个就会在页面上留下空按钮；但键集校验只保证「中英一致」，
 * 两种语言同时缺同一个键时它发现不了，所以单独要求这 5 个键必须存在。
 */
const BANNER_KEYS = ['banner.aria', 'banner.text', 'banner.switch', 'banner.never', 'banner.close'];
for (const lang of LANGS) {
  for (const key of BANNER_KEYS) {
    if (!dicts[lang.code][key]) {
      console.error(`  ! [${lang.code}] 缺少横幅词条「${key}」`);
      errors++;
    }
  }
}

/**
 * 占位符自检：同一词条在两种语言里的 {name} 必须完全一致。
 * 少一个 → 运行时静默丢数据；多一个 → 页面上会露出 {name} 原文。
 */
const PLACEHOLDER = /\{(\w+)\}/g;
for (const key of allKeys) {
  const ref = dicts[LANGS[0].code][key] || '';
  const refNames = new Set([...ref.matchAll(PLACEHOLDER)].map((m) => m[1]));
  for (const lang of LANGS.slice(1)) {
    const names = new Set([...(dicts[lang.code][key] || '').matchAll(PLACEHOLDER)].map((m) => m[1]));
    const missing = [...refNames].filter((n) => !names.has(n));
    const extra = [...names].filter((n) => !refNames.has(n));
    if (missing.length || extra.length) {
      console.error(
        `  ! 词条「${key}」占位符不一致（${LANGS[0].code} vs ${lang.code}）：` +
          `缺少 [${missing.join(', ')}]，多出 [${extra.join(', ')}]`
      );
      errors++;
    }
  }
}

/**
 * 前端字面量自检：js/*.js 里写死的 T('key') 必须在语言包里存在。
 * 动态拼接（如 T('hero.' + id + '.' + suffix)）无法静态校验，跳过。
 */
const T_CALL = /\bT\(\s*'([A-Za-z0-9_.-]+)'\s*(?:,|\))/g;
const JS_DIR = path.join(ROOT, 'js');
/** 脚本 → 它用到的字面量键集合 */
const JS_USAGE = {};
for (const file of fs.readdirSync(JS_DIR).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
  const keys = new Set();
  for (const m of src.matchAll(T_CALL)) {
    const key = m[1];
    if (!allKeys.has(key)) {
      console.error(`  ! js/${file} 的 T('${key}') 在语言包里不存在`);
      errors++;
      continue;
    }
    keys.add(key);
  }
  JS_USAGE[file] = keys;
}

/**
 * 页面级 jsKeys 自检：只看「该页实际加载的脚本」用到的键，
 * 必须命中该页 jsKeys 里的前缀。
 *
 * 以前是把所有页面的前缀并成一个集合再比对，只能发现「键不存在」，
 * 发现不了「某个脚本被用在没配该前缀的页面上」——那种情况下
 * LMC_T 会静默返回空串，浏览器里不报任何错。
 */
const jsKeyReported = new Set();
function assertPageScriptKeys(templateFile, html, jsKeys) {
  if (!jsKeys) return;
  const loaded = new Set();
  for (const m of html.matchAll(/<script[^>]*\bsrc="\/js\/([^"?#]+\.js)"/g)) loaded.add(m[1]);
  for (const file of loaded) {
    const keys = JS_USAGE[file];
    if (!keys) continue;
    for (const key of keys) {
      if (jsKeys.some((p) => key.startsWith(p))) continue;
      const tag = `${templateFile}|${file}|${key}`;
      if (jsKeyReported.has(tag)) continue;
      jsKeyReported.add(tag);
      console.error(
        `  ! ${templateFile} 加载的 js/${file} 用到 T('${key}')，` +
          `但该页 jsKeys 里没有对应前缀（运行时 LMC_T 会返回空串）`
      );
      errors++;
    }
  }
}

/**
 * jsKeys 前缀自检：写错前缀不会报错，只会让前端 LMC_T 静默拿到空串
 * （历史上就出现过「a11y.theme」这种匹配不到任何词条的写法）。
 */
for (const page of PAGES) {
  for (const prefix of page.jsKeys) {
    if (![...allKeys].some((k) => k.startsWith(prefix))) {
      console.error(`  ! PAGES[${page.from}] 的 jsKeys 前缀「${prefix}」匹配不到任何词条`);
      errors++;
    }
  }
}

/**
 * 生成物自检（花小钱防大错）：
 * 1) JSON-LD 一旦非法，搜索引擎会整块丢弃；
 * 2) hreflang 指错语言会让中英双站互相抢索引——链接本地化最容易误伤这里。
 */
function assertGenerated(rel, content) {
  const blocks = content.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || [];
  for (const block of blocks) {
    const body = block.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    try {
      JSON.parse(body);
    } catch (e) {
      console.error(`  ! ${rel} 的 JSON-LD 不合法：${e.message}`);
      errors++;
    }
  }

  for (const [code, href] of content.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)) {
    const wantZh = code === 'zh-CN';
    const hasZh = href.includes('/zh-CN/');
    if (hasZh !== wantZh) {
      console.error(`  ! ${rel} 的 hreflang="${code}" 指向了错误语言：${href}`);
      errors++;
    }
  }
}

/* ---------------------------------------------------------------- 渲染 */

/**
 * 找出模板里「位于 HTML 标签属性中」的 {{键}} 起始位置。
 * 词条内容是按原文插入的：文本位置要保留其中的 HTML（链接、<b> 等），
 * 但属性位置（title / alt / content / aria-label / data-*）里一旦出现双引号，
 * 属性会被就地截断。所以只对属性位置的词条转义 " 和 <，文本位置保持原样。
 * 扫描时跳过 <script> / <style> 的内容，避免脚本里的 < 与比较运算符被当成标签。
 */
function attrPlaceholderStarts(html) {
  const starts = new Set();
  let i = 0;
  let inTag = false;
  let quote = null;
  while (i < html.length) {
    if (!inTag) {
      const block = html.startsWith('<script', i) ? '</script' : html.startsWith('<style', i) ? '</style' : null;
      if (block) {
        const close = html.indexOf(block, i);
        i = close === -1 ? html.length : close + 1;
        continue;
      }
      if (html[i] === '<') {
        inTag = true;
        quote = null;
      }
      i++;
      continue;
    }
    const c = html[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '>') {
      inTag = false;
    }
    if (quote && html.startsWith('{{', i)) starts.add(i);
    i++;
  }
  return starts;
}

/** 属性值转义：只处理会截断属性的 " 与会被当成标签的 <（& 保留，语言包里已有 &amp; 这类实体） */
function escAttr(value) {
  return value.replace(/"/g, '&quot;').replace(/</g, '&lt;');
}


function render(templateFile, lang, { slug, jsKeys, addBannerScript }) {
  const raw = fs.readFileSync(path.join(TEMPLATES, templateFile), 'utf8');
  const dict = dicts[lang.code];

  let html = localizeLinks(raw, lang.prefix);

  // 1) 文案替换
  const BUILTIN = new Set([
    'lang', 'prefix', 'canonical', 'hreflang', 'ogLocale', 'langSwitch',
    'site.ip', 'site.version', 'site.qq',
  ]);
  const unresolved = [];
  // 属性位置单独转义：词条里若带双引号，直接插进 title / content 会把属性截断
  const attrStarts = attrPlaceholderStarts(html);
  html = html.replace(/\{\{([a-zA-Z0-9_.-]+)\}\}/g, (whole, key, offset) => {
    // 词条本身可能带站内链接（例如 wlapply.done.text 指向 /whitelist/inquire/），
    // 这里对「词条内容」单独做一次链接本地化：既加上语言前缀，又不会误伤
    // 后面才替换的 canonical / hreflang（它们已是绝对地址，不能再加前缀）。
    if (dict[key] !== undefined) {
      const value = localizeLinks(dict[key], lang.prefix);
      return attrStarts.has(offset) ? escAttr(value) : value;
    }
    if (BUILTIN.has(key)) return whole; // 交给下面处理
    unresolved.push(key);
    return whole;
  });

  // 2) 内建变量 + 站点级变量（IP / 版本 / QQ 只写在构建器顶部）
  const vars = {
    lang: lang.code,
    prefix: lang.prefix,
    canonical: slug === undefined ? '' : pageUrl(lang.prefix, slug),
    hreflang: slug === undefined ? '' : hreflangBlock(slug) + '\n  ',
    ogLocale: ogLocaleBlock(lang) + '\n  ',
    langSwitch: langSwitchMarkup(lang.code, dict['a11y.langSwitch'] || 'Language / 语言'),
    'site.ip': SITE_VARS.ip,
    'site.version': SITE_VARS.version,
    'site.qq': SITE_VARS.qq,
  };
  html = html.replace(
    /\{\{(lang|prefix|canonical|hreflang|ogLocale|langSwitch|site\.ip|site\.version|site\.qq)\}\}/g,
    (m, k) => vars[k]
  );

  // 2.5) hreflang / og:locale 行首缩进统一为 2 空格
  html = html.replace(/\n[ \t]+(<link rel="alternate" hreflang=)/g, '\n  $1');
  html = html.replace(/\n[ \t]+(<meta property="og:locale)/g, '\n  $1');

  // 3) 注入内联语言资源
  if (jsKeys) {
    html = html.replace('</head>', inlineI18n(lang, dict, jsKeys, slug) + '\n</head>');
  }
  if (addBannerScript) {
    html = html.replace(
      '<script src="/js/nav.js" defer></script>',
      '<script src="/js/i18n.js" defer></script>\n  <script src="/js/nav.js" defer></script>'
    );
  }

  const left = html.match(/\{\{[a-zA-Z0-9_.-]+\}\}/g);
  if (left) {
    console.error(`  ! ${templateFile} [${lang.code}] 未解析占位符: ${[...new Set(left)].slice(0, 10)}`);
    errors++;
  }
  if (unresolved.length) {
    console.error(`  ! ${templateFile} 缺少词条: ${[...new Set(unresolved)].slice(0, 10)}`);
    errors++;
  }
  assertPageScriptKeys(templateFile, html, jsKeys);
  return html;
}

if (process.argv.includes('--check')) {
  // 真正跑一遍渲染但不写文件：模板里新增了语言包里没有的 {{key}}，
  // 以前只有完整构建才会报错，--check 会静默放过。
  let checked = 0;
  for (const page of PAGES) {
    for (const lang of LANGS) {
      const html = render(page.from, lang, {
        slug: page.slug,
        jsKeys: page.jsKeys,
        addBannerScript: !page.jsOnly,
      });
      assertGenerated(relOut(lang.prefix, page.slug), html);
      checked++;
    }
  }
  for (const p of PARTIALS) {
    for (const lang of LANGS) {
      const html = render(p, lang, { slug: undefined, jsKeys: null, addBannerScript: false });
      assertGenerated(lang.prefix ? `partials${lang.prefix}/${p.split('/').pop()}` : p, html);
      checked++;
    }
  }
  if (errors) {
    console.error(`\n校验失败（${errors} 处）。`);
    process.exit(1);
  }
  console.log(
    `校验通过：${LANGS.map((l) => l.code).join(' / ')}，共 ${allKeys.size} 个键，` +
      `试渲染 ${checked} 个页面 / 片段，无未解析占位符`
  );
  process.exit(0);
}

let written = 0;
function write(rel, content) {
  const file = path.join(ROOT, rel);
  if (rel.endsWith('.html')) assertGenerated(rel, content);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  written++;
}

for (const page of PAGES) {
  for (const lang of LANGS) {
    const rel = relOut(lang.prefix, page.slug);
    const html = render(page.from, lang, {
      slug: page.slug,
      jsKeys: page.jsKeys,
      addBannerScript: !page.jsOnly,
    });
    write(rel, html);
  }
}

for (const p of PARTIALS) {
  for (const lang of LANGS) {
    const rel = lang.prefix ? `partials${lang.prefix}/${p.split('/').pop()}` : p;
    const html = render(p, lang, { slug: undefined, jsKeys: null, addBannerScript: false });
    write(rel, html);
  }
}

/* ---------------------------------------------------------------- sitemap */

const sitemapRows = [];
for (const page of PAGES) {
  if (!page.sitemap) continue;
  for (const lang of LANGS) {
    const alts = LANGS.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${pageUrl(l.prefix, page.slug)}" />`
    );
    alts.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl('', page.slug)}" />`
    );
    sitemapRows.push(
      `  <url>\n    <loc>${pageUrl(lang.prefix, page.slug)}</loc>\n` +
        `    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n` +
        `    <priority>${page.priority}</priority>\n${alts.join('\n')}\n  </url>`
    );
  }
}

write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    sitemapRows.join('\n') +
    `\n</urlset>\n`
);

/* ---------------------------------------------------------------- feed */

/** 统一按北京时间 0 点发布，避免构建机时区影响产物 */
function rfc822(date) {
  return new Date(date + 'T00:00:00+08:00').toUTCString();
}

/**
 * feed 文案与语言包同样只写站点变量 {ip} / {version}，在这里构建期替换：
 * 升版本、换地址时 RSS 与页面一起变，不会各留一份旧值。
 */
function feedXml(lang) {
  const channel = FEED_CHANNEL[lang.code];
  const channelTitle = fillSiteVars(channel.title);
  const channelDesc = fillSiteVars(channel.desc);
  const selfUrl = pageUrl(lang.prefix, 'feed.xml').replace(/\/$/, '');
  const items = FEED_ITEMS.map((it) => {
    const loc = SITE + (lang.prefix || '') + (it.url === '/' ? '/' : it.url);
    const guid = it.url.indexOf('#') === -1 ? 'true' : 'false';
    return (
      `    <item>\n` +
      `      <title>${escXml(fillSiteVars(it.title[lang.code]))}</title>\n` +
      `      <link>${escXml(loc)}</link>\n` +
      `      <guid isPermaLink="${guid}">${escXml(loc)}</guid>\n` +
      `      <pubDate>${rfc822(it.date)}</pubDate>\n` +
      `      <description><![CDATA[${fillSiteVars(it.desc[lang.code])}]]></description>\n` +
      `    </item>`
    );
  });
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${escXml(channelTitle)}</title>\n` +
    `    <link>${SITE}${lang.prefix}/</link>\n` +
    `    <description>${escXml(channelDesc)}</description>\n` +
    `    <language>${lang.code}</language>\n` +
    `    <copyright>LongerMC</copyright>\n` +
    `    <lastBuildDate>${rfc822(LASTMOD)}</lastBuildDate>\n` +
    `    <atom:link href="${escXml(selfUrl)}" rel="self" type="application/rss+xml" />\n` +
    `    <image>\n` +
    `      <url>${SITE}/icon.jpg</url>\n` +
    `      <title>LongerMC</title>\n` +
    `      <link>${SITE}${lang.prefix}/</link>\n` +
    `    </image>\n` +
    items.join('\n') +
    `\n  </channel>\n` +
    `</rss>\n`
  );
}

for (const lang of LANGS) {
  write(path.posix.join(lang.prefix.replace(/^\//, ''), 'feed.xml'), feedXml(lang));
}

if (errors) {
  console.error(`\n有 ${errors} 处错误，请检查上面的输出。`);
  process.exit(1);
}
console.log(`生成完成：${written} 个静态文件，${LANGS.length} 种语言，${allKeys.size} 条文案。`);
