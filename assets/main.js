// 哲书房 · 轻量交互：移动端导航折叠 + 论坛筛选（内容由 data.js 渲染）
(function () {
  // 移动端导航折叠
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      links.classList.toggle('open');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('open'); });
    });
  }

  // 论坛：板块 + 书/概念筛选。帖子是异步渲染的，因此实时查询节点并用事件委托绑定。
  var activeBoard = '';

  function applyFilters() {
    var bookSelect = document.getElementById('filter-book');
    var conceptSelect = document.getElementById('filter-concept');
    var book = bookSelect ? bookSelect.value : '';
    var concept = conceptSelect ? conceptSelect.value : '';

    document.querySelectorAll('.thread[data-board]').forEach(function (thread) {
      var matchBoard = !activeBoard || thread.getAttribute('data-board') === activeBoard;
      var matchBook = !book || thread.getAttribute('data-book') === book;
      var matchConcept = !concept || (thread.getAttribute('data-concepts') || '').indexOf(concept) !== -1;
      thread.style.display = (matchBoard && matchBook && matchConcept) ? '' : 'none';
    });
  }

  document.addEventListener('click', function (e) {
    var tab = e.target.closest ? e.target.closest('.board-item[data-board]') : null;
    if (!tab) return;
    document.querySelectorAll('.board-item[data-board]').forEach(function (item) {
      item.classList.remove('active');
    });
    tab.classList.add('active');
    activeBoard = tab.getAttribute('data-board') || '';
    applyFilters();
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'filter-book' || e.target.id === 'filter-concept') applyFilters();
  });
})();

/* ---------- 全站搜索：书籍 / 概念 / 帖子 分组 + 关键词高亮 ---------- */
(function () {
  var results = document.getElementById('results');
  if (!results || !window.ZheData) return;

  var q = (new URLSearchParams(location.search).get('q') || '').trim();
  var input = document.getElementById('q');
  var empty = document.getElementById('empty');
  var hotBlock = document.getElementById('hot-block');
  var titleEl = document.getElementById('result-title');
  var countEl = document.getElementById('result-count');
  if (input) input.value = q;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function hl(text, needle) {
    var raw = String(text == null ? '' : text);
    if (!needle) return esc(raw);
    var parts = raw.split(new RegExp('(' + escapeReg(needle) + ')', 'gi'));
    return parts.map(function (part, i) {
      return i % 2 ? '<mark class="hl">' + esc(part) + '</mark>' : esc(part);
    }).join('');
  }
  function hit(hay, needle) { return String(hay).toLowerCase().indexOf(needle) !== -1; }

  window.ZheData.load('books').then(function (b) {
    return window.ZheData.load('concepts').then(function (c) {
      return window.ZheData.load('forum').then(function (f) { render(b, c, f); });
    });
  }).catch(function () {
    if (empty) { empty.hidden = false; empty.textContent = '数据加载失败，请通过本地服务器访问页面。'; }
  });

  function render(booksData, conceptsData, forumData) {
    var books = booksData.books || [];
    var concepts = conceptsData.concepts || [];
    var threads = forumData.threads || [];
    var total = books.length + concepts.length + threads.length;

    if (!q) {
      titleEl.textContent = '输入关键词开始检索';
      countEl.textContent = '共 ' + total + ' 条资料';
      if (hotBlock) {
        hotBlock.hidden = false;
        document.getElementById('hot-list').innerHTML = ['理想国', '无知之知', '洞穴比喻', '绝对命令'].map(function (word) {
          return '<a class="thread" href="search.html?q=' + encodeURIComponent(word) + '">' +
            '<div class="thread-title">' + esc(word) + '</div>' +
            '<div class="thread-meta"><span class="tag">热门</span><span>查看相关书目、概念与讨论</span></div></a>';
        }).join('');
      }
      return;
    }

    if (hotBlock) hotBlock.hidden = true;
    var needle = q.toLowerCase();
    titleEl.innerHTML = '“' + esc(q) + '”的检索结果';
    document.title = q + ' · 搜索 — 哲书房';

    var bookHits = books.filter(function (b) {
      var chapters = (b.chapters || []).map(function (c) {
        return [c.title, c.summary, c.citation].concat(c.concepts || []).join(' ');
      }).join(' ');
      return hit([b.title, b.author, b.field, b.era, (b.concepts || []).join(' '), chapters].join(' '), needle);
    }).map(function (b) {
      var sub = [b.author, b.field].filter(Boolean).join(' · ');
      return {
        href: 'book.html?book=' + encodeURIComponent(b.id),
        titleHtml: hl('《' + b.title + '》', q),
        subHtml: hl(sub, q)
      };
    });

    var conceptHits = concepts.filter(function (c) {
      return hit([c.title, c.philosopher, c.category, c.definition, (c.relatedConcepts || []).join(' '), c.source && c.source.book].join(' '), needle);
    }).map(function (c) {
      var sub = [c.philosopher, c.category].filter(Boolean).join(' · ');
      return {
        href: 'concept.html?id=' + encodeURIComponent(c.id),
        titleHtml: hl(c.title, q),
        subHtml: hl(sub, q)
      };
    });

    var threadHits = threads.filter(function (t) {
      return hit([t.title, t.tag, t.author, t.board, (t.concepts || []).join(' '), t.topic].join(' '), needle);
    }).map(function (t) {
      var sub = [t.tag, t.author, t.lastReply].filter(Boolean).join(' · ');
      return {
        href: t.topic ? 'forum.html?topic=' + encodeURIComponent(t.topic) : (t.href || 'forum.html'),
        titleHtml: hl(t.title, q),
        subHtml: hl(sub, q)
      };
    });

    var groups = [
      { name: '书籍', items: bookHits },
      { name: '概念', items: conceptHits },
      { name: '帖子', items: threadHits }
    ];
    var sum = bookHits.length + conceptHits.length + threadHits.length;
    countEl.textContent = '共 ' + sum + ' 条 · 书籍 ' + bookHits.length + ' / 概念 ' + conceptHits.length + ' / 帖子 ' + threadHits.length;

    if (!sum) {
      results.innerHTML = '';
      empty.hidden = false;
      empty.innerHTML = '没有找到与“' + esc(q) + '”相关的内容。试试：理想国、无知之知、洞穴比喻、绝对命令。';
      return;
    }

    empty.hidden = true;
    results.innerHTML = groups.filter(function (g) { return g.items.length; }).map(function (g) {
      return '<div class="result-group">' +
        '<h3>' + g.name + '<span>' + g.items.length + '</span></h3>' +
        g.items.map(function (item) {
          return '<a class="thread" href="' + esc(item.href) + '">' +
            '<div class="thread-title">' + item.titleHtml + '</div>' +
            '<div class="thread-meta"><span class="tag">' + g.name + '</span><span>' + item.subHtml + '</span></div>' +
            '</a>';
        }).join('') +
        '</div>';
    }).join('');
  }
})();

