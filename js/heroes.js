/* ============================================================
   LongerMC · 随机 Hero 共享配置
   首页 /index.html 与可嵌入推荐卡 /embed/ 共用这一份；
   以后加图只改这里，两处同时生效。

   每项字段：
     id         文案键，对应语言包里的 hero.<id>.title / hero.<id>.subtitle
     landscape  横屏图片路径
     portrait   竖屏图片路径（目前只有横屏图，填同一路径即可）

   文案不写在这里：多语言站点必须把界面文案集中在 i18n/*.json，
   否则中英文页面只能共用一份文字。
   ============================================================ */
(function () {
  'use strict';

  window.LMC_HEROES = [
    {
      id: 'h1',
      landscape: '/assets/images/backgrounds/hero/hero-1.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-1.webp'
    },
    {
      id: 'h2',
      landscape: '/assets/images/backgrounds/hero/hero-2.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-2.webp'
    },
    {
      id: 'h3',
      landscape: '/assets/images/backgrounds/hero/hero-3.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-3.webp'
    },
    {
      id: 'h4',
      landscape: '/assets/images/backgrounds/hero/hero-4.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-4.webp'
    }
  ];
})();
