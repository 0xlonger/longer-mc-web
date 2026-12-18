/* ============================================================
   LongerMC · 语言选择与系统语言提示横幅
   - 页面语言由生成器写进 <html lang> 与 window.LMC_LANG（同步内联）
   - window.LMC_ALTS 是「当前页面在每种语言下的对应 URL」，由生成器写入
   - 语言选择存 localStorage('lmc-lang')，用于：① 记住用户选择 ② 有选择就不再提示
   - 「不再提示」存 localStorage('lmc-lang-banner-off')
   - 「×」只忽略本次会话，存 sessionStorage('lmc-lang-banner-dismissed')
   - 不做任何基于语言偏好的自动跳转（SEO 与体验都不该那么干）
   ============================================================ */
(function () {
  'use strict';

  var KEY_LANG = 'lmc-lang';
  var KEY_OFF = 'lmc-lang-banner-off';
  var KEY_SESSION = 'lmc-lang-banner-dismissed';

  var pageLang = window.LMC_LANG || 'en';
  var alts = window.LMC_ALTS || {};
  var langs = window.LMC_LANGS || [];
  var bannerText = window.LMC_BANNER || {};

  function store(kind) {
    try {
      return kind === 'session' ? window.sessionStorage : window.localStorage;
    } catch (e) {
      return null;
    }
  }

  function get(kind, key) {
    var s = store(kind);
    if (!s) return null;
    try { return s.getItem(key); } catch (e) { return null; }
  }

  function set(kind, key, value) {
    var s = store(kind);
    if (!s) return;
    try { s.setItem(key, value); } catch (e) { /* 隐私模式下静默 */ }
  }

  function supported(code) {
    for (var i = 0; i < langs.length; i++) if (langs[i].code === code) return true;
    return false;
  }

  /* 系统首选语言归一化：en* → en，中文（简体）→ zh-CN
     站点只提供简体中文，所以繁体（zh-Hant / zh-TW / zh-HK / zh-MO）不折算成 zh-CN：
     否则横幅只能用简体文案提示繁体用户「本站提供简体中文版本」，既是另一种文字、也谈不上对味。
     繁体用户仍可从导航的语言切换自己选，只是不主动弹提示。 */
  function normalize(code) {
    var c = String(code || '').toLowerCase();
    if (!c) return '';
    if (c === 'en' || c.indexOf('en-') === 0) return 'en';
    if (c === 'zh') return 'zh-CN';
    if (c.indexOf('zh-') === 0) {
      var hant = c.indexOf('hant') !== -1 || /^zh-(tw|hk|mo)(-|$)/.test(c);
      return hant ? '' : 'zh-CN';
    }
    return c;
  }

  function systemLang() {
    var list = [];
    if (navigator.languages && navigator.languages.length) list = Array.prototype.slice.call(navigator.languages);
    else if (navigator.language) list = [navigator.language];
    for (var i = 0; i < list.length; i++) {
      var code = normalize(list[i]);
      if (supported(code)) return code;
    }
    return '';
  }

  /* 当前页面在目标语言下的地址；没有对应页时退回该语言首页 */
  function altUrl(code) {
    if (alts[code]) return alts[code];
    for (var i = 0; i < langs.length; i++) if (langs[i].code === code) return langs[i].prefix + '/';
    return '/';
  }

  /* ----------------------------------------------------------
     1. 语言切换：静态链接已可用，这里补精确地址 + 记住选择
     ---------------------------------------------------------- */
  function applyAlts() {
    var links = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < links.length; i++) {
      var code = links[i].getAttribute('data-lang');
      if (code && alts[code]) links[i].setAttribute('href', alts[code]);
    }
  }

  /* 导航 / 页脚是异步注入的，用事件委托，避免片段到位后重绑 */
  function wireSwitchers() {
    applyAlts();
    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('[data-lang]') : null;
      if (!link) return;
      var target = link.getAttribute('data-lang');
      if (target) set('local', KEY_LANG, target);
      // 手动切换即视为已做出选择：本次不再显示语言提示横幅
      hideBanner();
    });

    // 片段注入完成后补一次精确地址（3s 兜底，与 main.js 一致）
    var pending = window.LMC_PARTIALS || [];
    if (!pending.length) return;
    var timeout = new Promise(function (resolve) { window.setTimeout(resolve, 3000); });
    Promise.race([Promise.all(pending).catch(function () {}), timeout]).then(applyAlts);
  }

  /* ----------------------------------------------------------
     2. 系统语言提示横幅
     ---------------------------------------------------------- */
  var bannerEl = null;

  function hideBanner() {
    if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
    bannerEl = null;
  }

  function buildBanner(target) {
    var t = bannerText[target] || {};
    var label = t.aria || '';

    var wrap = document.createElement('div');
    wrap.className = 'lang-banner';
    wrap.setAttribute('role', 'region');
    // 横幅正文与按钮都用「目标语言」书写：整块标 lang，读屏才会用对应语音
    wrap.setAttribute('lang', target);
    wrap.setAttribute('aria-label', label);

    var inner = document.createElement('div');
    inner.className = 'lang-banner-inner';

    var text = document.createElement('p');
    text.className = 'lang-banner-text';
    text.textContent = t.text || '';
    inner.appendChild(text);

    var actions = document.createElement('div');
    actions.className = 'lang-banner-actions';

    var go = document.createElement('a');
    go.className = 'lang-banner-go';
    go.setAttribute('href', altUrl(target));
    go.setAttribute('hreflang', target);
    go.setAttribute('lang', target);
    go.textContent = t.switch;
    go.addEventListener('click', function () { set('local', KEY_LANG, target); });
    actions.appendChild(go);

    var never = document.createElement('button');
    never.type = 'button';
    never.className = 'lang-banner-never';
    never.textContent = t.never;
    never.addEventListener('click', function () {
      set('local', KEY_OFF, '1');
      hideBanner();
    });
    actions.appendChild(never);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'lang-banner-close';
    close.setAttribute('aria-label', t.close);
    close.title = t.close;
    close.innerHTML = '&times;';
    close.addEventListener('click', function () {
      set('session', KEY_SESSION, '1');
      hideBanner();
    });
    actions.appendChild(close);

    inner.appendChild(actions);
    wrap.appendChild(inner);
    return wrap;
  }

  function maybeShowBanner() {
    if (get('local', KEY_LANG)) return;          // 已手动选过语言
    if (get('local', KEY_OFF)) return;           // 点过「不再提示」
    if (get('session', KEY_SESSION)) return;     // 本次会话点过 ×

    var target = systemLang();
    if (!target || target === pageLang) return;  // 不支持 / 与当前页一致

    bannerEl = buildBanner(target);
    // 插在 body 最前、导航占位之前：只把内容推下去，不遮挡任何东西
    document.body.insertBefore(bannerEl, document.body.firstChild);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideBanner();
    });
  }

  function init() {
    wireSwitchers();
    maybeShowBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