/* ---------- 论坛：localStorage 发帖与点赞 ---------- */
(function () {
  var list = document.getElementById('thread-list');
  var form = document.getElementById('post-form');
  if (!list && !form) return;

  var POSTS_KEY = 'zhe-posts';
  var LIKES_KEY = 'zhe-likes';

  function read(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function storedPosts() {
    var v = read(POSTS_KEY, []);
    return Array.isArray(v) ? v : [];
  }
  function likeMap() {
    var v = read(LIKES_KEY, {});
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }

  function threadHTML(t) {
    return '<div class="thread" data-user="1" data-id="' + esc(t.id) + '" data-board="' + esc(t.board) + '" data-book="' + esc(t.book) + '" data-concepts="">' +
      '<a class="thread-link" href="' + esc(t.href || 'forum.html') + '">' +
        '<div class="thread-title">' + esc(t.title) + '</div>' +
        '<div class="thread-meta"><span class="tag">' + esc(t.tag) + '</span><span>作者 · ' + esc(t.author) + '</span><span>最后回复 · ' + esc(t.lastReply) + '</span></div>' +
      '</a>' +
      '<button class="like-btn" type="button" aria-pressed="false"><span class="like-icon">♡</span><span class="like-count">0</span></button>' +
    '</div>';
  }

  function syncLikes() {
    var map = likeMap();
    Array.prototype.forEach.call(document.querySelectorAll('.thread[data-id]'), function (row) {
      var id = row.getAttribute('data-id');
      var btn = row.querySelector('.like-btn');
      if (!btn) return;
      var entry = map[id] || { count: 0, liked: false };
      btn.classList.toggle('is-liked', !!entry.liked);
      btn.setAttribute('aria-pressed', entry.liked ? 'true' : 'false');
      var icon = btn.querySelector('.like-icon');
      var num = btn.querySelector('.like-count');
      if (icon) icon.textContent = entry.liked ? '♥' : '♡';
      if (num) num.textContent = entry.count || 0;
    });
  }

  function mountUserPosts() {
    if (!list) return;
    Array.prototype.forEach.call(list.querySelectorAll('.thread[data-user="1"]'), function (el) {
      el.parentNode.removeChild(el);
    });
    var posts = storedPosts();
    if (!posts.length) return;
    list.insertAdjacentHTML('afterbegin', posts.map(threadHTML).join(''));

    // 板块计数：以 JSON 渲染时的数字为基数，避免重复叠加
    function bump(el, add) {
      if (!el) return;
      if (el.dataset.base == null) el.dataset.base = el.textContent || '0';
      el.textContent = (parseInt(el.dataset.base, 10) || 0) + add;
    }
    var counts = {};
    posts.forEach(function (p) { counts[p.board] = (counts[p.board] || 0) + 1; });
    Object.keys(counts).forEach(function (board) {
      bump(document.querySelector('.board-item[data-board="' + board + '"] .count'), counts[board]);
    });
    bump(document.querySelector('.board-item[data-board=""] .count'), posts.length);
  }

  function enhance() {
    mountUserPosts();
    syncLikes();
  }

  document.addEventListener('zhe:forum-rendered', enhance);
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.like-btn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var row = btn.closest('.thread');
    var id = row && row.getAttribute('data-id');
    if (!id) return;
    var map = likeMap();
    var entry = map[id] || { count: 0, liked: false };
    entry.liked = !entry.liked;
    entry.count = Math.max(0, (entry.count || 0) + (entry.liked ? 1 : -1));
    map[id] = entry;
    write(LIKES_KEY, map);
    syncLikes();
  });

  if (form) {
    var msg = document.getElementById('post-msg');
    var submitBtn = document.getElementById('submit-btn');

    // 从阅读页选中文字跳转过来时，预填原文与标题
    var qs = new URLSearchParams(location.search);
    var preQuote = qs.get('quote');
    if (preQuote) {
      var quoteField = form.querySelector('[name="quote"]');
      var titleField = form.querySelector('[name="title"]');
      var bookField = form.querySelector('[name="book"]');
      if (quoteField) quoteField.value = preQuote;
      if (titleField && !titleField.value) titleField.value = '关于原文中一段话的讨论';
      if (bookField && !bookField.value) bookField.value = qs.get('book') || '《申辩篇》';
      setTimeout(function () { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var fd = new FormData(form);
      var boardText = String(fd.get('board') || '');
      var board = /共读/.test(boardText) ? 'read' : /视频/.test(boardText) ? 'video' : /交锋/.test(boardText) ? 'debate' : 'qa';
      var bookText = String(fd.get('book') || '').trim();
      var postId = 'u-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
      var post = {
        id: postId,
        board: board,
        title: String(fd.get('title') || '').trim(),
        tag: bookText ? (bookText.length > 24 ? bookText.slice(0, 24) + '…' : bookText) : '我的帖子',
        author: '我',
        lastReply: '刚刚',
        replies: 0,
        book: bookText,
        concepts: [],
        topic: '',
        href: 'thread.html?id=' + encodeURIComponent(postId),
        createdAt: Date.now(),
        content: {
          quote: String(fd.get('quote') || '').trim(),
          understanding: String(fd.get('understanding') || '').trim(),
          blocked: String(fd.get('blocked') || '').trim(),
          refs: String(fd.get('refs') || '').trim()
        }
      };
      var arr = storedPosts();
      arr.unshift(post);
      write(POSTS_KEY, arr.slice(0, 50));
      if (msg) {
        msg.style.display = 'block';
        msg.innerHTML = '已发布，已保存到本机。返回 <a href="forum.html" style="text-decoration:underline;">论坛列表</a> 查看。';
      }
      if (submitBtn) { submitBtn.textContent = '已发布'; }
      form.reset();
    });
  }

  /* 论坛页：发帖弹窗（同样写入 localStorage） */
  (function () {
    var overlay = document.getElementById('post-modal');
    var modalForm = document.getElementById('post-form-modal');
    var openBtn = document.getElementById('open-post');
    var closeBtn = document.getElementById('close-post');
    if (!overlay || !modalForm || !openBtn) return;

    function open() {
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      var t = modalForm.querySelector('[name="title"]');
      if (t) t.focus();
    }
    function close() {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    modalForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!modalForm.checkValidity()) { modalForm.reportValidity(); return; }

      var fd = new FormData(modalForm);
      var board = String(fd.get('board') || 'qa');
      var title = String(fd.get('title') || '').trim();
      if (!title) return;

      var postId = 'u-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
      var post = {
        id: postId,
        board: board,
        title: title,
        tag: '我的帖子',
        author: '我',
        lastReply: '刚刚',
        replies: 0,
        book: '',
        concepts: [],
        topic: '',
        href: 'thread.html?id=' + encodeURIComponent(postId),
        createdAt: Date.now(),
        content: { understanding: String(fd.get('body') || '').trim() }
      };

      var arr = storedPosts();
      arr.unshift(post);
      write(POSTS_KEY, arr.slice(0, 50));

      mountUserPosts();
      syncLikes();
      modalForm.reset();
      close();

      openBtn.textContent = '已发布 ✓';
      setTimeout(function () { openBtn.textContent = '＋ 发帖'; }, 1800);
      if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  })();
})();

