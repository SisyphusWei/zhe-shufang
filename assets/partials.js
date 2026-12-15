// 哲书房 · 公共布局组件：顶部导航 + 页脚
// 全站只需在此维护；页面通过 <body data-page="home|concept|books|video|forum"> 指定高亮项。
(function () {
  var NAV = [
    { key: 'home', label: '首页', href: 'index.html' },
    { key: 'concept', label: '概念', href: 'concepts.html' },
    { key: 'books', label: '书目', href: 'books.html' },
    { key: 'video', label: '视频', href: 'video.html' },
    { key: 'forum', label: '论坛', href: 'forum.html' }
  ];

  var active = document.body.getAttribute('data-page') || '';

  var links = NAV.map(function (item) {
    var isActive = item.key === active;
    return '<a href="' + item.href + '"' +
      (isActive ? ' class="active" aria-current="page"' : '') + '>' +
      item.label + '</a>';
  }).join('');

  var header = document.getElementById('site-header');
  if (header) {
    header.innerHTML =
      '<div class="container nav-inner">' +
        '<a class="brand" href="index.html"><span class="mark">哲</span>哲书房</a>' +
        '<nav class="nav-links">' + links + '</nav>' +
        '<div class="nav-actions">' +
          '<button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换到深色模式" aria-pressed="false">' +
            '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
            '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>' +
          '</button>' +
          '<button class="nav-toggle" aria-label="菜单"><span></span></button>' +
        '</div>' +
      '</div>';
  }

  // 深色模式切换：状态写入 localStorage，由 <head> 中的 theme.js 提前恢复
  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    var root = document.documentElement;
    var syncTheme = function () {
      var dark = root.getAttribute('data-theme') === 'dark';
      themeToggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
      themeToggle.setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
    };
    syncTheme();
    themeToggle.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') === 'dark';
      if (dark) { root.removeAttribute('data-theme'); }
      else { root.setAttribute('data-theme', 'dark'); }
      try { localStorage.setItem('zhe-theme', dark ? 'light' : 'dark'); } catch (e) {}
      syncTheme();
    });
  }

  var footer = document.getElementById('site-footer');
  if (footer) footer.textContent = '哲书房 · 与你一起慢慢读哲学';

  // 全站动效层：Lenis / GSAP / 光标 / 倾斜；CDN 不可用时自动降级
  if (!document.querySelector('script[src="assets/motion.js"]')) {
    var motion = document.createElement('script');
    motion.src = 'assets/motion.js';
    document.body.appendChild(motion);
  }
})();
