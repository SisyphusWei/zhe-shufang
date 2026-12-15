// 哲书房 · 数据层：读取 data/*.json 并渲染页面
// 以后只改 JSON，页面内容自动更新（需通过 http 访问，不能用 file://）
(function () {
  var cache = {};

  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch('data/' + name + '.json').then(function (res) {
        if (!res.ok) throw new Error('无法加载 data/' + name + '.json');
        return res.json();
      });
    }
    return cache[name];
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel) { return document.querySelector(sel); }
  // 读取本机发布的帖子（用于帖子详情页回退）
  function localPosts() {
    try {
      var list = JSON.parse(localStorage.getItem('zhe-posts') || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function byId(id) { return document.getElementById(id); }
  function fill(id, html) { var el = byId(id); if (el) el.innerHTML = html; return !!el; }
  // 动态页面的标题与分享摘要
  function setMeta(title, desc, image) {
    document.title = title;
    var pairs = [
      ['meta[name="description"]', desc],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', desc]
    ];
    pairs.forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      if (el && pair[1]) el.setAttribute('content', pair[1]);
    });
    if (image) {
      var ogImg = document.querySelector('meta[property="og:image"]');
      if (ogImg) ogImg.setAttribute('content', image);
    }
  }
  function fail(el, message) {
    if (el) el.innerHTML = '<p class="search-empty">' + esc(message) + '</p>';
  }
  // 渲染完成后给容器加淡入上浮动画
  function reveal(id) {
    var el = byId(id);
    if (!el) return;
    el.classList.remove('reveal-in');
    void el.offsetWidth;
    el.classList.add('reveal-in');
  }
  function srcBadge(type) {
    return type === '原文' ? '<span class="src src-primary">原文</span>'
      : type === '观点' ? '<span class="src src-opinion">观点</span>'
      : '<span class="src src-secondary">二手</span>';
  }
  var conceptIdByTitle = {};
  function indexConcepts(list) {
    (list || []).forEach(function (c) { conceptIdByTitle[c.title] = c.id; });
  }
  function conceptTags(items) {
    return (items || []).map(function (name) {
      var id = conceptIdByTitle[name];
      var href = id ? 'concept.html?id=' + encodeURIComponent(id) : 'search.html?q=' + encodeURIComponent(name);
      return '<a href="' + href + '">' + esc(name) + '</a>';
    }).join('');
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    var grid = byId('reading-grid');
    var conceptGrid = byId('concept-grid');
    if (!grid && !conceptGrid) return;

    Promise.all([load('books'), load('concepts')]).then(function (res) {
      var books = res[0].books || [];
      var concepts = (res[1].concepts || []).filter(function (c) { return c.featured; });

      if (grid) {
        var reading = books.filter(function (b) { return b.readingClub && b.readingClub.active; });
        grid.innerHTML = reading.map(function (b) {
          var club = b.readingClub;
          return '<a class="card reading-card" href="book.html?book=' + encodeURIComponent(b.id) + '">' +
            '<div class="reading-card-head"><span class="book-spine">《' + esc(b.title) + '》</span><span class="period">' + esc(club.period) + '</span></div>' +
            '<h3>' + esc(b.author.split('（')[0]) + '《' + esc(b.title) + '》</h3>' +
            '<p>本周读到' + esc(club.current) + '</p>' +
            '<div class="reading-progress" data-tip="已读 ' + club.progress + '%"><div class="bar"><i style="width:' + club.progress + '%"></i></div><span>' + club.progress + '%</span></div>' +
            '<div class="reading-meta"><span>' + club.readers + ' 人在读</span><span>领读 · ' + esc(club.host) + '</span></div>' +
          '</a>';
        }).join('') || '<p class="search-empty">暂无正在共读的书目。</p>';
      }

      if (conceptGrid) {
        conceptGrid.innerHTML = concepts.slice(0, 2).map(function (c) {
          return '<a href="concept.html?id=' + encodeURIComponent(c.id) + '" class="card concept-card">' +
            '<div class="concept-card-top"><span class="concept-category">' + esc(c.category) + '</span>' + srcBadge(c.sourceType) + '</div>' +
            '<h3>' + esc(c.title) + '</h3>' +
            '<p>' + esc(c.cardSummary || c.definition) + '</p>' +
            '<span class="text-link">阅读概念卡 →</span>' +
          '</a>';
        }).join('') || '<p class="search-empty">暂无概念卡。</p>';
      }
    }).catch(function (e) {
      fail(grid || conceptGrid, e.message + '，请通过本地服务器访问。');
    });
  }

  /* ---------- 书架 ---------- */
  function renderBooks() {
    var grid = byId('books-grid');
    if (!grid) return;
    load('books').then(function (data) {
      grid.innerHTML = (data.books || []).map(function (b) {
        return '<a class="card book-card" href="book.html?book=' + encodeURIComponent(b.id) + '">' +
          '<div class="book-card-cover"><span>' + esc(b.title) + '</span><small>' + esc(b.author.split('（')[0]) + '</small></div>' +
          '<div class="book-card-content">' +
            '<h2>《' + esc(b.title) + '》</h2>' +
            '<div class="book-card-byline">' + esc(b.author.split('（')[0]) + ' · ' + esc(b.era) + '</div>' +
            '<p class="book-card-description">' + esc(b.description) + '</p>' +
            '<div class="book-card-meta"><span>难度 ' + b.difficulty + '/5</span><span>' + esc(b.field) + '</span><span>' + b.chapters.length + ' 个关键章节</span></div>' +
            '<div class="book-card-footer">查看阅读导航与目录 →</div>' +
          '</div>' +
        '</a>';
      }).join('');
    }).catch(function (e) { fail(grid, e.message); });
  }

  /* ---------- 书目详情 / 章节页 ---------- */
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function pickBook(books) {
    var id = param('book');
    for (var i = 0; i < books.length; i += 1) if (books[i].id === id) return books[i];
    return books[0];
  }
  function dots(level) {
    var html = '';
    for (var i = 1; i <= 5; i += 1) html += '<i class="' + (i <= level ? 'on' : '') + '"></i>';
    return html;
  }

  function renderBookDetail() {
    if (!byId('book-detail')) return;
    Promise.all([load('books'), load('concepts'), load('book-texts').catch(function () { return {}; })]).then(function (res) {
      indexConcepts(res[1].concepts);
      var data = res[0];
      var manifests = res[2] || {};
      var book = pickBook(data.books || []);
      if (!book) return;
      setMeta('《' + book.title + '》 · 书目 — 哲书房',
        String(book.description || '').slice(0, 110),
        (book.cover && book.cover.image) || '');
      fill('book-breadcrumb', esc(book.title));
      fill('book-cover-title', esc(book.title));
      fill('book-cover-author', esc(book.author.split('（')[0]) + ' 著');
      var cover = book.cover || {};
      var art = byId('book-cover-art');
      if (art) {
        if (cover.image) art.style.backgroundImage = 'url("' + cover.image + '")';
        else art.classList.add('is-fallback');
      }
      fill('book-cover-greek', esc(cover.greek || ''));
      var readLink = byId('book-read-link');
      if (readLink) {
        var manifest = manifests[book.id];
        var hasChapters = !!(manifest && manifest.chapters && manifest.chapters.length);
        if (book.text || hasChapters) {
          readLink.hidden = false;
          readLink.textContent = (manifest && manifest.note) ? '阅读精读版' : '在线阅读原文';
          readLink.setAttribute('href', 'read.html?book=' + encodeURIComponent(book.id));
        } else {
          readLink.hidden = true;
        }
      }
      fill('book-title', esc(book.title));
      fill('book-author', esc(book.author + ' · ' + book.era));
      if (book.quote) fill('book-quote', esc(book.quote));
      fill('book-field', esc(book.field));
      fill('book-era', esc(book.era));
      fill('book-translation-brief', esc(book.translation.split('。')[0] + '。'));
      fill('book-difficulty', '<span class="difficulty"><span class="dots">' + dots(book.difficulty) + '</span> ' + esc(book.level) + ' · ' + book.difficulty + '/5</span>');
      fill('book-description', esc(book.description));
      fill('book-translation', esc(book.translation));
      fill('book-reading', esc(book.reading));
      fill('book-questions', (book.questions || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join(''));
      fill('book-discussion-title', '【共读】《' + esc(book.title) + '》：哪一个论证最让你困惑？');
      fill('book-contents-count', '共 ' + book.chapters.length + ' 节 · 点击进入章节资料卡');
      var club = book.readingClub || {};
      var currentIdx = (club.active && typeof club.chapterIndex === 'number') ? club.chapterIndex : -1;
      fill('book-chapters', book.chapters.map(function (chapter, index) {
        var status = '';
        if (currentIdx !== -1) {
          if (index < currentIdx) status = '<span class="chapter-status read">已读</span>';
          else if (index === currentIdx) status = '<span class="chapter-status current">在读</span>';
          else status = '<span class="chapter-status idle">未读</span>';
        }
        return '<a class="chapter-item" href="chapter.html?book=' + encodeURIComponent(book.id) + '&chapter=' + index + '">' +
          '<div class="chapter-item-main"><span class="no">' + String(index + 1).padStart(2, '0') + '</span><span class="chapter-name">' + esc(chapter.title) + '</span></div>' +
          '<span class="chapter-tail">' + status + '<span class="arrow">→</span></span>' +
        '</a>';
      }).join(''));
      fill('book-concepts', conceptTags(book.concepts));
      fill('book-video-title', esc(book.video));
      reveal('book-detail');
    }).catch(function (e) { fail(byId('book-detail'), e.message); });
  }

  function renderChapter() {
    if (!byId('chapter-detail')) return;
    Promise.all([load('books'), load('forum'), load('concepts')]).then(function (res) {
      indexConcepts(res[2].concepts);
      var data = res[0];
      var allThreads = res[1].threads || [];
      var book = pickBook(data.books || []);
      if (!book) return;
      var index = parseInt(param('chapter'), 10);
      if (isNaN(index)) index = 0;
      index = Math.max(0, Math.min(index, book.chapters.length - 1));
      var chapter = book.chapters[index];

      setMeta(chapter.title + ' · ' + book.title + ' — 哲书房', String(chapter.summary || '').slice(0, 110));
      var bookLink = byId('chapter-book-link');
      if (bookLink) { bookLink.textContent = '《' + book.title + '》'; bookLink.href = 'book.html?book=' + encodeURIComponent(book.id); }
      fill('chapter-breadcrumb', esc(chapter.title.split(' · ')[0]));
      fill('chapter-position', '第 ' + (index + 1) + ' / ' + book.chapters.length + ' 节 · ' + esc(book.field));
      fill('chapter-title', esc(chapter.title));
      fill('chapter-guide', esc(chapter.summary));
      fill('chapter-question', esc(chapter.question));

      var card = byId('chapter-structure-card');
      if (card) {
        if (chapter.structure && chapter.structure.length) {
          card.style.display = '';
          fill('chapter-structure', chapter.structure.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join(''));
        } else {
          card.style.display = 'none';
        }
      }

      fill('chapter-quote', esc(chapter.quote));
      fill('chapter-citation', '——' + esc(chapter.citation));
      fill('chapter-concepts', conceptTags(chapter.concepts));
      fill('chapter-video-title', esc(book.video));
      // 本章相关讨论：优先按 chapterRefs 精确匹配，其次按书目 + 概念交集兜底
      var chapterKey = book.id + ':' + index;
      var related = allThreads.filter(function (t) {
        return (t.chapterRefs || []).indexOf(chapterKey) !== -1;
      });
      if (!related.length) {
        related = allThreads.filter(function (t) {
          return t.book === book.title && (t.concepts || []).some(function (c) {
            return (chapter.concepts || []).indexOf(c) !== -1;
          });
        });
      }
      fill('chapter-thread-count', related.length ? related.length + ' 条' : '');
      fill('chapter-threads', related.length ? related.slice(0, 3).map(function (t) {
        return '<a class="thread" href="' + esc(t.href) + '">' +
          '<div class="thread-title">' + esc(t.title) + '</div>' +
          '<div class="thread-meta"><span class="tag">' + esc(t.tag) + '</span><span>' + esc(t.author) + ' · ' + esc(t.lastReply) + '</span><span>' + t.replies + ' 回复</span></div>' +
        '</a>';
      }).join('') : '<p class="chapter-thread-empty">本章还没有专门的讨论帖，来发起第一个。</p>');

      var prev = byId('chapter-prev');
      var next = byId('chapter-next');
      if (prev) {
        if (index > 0) {
          prev.style.visibility = '';
          prev.href = 'chapter.html?book=' + encodeURIComponent(book.id) + '&chapter=' + (index - 1);
          prev.textContent = '← ' + book.chapters[index - 1].title;
        } else { prev.style.visibility = 'hidden'; }
      }
      if (next) {
        if (index < book.chapters.length - 1) {
          next.style.visibility = '';
          next.href = 'chapter.html?book=' + encodeURIComponent(book.id) + '&chapter=' + (index + 1);
          next.textContent = book.chapters[index + 1].title + ' →';
        } else { next.style.visibility = 'hidden'; }
      }
      reveal('chapter-detail');
    }).catch(function (e) { fail(byId('chapter-detail'), e.message); });
  }

  /* ---------- 概念页 ---------- */
  function renderConcept() {
    var target = byId('concept-article');
    if (!target) return;
    Promise.all([
      load('concepts'), load('forum'), load('books'), load('videos'),
      load('book-texts').catch(function () { return {}; })
    ]).then(function (res) {
      var concepts = res[0].concepts || [];
      var threads = (res[1].threads || []);
      var allBooks = res[2].books || [];
      var allVideos = res[3].videos || [];
      var manifests = res[4] || {};
      var wanted = param('id');
      var concept = concepts.filter(function (c) { return c.id === wanted; })[0] || concepts[0];
      if (!concept) return;

      setMeta(concept.title + ' · 概念卡 — 哲书房',
        String(concept.cardSummary || concept.definition || '').slice(0, 110));
      fill('concept-breadcrumb', esc(concept.title));
      var src = concept.source || {};
      var related = threads.filter(function (t) {
        return (t.conceptIds || []).indexOf(concept.id) !== -1;
      }).slice(0, 2);

      /* 知识图谱：原书 / 视频 / 哲学家 */
      var cleanBook = String(src.book || '').replace(/[《》]/g, '');
      var sourceBook = allBooks.filter(function (b) { return b.title === cleanBook; })[0] ||
        allBooks.filter(function (b) { return (b.concepts || []).indexOf(concept.title) !== -1; })[0] || null;
      var hasOnline = !!(sourceBook && (sourceBook.text || (manifests[sourceBook.id] && manifests[sourceBook.id].chapters)));

      var relatedBooks = allBooks.filter(function (b) {
        return b === sourceBook || b.title === cleanBook || (b.concepts || []).indexOf(concept.title) !== -1;
      }).slice(0, 3);

      var relatedVideos = allVideos.filter(function (v) {
        return (v.href || '').indexOf('concept.html?id=' + concept.id) !== -1;
      }).slice(0, 3);

      var graph = '<section class="article-section knowledge-graph" id="philosophers"><h2>知识图谱</h2>';
      if (concept.philosophers && concept.philosophers.length) {
        graph += '<div class="graph-group"><h3>相关哲学家</h3><div class="graph-grid">' +
          concept.philosophers.map(function (p) {
            return '<a class="graph-card" href="' + esc(p.href) + '">' +
              '<span class="g-type">哲学家</span><strong>' + esc(p.name) + '</strong>' +
              '<span class="g-sub">' + esc(p.years) + ' · ' + esc(String(p.bio || '').slice(0, 44)) + '…</span></a>';
          }).join('') + '</div></div>';
      }
      if (relatedBooks.length) {
        graph += '<div class="graph-group"><h3>相关原书</h3><div class="graph-grid">' +
          relatedBooks.map(function (b) {
            return '<a class="graph-card" href="book.html?book=' + encodeURIComponent(b.id) + '">' +
              '<span class="g-type">原书</span><strong>《' + esc(b.title) + '》</strong>' +
              '<span class="g-sub">' + esc(b.author) + ' · ' + esc(b.field) + '</span></a>';
          }).join('') + '</div></div>';
      }
      if (relatedVideos.length) {
        graph += '<div class="graph-group"><h3>相关视频</h3><div class="graph-grid">' +
          relatedVideos.map(function (v) {
            return '<a class="graph-card" href="' + esc(v.href) + '">' +
              '<span class="g-type">视频 · ' + esc(v.duration) + '</span><strong>' + esc(v.title) + '</strong>' +
              '<span class="g-sub">' + esc(v.desc || '') + '</span></a>';
          }).join('') + '</div></div>';
      }
      graph += '</section>';

      target.innerHTML =
        '<header class="article-header">' +
          '<span class="eyebrow">' + esc(concept.latin) + '</span>' +
          '<h1>' + esc(concept.title) + '</h1>' +
          '<p class="article-subtitle">' + esc(concept.subtitle) + '</p>' +
          '<div class="article-lead">' + srcBadge(concept.sourceType) +
            '<p>' + esc(concept.definition) + '</p>' +
          '</div>' +
        '</header>' +

        (concept.origin && concept.origin.length ?
          '<section class="article-section" id="background"><h2>这句话从哪里来</h2>' +
            concept.origin.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          '</section>' : '') +

        (concept.quote ?
          '<blockquote class="article-quote">' + srcBadge('原文') +
            '<p>' + esc(concept.quote.text) + '</p>' +
            '<footer>' + esc(concept.quote.citation) + '</footer>' +
          '</blockquote>' +
          (hasOnline ?
            '<p class="source-cta"><a class="btn btn-ghost" href="read.html?book=' +
              encodeURIComponent(sourceBook.id) + '&find=' + encodeURIComponent(concept.readerFind || concept.title) +
              '">查看原书上下文 →</a></p>' : '')
          : '') +

        (concept.misreadings && concept.misreadings.length ?
          '<section class="article-section" id="misreadings"><h2>它不是在说“什么都别知道”</h2>' +
            concept.misreadings.map(function (m) {
              return '<p><strong>' + esc(m.lead) + '</strong>' + esc(m.text) + '</p>';
            }).join('') +
          '</section>' : '') +

        '<section class="article-section" id="source"><h2>出处</h2>' +
          '<p>' + esc(src.author) + esc(src.book) + '（' + esc(src.locus) + '）。中译参考' + esc(src.edition) + '。</p>' +
          '<p><a class="text-link" href="forum.html">在话题区查看共读帖 →</a></p>' +
        '</section>' +

        graph +

        '<section class="article-section article-discussions">' +
          '<div class="section-heading compact"><h2>相关讨论帖</h2><a class="link-more" href="forum.html">进入概念问答 →</a></div>' +
          (related.length ? related.map(function (t) {
            return '<a class="thread" href="' + esc(t.href) + '">' +
              '<div class="thread-title">' + esc(t.title) + '</div>' +
              '<div class="thread-meta"><span class="tag">' + esc(t.tag) + '</span><span>' + esc(t.author) + '</span><span>最后回复 · ' + esc(t.lastReply) + '</span><span>' + t.replies + ' 回复</span></div>' +
            '</a>';
          }).join('') : '<p class="search-empty">这个概念还没有讨论帖。</p>') +
          '<div class="article-cta"><a class="btn btn-primary btn-lg" href="forum-post.html">去论坛讨论这个概念 →</a></div>' +
        '</section>';
    }).catch(function (e) { fail(target, e.message); });
  }

  /* ---------- 论坛 ---------- */
  function renderForum() {
    var list = byId('thread-list');
    var boardBox = byId('board-items');
    if (!list) return;
    load('forum').then(function (data) {
      var boards = data.boards || [];
      var threads = data.threads || [];

      // 通过 ?topic=xxx 从视频页等问题卡片直达帖子
      var topic = param('topic');
      var visible = threads;
      var banner = byId('topic-banner');
      if (topic) {
        var hits = threads.filter(function (t) { return t.topic === topic; });
        if (banner) {
          banner.hidden = false;
          banner.innerHTML = hits.length
            ? '<span>正在查看讨论：<strong>' + esc(hits[0].title) + '</strong></span><a href="forum.html">查看全部讨论 →</a>'
            : '<span>没有找到该讨论，已显示全部帖子。</span><a href="forum.html">返回全部 →</a>';
        }
        if (hits.length) visible = hits;
      }

      if (boardBox) {
        boardBox.innerHTML =
          '<button class="board-item active" data-board="">全部<span class="count">' + threads.length + '</span></button>' +
          boards.map(function (b) {
            var count = threads.filter(function (t) { return t.board === b.id; }).length;
            return '<button class="board-item" data-board="' + esc(b.id) + '">' + esc(b.name) + '<span class="count">' + count + '</span></button>';
          }).join('');
      }

      var books = [];
      var concepts = [];
      threads.forEach(function (t) {
        if (books.indexOf(t.book) === -1) books.push(t.book);
        (t.concepts || []).forEach(function (c) { if (concepts.indexOf(c) === -1) concepts.push(c); });
      });
      var bookSelect = byId('filter-book');
      var conceptSelect = byId('filter-concept');
      if (bookSelect) {
        bookSelect.innerHTML = '<option value="">全部书</option>' + books.map(function (b) {
          return '<option value="' + esc(b) + '">' + esc(b) + '</option>';
        }).join('');
      }
      if (conceptSelect) {
        conceptSelect.innerHTML = '<option value="">全部概念</option>' + concepts.map(function (c) {
          return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
        }).join('');
      }

      list.innerHTML = visible.map(function (t) {
        return '<div class="thread" data-id="' + esc(t.id) + '" data-board="' + esc(t.board) + '" data-book="' + esc(t.book) + '" data-concepts="' + esc((t.concepts || []).join(',')) + '">' +
          '<a class="thread-link" href="' + esc(t.href) + '">' +
            '<div class="thread-title">' + esc(t.title) + '</div>' +
            '<div class="thread-meta"><span class="tag">' + esc(t.tag) + '</span><span>作者 · ' + esc(t.author) + '</span><span>最后回复 · ' + esc(t.lastReply) + '</span></div>' +
          '</a>' +
          '<button class="like-btn" type="button" aria-pressed="false"><span class="like-icon">♡</span><span class="like-count">0</span></button>' +
        '</div>';
      }).join('');
      document.dispatchEvent(new CustomEvent('zhe:forum-rendered'));
    }).catch(function (e) { fail(list, e.message); });
  }

  /* ---------- 首页搜索联想（数据来自 JSON） ---------- */
  /* ---------- 相关延伸：按标签重叠推荐 3 张卡片 ---------- */
  function renderRelated() {
    var section = byId('related');
    if (!section) return;
    var isConcept = !!param('id');
    var currentId = isConcept ? param('id') : param('book');

    function tokens(value) {
      if (!value) return [];
      var raw = Array.isArray(value) ? value.join(' ') : String(value);
      return raw.split(/[\s\/、，,·（）()]+/).map(function (s) {
        return s.trim().toLowerCase();
      }).filter(function (s) { return s.length > 1; });
    }
    function bookTags(b) {
      var chapterConcepts = [];
      var chapterTitles = [];
      (b.chapters || []).forEach(function (c) {
        chapterConcepts = chapterConcepts.concat(c.concepts || []);
        chapterTitles.push(c.title || '');
      });
      return tokens([b.field, b.author, b.title].concat(b.concepts || [], chapterConcepts, chapterTitles));
    }
    function conceptTags(c) {
      var names = (c.philosophers || []).map(function (p) { return p.name; });
      return tokens([c.category, c.philosopher, c.source && c.source.book, c.source && c.source.author, c.title].concat(c.relatedConcepts || [], names));
    }

    Promise.all([load('books'), load('concepts')]).then(function (res) {
      var books = res[0].books || [];
      var concepts = res[1].concepts || [];
      var current = null;
      var currentTags = [];
      var pool = [];

      if (isConcept) {
        current = concepts.filter(function (c) { return c.id === currentId; })[0];
        if (!current) return;
        currentTags = conceptTags(current);
        concepts.forEach(function (c) {
          if (c.id === current.id) return;
          pool.push({
            type: '概念', title: c.title, sub: [c.philosopher, c.category].filter(Boolean).join(' · '),
            href: 'concept.html?id=' + encodeURIComponent(c.id), tags: conceptTags(c)
          });
        });
        books.forEach(function (b) {
          pool.push({
            type: '书籍', title: '《' + b.title + '》', sub: [b.author, b.field].filter(Boolean).join(' · '),
            href: 'book.html?book=' + encodeURIComponent(b.id), tags: bookTags(b)
          });
        });
      } else {
        current = books.filter(function (b) { return b.id === currentId; })[0];
        if (!current) return;
        currentTags = bookTags(current);
        books.forEach(function (b) {
          if (b.id === current.id) return;
          pool.push({
            type: '书籍', title: '《' + b.title + '》', sub: [b.author, b.field].filter(Boolean).join(' · '),
            href: 'book.html?book=' + encodeURIComponent(b.id), tags: bookTags(b)
          });
        });
        concepts.forEach(function (c) {
          pool.push({
            type: '概念', title: c.title, sub: [c.philosopher, c.category].filter(Boolean).join(' · '),
            href: 'concept.html?id=' + encodeURIComponent(c.id), tags: conceptTags(c)
          });
        });
      }

      pool.forEach(function (item) {
        var hit = {};
        currentTags.forEach(function (t) { hit[t] = true; });
        item.score = item.tags.filter(function (t) { return hit[t]; }).length;
      });
      pool.sort(function (a, b) { return b.score - a.score; });

      var top = pool.slice(0, 3);
      if (!top.length) return;
      section.innerHTML =
        '<span class="eyebrow">RELATED</span>' +
        '<h2>相关延伸</h2>' +
        '<div class="related-grid">' +
        top.map(function (item) {
          return '<a class="related-card" href="' + esc(item.href) + '">' +
            '<span class="related-type">' + esc(item.type) + '</span>' +
            '<h3>' + esc(item.title) + '</h3>' +
            '<p>' + esc(item.sub || '') + '</p>' +
            '</a>';
        }).join('') +
        '</div>';
    }).catch(function () {
      section.hidden = true;
    });
  }

  /* ---------- 概念卡列表 ---------- */
  function renderConceptList() {
    var grid = byId('concepts-grid');
    if (!grid) return;
    load('concepts').then(function (data) {
      var list = data.concepts || [];
      grid.innerHTML = list.map(function (c) {
        return '<a class="card concept-card" href="concept.html?id=' + encodeURIComponent(c.id) + '">' +
          '<div class="concept-card-top"><span class="concept-category">' + esc(c.category) + '</span>' + srcBadge(c.sourceType) + '</div>' +
          '<h3>' + esc(c.title) + '</h3>' +
          '<p>' + esc(c.cardSummary || c.definition) + '</p>' +
          '<span class="text-link">阅读概念卡 →</span>' +
        '</a>';
      }).join('');
    }).catch(function (e) { fail(grid, e.message); });
  }

  /* ---------- 书目页知识图谱：相关概念 / 视频 ---------- */
  function renderBookGraph() {
    var box = byId('book-graph');
    if (!box) return;

    Promise.all([load('books'), load('concepts'), load('videos')]).then(function (res) {
      var books = res[0].books || [];
      var concepts = res[1].concepts || [];
      var videos = res[2].videos || [];
      var wanted = param('book');
      var book = books.filter(function (b) { return b.id === wanted; })[0] || books[0];
      if (!book) return;

      var mapped = (book.concepts || []).map(function (name) {
        return concepts.filter(function (c) { return c.title === name; })[0];
      });
      // 也纳入以本书为出处、但书名列表里未列出的概念
      concepts.forEach(function (c) {
        var fromBook = String((c.source || {}).book || '').replace(/[《》]/g, '') === book.title;
        if (fromBook && mapped.indexOf(c) === -1) mapped.push(c);
      });
      mapped = mapped.filter(Boolean);

      var relatedVideos = videos.filter(function (v) {
        return mapped.some(function (c) { return (v.href || '').indexOf(c.id) !== -1; });
      }).slice(0, 3);

      if (!mapped.length && !relatedVideos.length) { box.hidden = true; return; }

      var html = '<div class="section-heading compact"><h2>知识图谱</h2>' +
        '<a class="link-more" href="concepts.html">全部概念卡 →</a></div>';

      if (mapped.length) {
        html += '<div class="graph-group"><h3>相关概念</h3><div class="graph-grid">' +
          mapped.slice(0, 6).map(function (c) {
            return '<a class="graph-card" href="concept.html?id=' + encodeURIComponent(c.id) + '">' +
              '<span class="g-type">' + esc(c.category) + '</span><strong>' + esc(c.title) + '</strong>' +
              '<span class="g-sub">' + esc(c.cardSummary || c.definition || '') + '</span></a>';
          }).join('') + '</div></div>';
      }

      if (relatedVideos.length) {
        html += '<div class="graph-group"><h3>相关视频</h3><div class="graph-grid">' +
          relatedVideos.map(function (v) {
            return '<a class="graph-card" href="' + esc(v.href) + '">' +
              '<span class="g-type">视频 · ' + esc(v.duration) + '</span><strong>' + esc(v.title) + '</strong>' +
              '<span class="g-sub">' + esc(v.desc || '') + '</span></a>';
          }).join('') + '</div></div>';
      }

      box.innerHTML = html;
    }).catch(function () {});
  }

  /* ---------- 首页哲学核心词云 ---------- */
  function renderTagCloud() {
    var box = byId('tag-cloud-body');
    if (!box) return;

    load('concepts').then(function (data) {
      var list = (data.concepts || []).slice();
      for (var i = list.length - 1; i > 0; i -= 1) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      box.innerHTML = list.map(function (c, i) {
        var size = 14 + ((i * 7) % 16) + (c.featured ? 6 : 0);
        return '<a href="search.html?q=' + encodeURIComponent(c.title) + '" style="font-size:' + size + 'px">' +
          esc(c.title) + '</a>';
      }).join('');
    }).catch(function () {});
  }

  /* ---------- 首页每日金句 ---------- */
  function renderDailyQuote() {
    if (!byId('daily-quote')) return;
    var textEl = byId('quote-text');
    var authorEl = byId('quote-author');
    var sourceEl = byId('quote-source');
    var nextBtn = byId('quote-next');

    load('quotes').then(function (data) {
      var list = data.quotes || [];
      if (!list.length || !textEl) return;
      var today = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
      var current = ((today % list.length) + list.length) % list.length;

      function paint(index, animate) {
        current = (index + list.length) % list.length;
        var q = list[current];
        textEl.textContent = '“' + q.text + '”';
        if (authorEl) authorEl.textContent = '— ' + q.author;
        if (sourceEl) sourceEl.textContent = q.source || '';
        if (animate && window.gsap) {
          window.gsap.fromTo(textEl, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' });
          window.gsap.fromTo([authorEl, sourceEl], { opacity: 0 }, { opacity: 1, duration: 0.5, delay: 0.14 });
        }
      }

      paint(current, true);
      if (nextBtn) {
        nextBtn.addEventListener('click', function () { paint(current + 1, true); });
      }
    }).catch(function () {});
  }

  /* ---------- 视频页：往期视频网格 ---------- */
  function renderVideoGrid() {
    var grid = byId('video-grid');
    if (!grid) return;
    load('videos').then(function (data) {
      grid.innerHTML = (data.videos || []).map(function (v) {
        return '<a class="video-card" href="' + esc(v.href || 'video.html') + '">' +
          '<div class="video-cover" style="background-image:url(\'' + esc(v.cover) + '\')">' +
            '<span class="video-dur">' + esc(v.duration) + '</span>' +
            '<span class="video-play" aria-hidden="true">▶</span>' +
          '</div>' +
          '<div class="video-body">' +
            '<h3>' + esc(v.title) + '</h3>' +
            '<p>' + esc(v.desc || '') + '</p>' +
          '</div>' +
        '</a>';
      }).join('');
    }).catch(function (e) { fail(grid, e.message); });
  }

  /* ---------- 帖子详情 ---------- */
  function renderThread() {
    var host = byId('thread-article');
    if (!host) return;
    load('forum').then(function (data) {
      var threads = data.threads || [];
      var boards = data.boards || [];
      var wanted = param('id');
      var thread = threads.filter(function (t) { return t.id === wanted; })[0];
      var fromLocal = false;
      if (!thread) {
        thread = localPosts().filter(function (t) { return t.id === wanted; })[0];
        fromLocal = !!thread;
      }
      if (!thread) {
        host.innerHTML = '<p class="search-empty">没有找到这个帖子。<a class="text-link" href="forum.html">回到论坛 →</a></p>';
        return;
      }
      var boardNames = { read: '共读一本书', qa: '概念问答', debate: '观点交锋', video: '视频讨论' };
      var board = boards.filter(function (b) { return b.id === thread.board; })[0];
      var boardName = fromLocal ? (boardNames[thread.board] || '讨论') : (board ? board.name : '讨论');
      var content = thread.content || {};
      var replies = thread.repliesData || [];
      var posted = thread.posted || (thread.createdAt ? new Date(thread.createdAt).toISOString().slice(0, 10) : '');

      setMeta(thread.title + ' — 哲书房',
        String(content.understanding || content.quote || '').slice(0, 110));
      fill('thread-breadcrumb', esc(thread.tag || thread.title));

      host.innerHTML =
        '<header class="article-header">' +
          '<span class="eyebrow">' + esc(boardName) + ' · ' + esc(fromLocal ? '本机保存' : (thread.lastReply || '')) + '</span>' +
          '<h1>' + esc(thread.title) + '</h1>' +
          '<p class="article-subtitle">楼主 · ' + esc(thread.author) + ' · ' + (thread.replies || replies.length) + ' 条回复' +
            (posted ? ' · 发布于 ' + esc(posted) : '') + '</p>' +
        '</header>' +

        (content.quote ? '<blockquote class="article-quote"><p>' + esc(content.quote) + '</p></blockquote>' : '') +

        (content.understanding ?
          '<section class="article-section"><h2>楼主发言</h2><p>' + esc(content.understanding) + '</p></section>' : '') +

        (content.blocked ?
          '<section class="article-section"><h2>还没想通的地方</h2><p>' + esc(content.blocked) + '</p></section>' : '') +

        (content.refs ? '<p class="thread-refs">参考：' + esc(content.refs) + '</p>' : '') +

        (thread.concepts && thread.concepts.length ?
          '<div class="chips">' + thread.concepts.map(function (c) {
            return '<span class="chip">' + esc(c) + '</span>';
          }).join('') + '</div>' : '') +

        '<section class="article-section thread-replies"><h2>回复（' + replies.length + '）</h2>' +
          (replies.length ? replies.map(function (r) {
            return '<div class="reply"><div class="reply-head"><strong>' + esc(r.author) + '</strong><span>' + esc(r.time) + '</span></div>' +
              '<p>' + esc(r.text) + '</p></div>';
          }).join('') : '<p class="search-empty">还没有回复，来写下第一条。</p>') +
        '</section>';
    }).catch(function (e) { fail(host, e.message); });
  }

  // 对外暴露数据加载接口，供 main.js 等其它脚本复用（同一请求只发一次）
  window.ZheData = { load: load };

  renderHome();
  renderBooks();
  renderBookDetail();
  renderChapter();
  renderConcept();
  renderConceptList();
  renderBookGraph();
  renderTagCloud();
  renderDailyQuote();
  renderVideoGrid();
  renderThread();
  renderRelated();
  renderForum();
})();

