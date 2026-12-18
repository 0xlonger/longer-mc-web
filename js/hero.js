/* ============================================================
   LongerMC · 首页随机 Hero 渲染
   配置在 /js/heroes.js（与 /embed/ 推荐卡共用一份），
   文案在语言包（hero.<id>.title / subtitle），构建时内联为 window.LMC_I18N
   ============================================================ */
(function () {
  'use strict';

  var HEROES = window.LMC_HEROES || [];
  if (!HEROES.length) return;

  var item = HEROES[Math.floor(Math.random() * HEROES.length)];
  var root = document.documentElement;

  root.style.setProperty('--hero-image-landscape', 'url("' + item.landscape + '")');
  root.style.setProperty('--hero-image-portrait',  'url("' + item.portrait + '")');

  // 预加载当前屏幕方向实际会用到的那张图
  var portrait = window.matchMedia && window.matchMedia('(orientation: portrait)').matches;
  var link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = portrait ? item.portrait : item.landscape;
  document.head.appendChild(link);

  // 两行文字与图片配套；脚本紧跟在 h1 后执行，不会闪默认文案
  function text(suffix) {
    return window.LMC_T ? window.LMC_T('hero.' + item.id + '.' + suffix) : '';
  }
  var titleEl = document.getElementById('heroTitle');
  var subEl = document.getElementById('heroSubtitle');
  if (titleEl && text('title')) titleEl.textContent = text('title');
  if (subEl && text('subtitle')) subEl.textContent = text('subtitle');
})();