/* ---------- 章节页：阅读工具栏交互 ---------- */
(function () {
  var bar = document.getElementById('read-toolbar');
  if (!bar) return;

  var root = document.documentElement;
  var label = document.getElementById('read-size-label');
  var SIZES = [90, 100, 110, 120, 130];
  var SKEY = 'zhe-read-size';
  var TKEY = 'zhe-read-theme';

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var size = parseInt(get(SKEY), 10);
  if (SIZES.indexOf(size) === -1) size = 100;

  function applySize(value, persist) {
    root.style.setProperty('--read-zoom', String(value / 100));
    if (label) label.textContent = value + '%';
    if (persist) set(SKEY, value);
  }
  applySize(size, false);

  var themes = ['light', 'sepia', 'dark'];
  var theme = get(TKEY) || '';
  if (themes.indexOf(theme) === -1) theme = '';

  function applyTheme(value, persist) {
    if (value) root.setAttribute('data-read', value);
    else root.removeAttribute('data-read');
    Array.prototype.forEach.call(bar.querySelectorAll('.rt-dot'), function (dot) {
      dot.classList.toggle('is-active', dot.getAttribute('data-read-theme') === value);
    });
    if (persist) set(TKEY, value);
  }
  applyTheme(theme, false);

  bar.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;

    var action = btn.getAttribute('data-read-action');
    if (action) {
      var i = SIZES.indexOf(size);
      if (action === 'inc') i = Math.min(SIZES.length - 1, i + 1);
      else i = Math.max(0, i - 1);
      size = SIZES[i];
      applySize(size, true);
      return;
    }

    var next = btn.getAttribute('data-read-theme');
    if (next) {
      theme = next === theme ? '' : next;
      applyTheme(theme, true);
    }
  });
})();

