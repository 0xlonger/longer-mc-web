/* ============================================================
   LongerMC · 随机 Hero 共享配置
   首页 /index.html 与可嵌入推荐卡 /embed/ 共用这一份；
   以后加图只改这里，两处同时生效。

   每项字段：
     landscape  横屏图片路径
     portrait   竖屏图片路径（目前只有横屏图，填同一路径即可）
     title      第一行文字（首页 h1 第一行 / 卡片 wordmark）
     subtitle   第二行文字（首页绿色高亮行 / 卡片 h3）

   加图示例：把图片放进 assets/images/backgrounds/hero/，再往数组里加一项：
     {
       landscape: '/assets/images/backgrounds/hero/新图.webp',
       portrait:  '/assets/images/backgrounds/hero/新图.webp',
       title:     'LongerMC',
       subtitle:  '新副标题'
     }
   ============================================================ */
(function () {
  'use strict';

  window.LMC_HEROES = [
    {
      landscape: '/assets/images/backgrounds/hero/hero-1.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-1.webp',
      title:     'LongerMC',
      subtitle:  '生存服务器'
    },
    {
      landscape: '/assets/images/backgrounds/hero/hero-2.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-2.webp',
      title:     'LongerMC',
      subtitle:  '生存服务器'
    },
    {
      landscape: '/assets/images/backgrounds/hero/hero-3.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-3.webp',
      title:     'LongerMC',
      subtitle:  '生存服务器'
    },
    {
      landscape: '/assets/images/backgrounds/hero/hero-4.webp',
      portrait:  '/assets/images/backgrounds/hero/hero-4.webp',
      title:     '鸢尾原初',
      subtitle:  '車回瑟鼓'
    }
  ];
})();
