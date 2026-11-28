/* ============================================================
   LongerMC · 随机 Hero
   每次打开页面从 HEROES 里随机抽一项，包含：
     landscape 横屏图 / portrait 竖屏图 / title + subtitle 两行配套文字
   加图：把图片放进 assets/images/backgrounds/hero/，再往数组里加一项；
        目前只有横屏图，portrait 填和 landscape 一样的路径即可。
   ============================================================ */
(function () {
  'use strict';

  var HEROES = [
    {
      landscape: '/assets/images/backgrounds/hero/hero.jpg',
      portrait:  '/assets/images/backgrounds/hero/hero.jpg',
      title:     'LongerMC',
      subtitle:  '生存服务器'
    }
  ];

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
  var titleEl = document.getElementById('heroTitle');
  var subEl = document.getElementById('heroSubtitle');
  if (titleEl) titleEl.textContent = item.title;
  if (subEl) subEl.textContent = item.subtitle;
})();
