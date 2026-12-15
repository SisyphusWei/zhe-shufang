// 哲书房 · 动效层：Lenis 平滑滚动 + GSAP ScrollTrigger + 光标/磁吸/倾斜/光晕
// 所有效果都有降级：CDN 不可用或 prefers-reduced-motion 时保持原样可用。
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error('timeout')); }, 4000);
    });
  }

  /* ---------- 标题逐字 ---------- */
  function splitChars(el) {
    var text = el.textContent.trim();
    el.textContent = '';
    el.setAttribute('aria-label', text);
    Array.prototype.forEach.call(text, function (ch, i) {
      var span = document.createElement('span');
      span.className = 'char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      span.style.setProperty('--i', i);
      el.appendChild(span);
    });
    el.classList.add('is-split');
  }

  /* ---------- Hero 背景交叉淡入 ---------- */
  function initHeroSlides() {
    var slides = document.querySelectorAll('.hero-slide');
    if (!slides.length) return;
    Array.prototype.forEach.call(slides, function (s) {
      var m = /url\(["']?(.*?)["']?\)/.exec(s.style.backgroundImage || '');
      if (m) { var img = new Image(); img.src = m[1]; }
    });
    if (reduceMotion || slides.length < 2) return;
    var index = 0;
    setInterval(function () {
      slides[index].classList.remove('is-active');
      index = (index + 1) % slides.length;
      slides[index].classList.add('is-active');
    }, 5000);
  }

  /* ---------- Hero 鼠标视差 ---------- */
  function initHeroMouseParallax() {
    var stage = document.querySelector('.hero-mouse');
    if (!stage) return;
    var MAX_X = 22, MAX_Y = 16;
    var tx = 0, ty = 0, cx = 0, cy = 0;

    function onMove(e) {
      var nx = (e.clientX / window.innerWidth - 0.5) * 2;
      var ny = (e.clientY / window.innerHeight - 0.5) * 2;
      tx = -nx * MAX_X;
      ty = -ny * MAX_Y;
    }
    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', function () { tx = 0; ty = 0; });

    (function loop() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      stage.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 鼠标光晕 ---------- */
  function initGlow() {
    var glow = document.createElement('div');
    glow.className = 'pointer-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    var x = window.innerWidth / 2, y = window.innerHeight / 3, cx = x, cy = y;
    document.addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; }, { passive: true });
    (function loop() {
      cx += (x - cx) * 0.06;
      cy += (y - cy) * 0.06;
      glow.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 自定义光标 ---------- */
  function initCursor() {
    document.documentElement.classList.add('has-cursor');
    var dot = document.createElement('div');
    dot.className = 'cursor-dot';
    var ring = document.createElement('div');
    ring.className = 'cursor-ring';
    var label = document.createElement('span');
    ring.appendChild(label);
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var dx = mx, dy = my, rx = mx, ry = my;

    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('mousedown', function () { document.documentElement.classList.add('cursor-press'); });
    document.addEventListener('mouseup', function () { document.documentElement.classList.remove('cursor-press'); });
    document.addEventListener('mouseleave', function () { document.documentElement.classList.add('cursor-out'); });
    document.addEventListener('mouseenter', function () { document.documentElement.classList.remove('cursor-out'); });

    var HOVER = 'a, button, .card, .book-card, .concept-card, .chip, .search input, .thread, .chapter-item';
    var current = null;
    document.addEventListener('mouseover', function (e) {
      var target = e.target.closest ? e.target.closest(HOVER) : null;
      if (!target) return;
      current = target;
      var text = target.getAttribute('data-cursor');
      if (!text) text = target.classList.contains('btn') ? 'View' : '阅读';
      label.textContent = text;
      ring.classList.add('is-hover');
    });
    document.addEventListener('mouseout', function (e) {
      var target = e.target.closest ? e.target.closest(HOVER) : null;
      if (!target || e.relatedTarget && target.contains(e.relatedTarget)) return;
      if (target === current) {
        current = null;
        ring.classList.remove('is-hover');
        label.textContent = '';
      }
    });

    (function loop() {
      dx += (mx - dx) * 0.55;
      dy += (my - dy) * 0.55;
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      dot.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) translate(-50%,-50%)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 按钮磁吸 ---------- */
  function initMagnetic() {
    var selector = '.btn, .search button, .theme-toggle';
    var active = null;
    function reset(el) {
      if (!el) return;
      el.style.transform = '';
    }
    document.addEventListener('mousemove', function (e) {
      var el = e.target.closest ? e.target.closest(selector) : null;
      if (active && active !== el) { reset(active); active = null; }
      if (!el) return;
      active = el;
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var dx = (e.clientX - cx) * 0.18;
      var dy = (e.clientY - cy) * 0.24;
      dx = Math.max(-9, Math.min(9, dx));
      dy = Math.max(-7, Math.min(7, dy));
      el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
    }, { passive: true });
    document.addEventListener('mouseleave', function () { reset(active); active = null; });
  }

  /* ---------- 卡片 3D 倾斜 ---------- */
  function initTilt() {
    var SELECTOR = '.book-card, .concept-card, .reading-card';
    var active = null;
    var glare = null;

    function clear(el) {
      if (!el) return;
      el.style.transform = '';
      el.classList.remove('is-tilting');
      var g = el.querySelector('.card-glare');
      if (g) g.style.opacity = '0';
    }

    document.addEventListener('mousemove', function (e) {
      var el = e.target.closest ? e.target.closest(SELECTOR) : null;
      if (active && active !== el) { clear(active); active = null; }
      if (!el) return;
      if (!glare || glare.parentNode !== el) {
        glare = el.querySelector('.card-glare');
        if (!glare) {
          glare = document.createElement('span');
          glare.className = 'card-glare';
          el.appendChild(glare);
        }
      }
      active = el;
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      var rx = (0.5 - py) * 8;
      var ry = (px - 0.5) * 10;
      el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-2px)';
      el.classList.add('is-tilting');
      glare.style.opacity = '1';
      glare.style.background = 'radial-gradient(circle at ' + (px * 100) + '% ' + (py * 100) + '%, rgba(255,255,255,0.22), transparent 55%)';
    }, { passive: true });
    document.addEventListener('mouseleave', function () { clear(active); active = null; });
  }

  /* ---------- 滚动显现（GSAP 优先，IntersectionObserver 兜底） ---------- */
  var revealStarted = false;
  function initRevealFallback() {
    if (revealStarted) return;
    revealStarted = true;
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* ---------- Lenis + GSAP ---------- */
  function initLibraries() {
    var libs = [
      loadScript('https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js'),
      loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js')
    ];
    Promise.all(libs).then(function () {
      return loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js');
    }).then(function () {
      startMotion(true);
    }).catch(function () {
      startMotion(false);
    });
  }

  function startMotion(hasLibs) {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    var LenisCtor = window.Lenis;

    // 标题入场
    if (hasLibs && gsap && document.querySelector('.display.is-split')) {
      gsap.from('.display .char', {
        yPercent: 110, opacity: 0, rotate: 4, filter: 'blur(6px)',
        duration: 0.9, ease: 'power3.out', stagger: 0.045
      });
    } else if (!hasLibs) {
      document.querySelectorAll('.display.is-split .char').forEach(function (el) {
        el.classList.add('char-in');
      });
    }

    if (hasLibs && gsap && ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);

      // 滚动显现：只接管尚未被兜底显现的元素
      document.querySelectorAll('[data-reveal]:not(.in)').forEach(function (el) {
        gsap.fromTo(el, { y: 32, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' }
        });
      });

      // Hero 视差：背景缓慢放大，文字更快滚走
      var hero = document.querySelector('.hero-full');
      if (hero) {
        var media = hero.querySelector('.hero-media');
        var inner = hero.querySelector('.hero-inner');
        if (media) {
          gsap.to(media, {
            scale: 1.1, yPercent: 6, ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
          });
        }
        if (inner) {
          gsap.to(inner, {
            yPercent: -34, opacity: 0, ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
          });
        }
      }

      // 安全网：首屏内仍未显现的元素强制显示，避免动画未触发导致内容不可见
      setTimeout(function () {
        document.querySelectorAll('[data-reveal]').forEach(function (el) {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            el.classList.add('in');
            gsap.set(el, { opacity: 1, y: 0 });
          }
        });
      }, 1200);

      // Lenis 与 ScrollTrigger 同步
      if (LenisCtor) {
        var lenis = new LenisCtor({ duration: 1.1, smoothWheel: true, wheelMultiplier: 1 });
        window.__lenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
        document.querySelectorAll('a[href^="#"]').forEach(function (a) {
          a.addEventListener('click', function (e) {
            if (a.closest && a.closest('.reader-toc')) return;
            var target = document.querySelector(a.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            lenis.scrollTo(target, { offset: -80 });
          });
        });
      }
    } else if (hasLibs && LenisCtor) {
      var lenis2 = new LenisCtor({ duration: 1.1, smoothWheel: true });
      window.__lenis = lenis2;
      (function raf(t) { lenis2.raf(t); requestAnimationFrame(raf); })(0);
    } else {
      initRevealFallback();
    }
  }

  ready(function () {
    document.documentElement.classList.add('js-motion');
    initHeroSlides();

    var title = document.getElementById('hero-title');
    if (title && !reduceMotion) splitChars(title);

    if (!reduceMotion && finePointer) {
      initHeroMouseParallax();
      initCursor();
      initGlow();
      initMagnetic();
      initTilt();
    }

    if (!reduceMotion) {
      initRevealFallback();
      initLibraries();
    } else {
      initRevealFallback();
    }
  });
})();