/* ---------- 视频页：时间戳定位 + 文字稿逐字浮现 ---------- */
(function () {
  var frame = document.getElementById('video-frame');
  var stamps = document.querySelectorAll('.ts');
  var segs = document.querySelectorAll('.seg');
  if (!frame || !stamps.length) return;

  var toast = document.getElementById('video-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'video-toast';
    toast.id = 'video-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  var timer = null;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function announce(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 3000);
  }

  // 把段落文字拆成逐字 span，保留内部链接与高亮
  function typeify(seg) {
    if (seg.dataset.typed === '1') return;
    var p = seg.querySelector('p');
    if (!p) return;
    var index = 0;

    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          Array.prototype.forEach.call(child.nodeValue, function (ch) {
            if (/\s/.test(ch)) {
              frag.appendChild(document.createTextNode(ch));
              return;
            }
            var span = document.createElement('span');
            span.className = 'ch';
            span.style.setProperty('--i', Math.min(index, 90));
            span.textContent = ch;
            index += 1;
            frag.appendChild(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains('ts')) {
          walk(child);
        }
      });
    })(p);

    seg.dataset.typed = '1';
  }

  function reveal(seg) {
    typeify(seg);
    seg.classList.add('is-typed');
  }

  if (!reduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(segs, function (seg) { io.observe(seg); });
  } else {
    Array.prototype.forEach.call(segs, reveal);
  }

  function seek(sec) {
    try {
      // 通用尝试：YouTube / 部分第三方播放器可识别；B 站会忽略
      frame.contentWindow.postMessage(JSON.stringify({ command: 'seek', seconds: sec, time: sec }), '*');
      frame.contentWindow.postMessage({ event: 'command', func: 'seekTo', args: [sec, true] }, '*');
    } catch (e) {}
  }

  Array.prototype.forEach.call(stamps, function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var sec = parseInt(btn.getAttribute('data-time'), 10) || 0;

      Array.prototype.forEach.call(stamps, function (other) { other.classList.remove('is-active'); });
      btn.classList.add('is-active');
      Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (seg) { seg.classList.remove('is-active'); });

      var seg = btn.closest('.seg');
      if (seg) {
        reveal(seg);
        seg.classList.add('is-active');
      }

      seek(sec);
      announce('已定位到第 ' + btn.textContent.trim() + ' 段落，建议拖动视频进度条');
    });
  });
})();

/* ---------- 页面转场遮罩 ---------- */
(function () {
  var veil = document.getElementById('page-veil');
  if (!veil) return;

  var EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  var DURATION = 460;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function reveal() {
    if (reduced) { veil.style.display = 'none'; return; }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        veil.style.transition = 'transform ' + DURATION + 'ms ' + EASE;
        veil.style.transform = 'translateY(-100%)';
        setTimeout(function () {
          veil.style.display = 'none';
          veil.style.pointerEvents = 'none';
        }, DURATION + 40);
      });
    });
  }
  reveal();

  function leave(href) {
    if (reduced) { window.location.href = href; return; }
    veil.style.display = 'block';
    veil.style.pointerEvents = 'auto';
    veil.style.transition = 'none';
    veil.style.transform = 'translateY(100%)';
    void veil.offsetHeight;
    veil.style.transition = 'transform ' + DURATION + 'ms ' + EASE;
    veil.style.transform = 'translateY(0)';
    setTimeout(function () { window.location.href = href; }, DURATION + 20);
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;

    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return;

    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
    if (/\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4)$/i.test(url.pathname)) return;

    e.preventDefault();
    leave(url.href);
  });
})();


