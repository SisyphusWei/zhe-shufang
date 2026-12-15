// 尽早恢复主题，避免首屏闪白（在 <head> 中同步执行）
(function () {
  try {
    if (localStorage.getItem('zhe-theme') === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch (e) {}

  // 转场遮罩：在首帧之前就覆盖屏幕，避免新页面白闪；由 main.js 负责滑出
  try {
    var veil = document.createElement('div');
    veil.id = 'page-veil';
    veil.setAttribute('aria-hidden', 'true');
    veil.style.cssText =
      'position:fixed;left:0;top:0;right:0;bottom:0;z-index:9999;' +
      'background:#0A0A0A;transform:translateY(0);pointer-events:none;' +
      'will-change:transform;';
    document.documentElement.appendChild(veil);

    // 兜底：若 main.js 未执行，2.5 秒后自动收起，避免页面被永久遮住
    setTimeout(function () {
      if (veil.parentNode && veil.style.display !== 'none') {
        veil.style.transition = 'transform .3s ease';
        veil.style.transform = 'translateY(-100%)';
      }
    }, 2500);
  } catch (e) {}
})();