/* ---------- 原书阅读页：TXT + 目录 + 字号 + 选区讨论 ---------- */
(function () {
  var article = document.getElementById('reader');
  if (!article) return;

  var bar = document.getElementById('reader-toolbar');
  var label = document.getElementById('reader-size-label');
  var sideNav = document.getElementById('reader-toc');
  var drawerNav = document.getElementById('toc-drawer-nav');
  var fab = document.getElementById('toc-fab');
  var drawer = document.getElementById('toc-drawer');
  var scrim = document.getElementById('toc-scrim');
  var closeBtn = document.getElementById('toc-close');
  var bubble = document.getElementById('sel-bubble');
  var bubbleBtn = document.getElementById('sel-action');
  var selectedText = '';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 目录锚点滚动：优先交给 Lenis，未加载时用 rAF 缓动兜底 */
  function scrollToTarget(target) {
    var top = Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - 88);
    if (reduced) { window.scrollTo(0, top); return; }
    var start = window.pageYOffset;
    var dist = top - start;
    var duration = 620;
    var t0 = performance.now();
    var timer = setInterval(function () {
      var p = Math.min(1, (performance.now() - t0) / duration);
      var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start + dist * eased);
      if (p >= 1) clearInterval(timer);
    }, 16);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 字号 */
  var KEY = 'zhe-reader-size';
  var MIN = 15;
  var MAX = 26;
  var size;
  try { size = parseInt(localStorage.getItem(KEY), 10); } catch (e) { size = NaN; }
  if (!(size >= MIN && size <= MAX)) size = 18;

  function applySize(value, persist) {
    article.style.setProperty('--reader-size', value + 'px');
    if (label) label.textContent = value;
    if (persist) { try { localStorage.setItem(KEY, value); } catch (e) {} }
  }
  applySize(size, false);

  /* 阅读背景：米白 / 护眼绿 / 暗黑 */
  var BG_KEY = 'zhe-reader-bg';
  var bg = 'cream';
  try {
    var savedBg = localStorage.getItem(BG_KEY);
    if (savedBg === 'cream' || savedBg === 'green' || savedBg === 'dark') bg = savedBg;
  } catch (e) {}

  function applyBg(mode, persist) {
    document.documentElement.setAttribute('data-reader-bg', mode);
    Array.prototype.forEach.call(document.querySelectorAll('.rt-dot[data-reader-bg]'), function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-reader-bg') === mode);
    });
    if (persist) { try { localStorage.setItem(BG_KEY, mode); } catch (e) {} }
  }
  applyBg(bg, false);

  if (bar) {
    bar.addEventListener('click', function (e) {
      var dot = e.target.closest ? e.target.closest('.rt-dot[data-reader-bg]') : null;
      if (dot) {
        applyBg(dot.getAttribute('data-reader-bg'), true);
        return;
      }
      var btn = e.target.closest ? e.target.closest('[data-reader]') : null;
      if (!btn) return;
      size = Math.max(MIN, Math.min(MAX, size + (btn.getAttribute('data-reader') === 'inc' ? 1 : -1)));
      applySize(size, true);
    });
  }

  /* 顶部阅读进度条 */
  var progressBar = document.getElementById('read-progress');
  var progressFill = progressBar ? progressBar.querySelector('span') : null;

  function paintProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? (window.pageYOffset || document.documentElement.scrollTop) / max : 1;
    ratio = Math.min(1, Math.max(0, ratio));
    if (progressFill) progressFill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
  }

  if (progressBar) {
    window.addEventListener('scroll', paintProgress, { passive: true });
    window.addEventListener('resize', paintProgress);
    paintProgress();
  }

  /* 抽屉 */
  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    if (scrim) scrim.hidden = false;
    if (fab) fab.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    if (scrim) scrim.hidden = true;
    if (fab) fab.setAttribute('aria-expanded', 'false');
  }
  if (fab) fab.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (scrim) scrim.addEventListener('click', closeDrawer);

  /* 正文 + 目录 */
  var params = new URLSearchParams(location.search);
  var bookId = params.get('book') || 'apology';
  var findTerm = params.get('find') || '';
  var bookTitle = '《申辩篇》';
  var chapterMode = false;
  var chapterNote = '';
  var chapters = [];
  var chapterIndex = 0;
  var showChapter = null;
  var pager = document.getElementById('reader-pager');
  var pagerLabel = document.getElementById('reader-pager-label');
  var pagerPrev = document.getElementById('reader-prev');
  var pagerNext = document.getElementById('reader-next');

  function setNote(text) {
    var old = document.getElementById('reader-note');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var note = document.createElement('p');
    note.className = 'reader-note';
    note.id = 'reader-note';
    note.textContent = text;
    article.insertAdjacentElement('afterend', note);
  }

  function buildToc(items) {
    var navHTML = items.map(function (item) {
      return '<a href="#' + esc(item.id) + '" data-target="' + esc(item.id) + '">' + esc(item.title) + '</a>';
    }).join('');
    if (sideNav) sideNav.innerHTML = navHTML;
    if (drawerNav) drawerNav.innerHTML = navHTML;
  }

  function markActive(index) {
    Array.prototype.forEach.call(document.querySelectorAll('.reader-toc a'), function (a, i) {
      a.classList.toggle('is-active', i === index);
    });
  }

  function fetchText(src) {
    return fetch(src).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    });
  }

  Promise.all([
    fetch('data/books.json').then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }),
    fetch('data/book-texts.json').then(function (res) {
      return res.ok ? res.json() : {};
    }).catch(function () { return {}; })
  ]).then(function (res) {
    var data = res[0];
    var manifests = res[1] || {};
    var book = (data.books || []).filter(function (b) { return b.id === bookId; })[0] || {};
    if (book.title) bookTitle = '《' + book.title + '》';

    // 若该书已用脚本拆章，则进入分章模式：每次只请求一章
    var entry = manifests[bookId];
    if (entry && entry.chapters && entry.chapters.length) {
      startChapterMode(book, entry);
      return;
    }

    var toc = book.toc || [];
    if (!book.text) {
      article.innerHTML = '<p class="reader-status">这本书还没有可在线阅读的原文。可以先看<a class="text-link" href="book.html?book=' +
        encodeURIComponent(bookId) + '">书目详情与目录 →</a></p>';
      return;
    }
    return fetchText(book.text).then(function (text) {
      render(text, toc);
      paintProgress();
      if (findTerm && !hitParagraph(findTerm)) {
        showReaderToast('原文中没有找到“' + findTerm + '”');
      }
    });
  }).catch(function (err) {
    article.innerHTML = '<p class="reader-status">文本载入失败（' + esc(err.message) + '）。请通过本地服务器访问，并确认 assets/books/apology.txt 存在。</p>';
  });

  /* ---------- 分章模式：一次只加载一章 ---------- */
  function startChapterMode(book, entry) {
    chapterMode = true;
    chapters = entry.chapters;
    chapterNote = entry.note || '';
    bookTitle = book.title ? '《' + book.title + '》' : (entry.title ? '《' + entry.title + '》' : bookTitle);

    var idx = parseInt(params.get('ch'), 10);
    if (isNaN(idx)) idx = 1;
    idx = Math.max(1, Math.min(idx, chapters.length)) - 1;

    buildToc(chapters.map(function (c, i) {
      return { id: 'chapter-' + (i + 1), title: c.title };
    }));
    if (pager) pager.hidden = false;

    showChapter = function (i, done) {
      chapterIndex = Math.max(0, Math.min(i, chapters.length - 1));
      var ch = chapters[chapterIndex];
      fetchText(ch.file).then(function (text) {
        renderChapterText(text, ch.title);
        markActive(chapterIndex);
        if (pagerLabel) pagerLabel.textContent = '第 ' + (chapterIndex + 1) + ' / ' + chapters.length + ' 章';
        if (pagerPrev) pagerPrev.disabled = chapterIndex === 0;
        if (pagerNext) pagerNext.disabled = chapterIndex === chapters.length - 1;
        hideBubble();
        try {
          history.replaceState(null, '', 'read.html?book=' + encodeURIComponent(bookId) + '&ch=' + (chapterIndex + 1));
        } catch (e) {}
        window.scrollTo(0, 0);
        paintProgress();
        if (typeof done === 'function') done();
      }).catch(function (err) {
        article.innerHTML = '<p class="reader-status">本章载入失败（' + esc(err.message) + '）。</p>';
      });
    };

    if (pagerPrev) pagerPrev.addEventListener('click', function () { if (showChapter) showChapter(chapterIndex - 1); });
    if (pagerNext) pagerNext.addEventListener('click', function () { if (showChapter) showChapter(chapterIndex + 1); });

    showChapter(idx, function () {
      if (findTerm) locateAcrossChapters(findTerm);
    });
  }

  function renderChapterText(text, title) {
    var lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line.length > 0; });

    var html = ['<h2 class="reader-h2">' + esc(title) + '</h2>'];
    lines.forEach(function (line) { html.push('<p>' + esc(line) + '</p>'); });
    article.innerHTML = html.join('');

    var chars = lines.join('').length;
    setNote('第 ' + (chapterIndex + 1) + ' / ' + chapters.length + ' 章 · 约 ' + chars + ' 字 · 每章单独加载' + (chapterNote ? ' · ' + chapterNote : ''));
    paintProgress();
  }

  /* 目录点击：分章切换 / 页内锚点 */
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('.reader-toc a') : null;
    if (!link) return;
    e.preventDefault();
    closeDrawer();

    if (chapterMode) {
      var sideLinks = Array.prototype.slice.call(document.querySelectorAll('#reader-toc a'));
      var i = sideLinks.indexOf(link);
      if (i === -1) i = Array.prototype.slice.call(document.querySelectorAll('#toc-drawer-nav a')).indexOf(link);
      if (showChapter) showChapter(i);
      return;
    }

    var target = document.getElementById(link.getAttribute('data-target'));
    if (!target) return;
    if (window.__lenis && typeof window.__lenis.scrollTo === 'function') {
      window.__lenis.scrollTo(target, { offset: -88, duration: reduced ? 0 : 0.9 });
    } else {
      scrollToTarget(target);
    }
    Array.prototype.forEach.call(document.querySelectorAll('.reader-toc a'), function (a) {
      a.classList.toggle('is-active', a === link);
    });
  });

  /* 阅读定位：?find=概念名 */
  var readerToast = document.createElement('div');
  readerToast.className = 'read-toast';
  readerToast.setAttribute('role', 'status');
  document.body.appendChild(readerToast);
  var readerToastTimer = null;

  function showReaderToast(text) {
    readerToast.textContent = text;
    readerToast.classList.add('show');
    clearTimeout(readerToastTimer);
    readerToastTimer = setTimeout(function () { readerToast.classList.remove('show'); }, 2800);
  }

  function hitParagraph(term) {
    var needle = String(term || '').replace(/[《》“”「」『』\s]/g, '');
    if (!needle) return false;
    var ps = article.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var hay = ps[i].textContent.replace(/[《》“”「」『』\s]/g, '');
      if (hay.indexOf(needle) !== -1) {
        var hit = ps[i];
        hit.classList.add('is-hit');
        setTimeout(function () { scrollToTarget(hit); }, 80);
        showReaderToast('已定位到提及“' + term + '”的段落');
        return true;
      }
    }
    return false;
  }

  function locateAcrossChapters(term) {
    if (hitParagraph(term)) return;
    var tryIndex = 0;
    (function next() {
      if (tryIndex >= chapters.length) {
        showReaderToast('原文中没有找到“' + term + '”');
        return;
      }
      var idx = tryIndex++;
      if (idx === chapterIndex) { next(); return; }
      fetchText(chapters[idx].file).then(function (text) {
        if (text.indexOf(term) !== -1) {
          showChapter(idx, function () { hitParagraph(term); });
        } else {
          next();
        }
      }).catch(next);
    })();
  }

  function render(text, toc) {
    var lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line.length > 0; });

    var html = [];
    var headings = [];
    var sec = -1;

    lines.forEach(function (line, index) {
      if (line.indexOf('## ') === 0) {
        sec += 1;
        var title = line.slice(3).trim();
        var entry = toc[sec] || { id: 'sec-' + sec, title: title };
        headings.push({ id: entry.id, title: title });
        html.push('<h2 class="reader-h2" id="' + esc(entry.id) + '">' + esc(title) + '</h2>');
      } else if (index === 0) {
        html.push('<p class="reader-title">' + esc(line) + '</p>');
      } else {
        html.push('<p>' + esc(line) + '</p>');
      }
    });
    article.innerHTML = html.join('');

    var chars = lines.join('').replace(/#/g, '').length;
    setNote(bookTitle + ' · 节选 · 约 ' + chars + ' 字');
    buildToc(headings);
    paintProgress();

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          Array.prototype.forEach.call(document.querySelectorAll('.reader-toc a'), function (a) {
            a.classList.toggle('is-active', a.getAttribute('data-target') === en.target.id);
          });
        });
      }, { rootMargin: '-90px 0px -65% 0px' });
      headings.forEach(function (h) {
        var el = document.getElementById(h.id);
        if (el) observer.observe(el);
      });
    }
  }

  /* 选区 → 去论坛讨论 */
  function hideBubble() { if (bubble) bubble.hidden = true; }

  document.addEventListener('mouseup', function () {
    if (!bubble) return;
    setTimeout(function () {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed) { hideBubble(); return; }
      var text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 8) { hideBubble(); return; }
      var range = sel.getRangeAt(0);
      if (!article.contains(range.commonAncestorContainer)) { hideBubble(); return; }
      selectedText = text;
      var rect = range.getBoundingClientRect();
      bubble.hidden = false;
      var width = 168;
      var left = Math.min(window.innerWidth - width - 12, Math.max(12, rect.left + rect.width / 2 - width / 2));
      bubble.style.left = left + 'px';
      bubble.style.top = Math.max(12, rect.top - 46) + 'px';
    }, 10);
  });

  document.addEventListener('mousedown', function (e) {
    if (bubble && !bubble.hidden && !bubble.contains(e.target)) hideBubble();
  });
  window.addEventListener('scroll', hideBubble, { passive: true });

  if (bubbleBtn) {
    bubbleBtn.addEventListener('click', function () {
      if (!selectedText) return;
      window.location.href = 'forum-post.html?quote=' + encodeURIComponent(selectedText) +
        '&book=' + encodeURIComponent(bookTitle);
    });
  }
})();
/* ---------- 全站搜索联想：防抖 + 拼音 + 容错 + 分组 + 最近搜索 ---------- */
(function () {
  var box = document.getElementById('search-suggest');
  var input = document.querySelector('.search input[name="q"]');
  if (!box || !input || !window.ZheData) return;

  var RECENT_KEY = 'zhe-recent-search';
  var items = [];
  var recent = [];
  var timer = null;
  var active = -1;

  function escHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function readRecent() {
    try {
      var list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? list.slice(0, 5) : [];
    } catch (e) { return []; }
  }

  function saveRecent(q) {
    q = String(q || '').trim();
    if (!q) return;
    recent = [q].concat(recent.filter(function (x) { return x !== q; })).slice(0, 5);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {}
  }

  function initialsOf(py) {
    return String(py || '').split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join('');
  }

  Promise.all([
    window.ZheData.load('books').catch(function () { return { books: [] }; }),
    window.ZheData.load('concepts').catch(function () { return { concepts: [] }; })
  ]).then(function (res) {
    (res[0].books || []).forEach(function (b) {
      items.push({
        type: '书籍',
        name: '《' + b.title + '》',
        base: b.title,
        href: 'book.html?book=' + encodeURIComponent(b.id),
        hay: [b.title, b.author, b.field].concat(b.concepts || []).join(' ').toLowerCase(),
        py: String(b.pinyin || '').replace(/\s+/g, ''),
        pyi: initialsOf(b.pinyin)
      });
    });
    (res[1].concepts || []).forEach(function (c) {
      items.push({
        type: '概念',
        name: c.title,
        base: c.title,
        href: 'concept.html?id=' + encodeURIComponent(c.id),
        hay: [c.title, c.philosopher, c.category, c.cardSummary || ''].join(' ').toLowerCase(),
        py: String(c.pinyin || '').replace(/\s+/g, ''),
        pyi: initialsOf(c.pinyin)
      });
    });
  });

  /* 编辑距离：容忍一个错别字 */
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [];
    for (var j = 0; j <= b.length; j += 1) prev[j] = j;
    for (var i = 1; i <= a.length; i += 1) {
      var cur = [i];
      for (var k = 1; k <= b.length; k += 1) {
        var cost = a.charAt(i - 1) === b.charAt(k - 1) ? 0 : 1;
        cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function scoreOf(item, q) {
    var name = item.name.toLowerCase();
    if (name.indexOf(q) !== -1) return 120 - name.indexOf(q);
    if (item.hay.indexOf(q) !== -1) return 100;
    if (item.py && item.py.indexOf(q) !== -1) return 90;
    if (item.pyi && item.pyi.indexOf(q) !== -1) return 85;

    if (q.length >= 2) {
      if (distance(q, item.base) <= 1) return 60;
      if (item.py && distance(q, item.py) <= 1) return 55;
      var base = item.base;
      for (var i = 0; i + q.length <= base.length; i += 1) {
        if (distance(q, base.substr(i, q.length)) <= 1) return 50;
      }
    }
    return 0;
  }

  function hide() {
    box.hidden = true;
    box.innerHTML = '';
    active = -1;
    input.setAttribute('aria-expanded', 'false');
  }

  function anchors() {
    return Array.prototype.slice.call(box.querySelectorAll('a'));
  }

  function paint() {
    anchors().forEach(function (a, i) { a.classList.toggle('active', i === active); });
  }

  function renderRecent() {
    if (!recent.length) { hide(); return; }
    box.innerHTML =
      '<div class="suggest-group-label">最近搜索<button class="suggest-clear" type="button">清除</button></div>' +
      recent.map(function (q) {
        return '<a data-recent="' + escHTML(q) + '" href="search.html?q=' + encodeURIComponent(q) + '">' +
          '<span class="suggest-type">最近</span>' +
          '<span class="suggest-name">' + escHTML(q) + '</span>' +
        '</a>';
      }).join('');
    box.hidden = false;
    active = -1;
    input.setAttribute('aria-expanded', 'true');
  }

  function render() {
    var raw = input.value.trim();
    if (!raw) { renderRecent(); return; }

    var q = raw.toLowerCase().replace(/[《》\s]/g, '');
    var hits = items.map(function (item) {
      return { item: item, score: scoreOf(item, q) };
    }).filter(function (h) { return h.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 8)
      .map(function (h) { return h.item; });

    if (!hits.length) {
      box.innerHTML = '<div class="suggest-empty">认识自己的无知，也是一种智慧。<span class="suggest-hint">按回车继续全站搜索</span></div>';
      box.hidden = false;
      active = -1;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    var groups = { '概念': [], '书籍': [] };
    hits.forEach(function (item) {
      (groups[item.type] || (groups[item.type] = [])).push(item);
    });

    var html = '';
    ['概念', '书籍'].forEach(function (type) {
      if (!groups[type] || !groups[type].length) return;
      html += '<div class="suggest-group-label">' + type + '</div>';
      html += groups[type].map(function (item) {
        return '<a data-href="1" href="' + escHTML(item.href) + '">' +
          '<span class="suggest-type">' + item.type + '</span>' +
          '<span class="suggest-name">' + escHTML(item.name) + '</span>' +
        '</a>';
      }).join('');
    });

    box.innerHTML = html;
    box.hidden = false;
    active = -1;
    input.setAttribute('aria-expanded', 'true');
  }

  recent = readRecent();
  input.setAttribute('aria-expanded', 'false');

  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(render, 300);
  });

  input.addEventListener('focus', function () {
    if (input.value.trim()) render();
    else renderRecent();
  });

  input.addEventListener('keydown', function (e) {
    var all = anchors();
    if (box.hidden) return;

    if (e.key === 'ArrowDown' && all.length) {
      e.preventDefault();
      active = (active + 1) % all.length;
      paint();
    } else if (e.key === 'ArrowUp' && all.length) {
      e.preventDefault();
      active = (active - 1 + all.length) % all.length;
      paint();
    } else if (e.key === 'Enter' && active > -1) {
      e.preventDefault();
      saveRecent(input.value);
      window.location.href = all[active].getAttribute('href');
    } else if (e.key === 'Escape') {
      hide();
    }
  });

  box.addEventListener('click', function (e) {
    e.stopPropagation();
    var clear = e.target.closest ? e.target.closest('.suggest-clear') : null;
    if (clear) {
      recent = [];
      try { localStorage.removeItem(RECENT_KEY); } catch (err) {}
      hide();
      return;
    }
    var rec = e.target.closest ? e.target.closest('[data-recent]') : null;
    if (rec) {
      e.preventDefault();
      input.value = rec.getAttribute('data-recent');
      render();
      input.focus();
      return;
    }
    if (e.target.closest && e.target.closest('a[data-href]')) saveRecent(input.value);
  });

  var form = input.closest('form');
  if (form) {
    form.addEventListener('submit', function () { saveRecent(input.value); });
  }

  document.addEventListener('click', function (e) {
    if (!box.contains(e.target) && e.target !== input) hide();
  });
})();
