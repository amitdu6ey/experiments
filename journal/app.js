/* Travel Journal — renders trip.js + entries/*.js. No build step.
 * Works from file:// and from any static host because data is loaded with <script> tags. */
(function () {
  'use strict';

  var state = { trip: null, entries: [], photos: [] };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // ---------- public API used by trip.js and entries/*.js ----------
  window.Journal = {
    trip: function (t) {
      state.trip = t;
      if (t.title) document.title = t.title;
      Promise.all((t.entries || []).map(loadEntry)).then(render);
    },
    entry: function (e) {
      state.entries.push(e);
    }
  };

  function loadEntry(name) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'entries/' + name + '.js';
      s.onload = resolve;
      s.onerror = function () { console.warn('Could not load entry', name); resolve(); };
      document.body.appendChild(s);
    });
  }

  // ---------- helpers ----------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  // **bold**, *italic*, line breaks — on already-escaped text
  function inline(str) {
    return esc(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }
  function paragraphs(text) {
    return String(text).trim().split(/\n\s*\n/).map(function (p) {
      return '<p>' + inline(p.trim().replace(/\s*\n\s*/g, ' ')) + '</p>';
    }).join('');
  }
  function parseDate(iso) {
    var p = String(iso || '').split('-').map(Number);
    return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null;
  }
  function peopleLine(list) {
    if (!list || !list.length) return '';
    var names = list.map(function (n) { return '<span class="chip">' + esc(n) + '</span>'; });
    return '<div class="people"><span class="people-label">with</span>' + names.join('') + '</div>';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function photo(p, opts) {
    opts = opts || {};
    if (!p.src) p.src = p.photo;
    var i = state.photos.push(p) - 1;
    var tilt = p.tilt != null ? p.tilt : (opts.tilt || 0);
    return '<figure class="photo ' + (opts.cls || '') + '" style="--tilt:' + tilt + 'deg">' +
      '<button class="photo-btn" data-photo="' + i + '" aria-label="Open photo' + (p.caption ? ': ' + esc(p.caption) : '') + '">' +
      '<img src="' + esc(p.src) + '" alt="' + esc(p.alt || p.caption || '') + '" loading="lazy" decoding="async" />' +
      '</button>' +
      (p.caption ? '<figcaption>' + inline(p.caption) + '</figcaption>' : '') +
      '</figure>';
  }

  // ---------- rendering ----------
  function render() {
    var t = state.trip;
    state.entries.sort(function (a, b) {
      return (a.day == null || b.day == null ? 0 : a.day - b.day) || String(a.date || '').localeCompare(String(b.date || ''));
    });
    state.entries.forEach(function (e, i) { if (e.day == null) e.day = i + 1; });

    var photoCount = state.entries.reduce(function (n, e) { return n + countPhotos(e); }, 0);

    // Cover
    var cover = document.getElementById('cover');
    cover.innerHTML =
      (t.cover ? '<div class="cover-img" style="background-image:url(\'' + esc(t.cover.src) + '\')"></div>' : '') +
      '<div class="cover-shade"></div>' +
      '<div class="cover-text">' +
        (t.kicker ? '<p class="kicker">' + esc(t.kicker) + '</p>' : '') +
        '<h1>' + inline(t.title || 'Travel Journal') + '</h1>' +
        (t.subtitle ? '<p class="subtitle">' + inline(t.subtitle) + '</p>' : '') +
        '<p class="meta">' + [
          t.dates ? esc(t.dates) : '',
          state.entries.length + (state.entries.length === 1 ? ' day' : ' days'),
          photoCount + (photoCount === 1 ? ' photo' : ' photos')
        ].filter(Boolean).join('<span class="dot">&middot;</span>') + '</p>' +
        (t.author ? '<p class="byline">kept by ' + esc(t.author) + '</p>' : '') +
      '</div>' +
      '<a class="scroll-cue" href="#contents" aria-label="Go to days">&#8964;</a>';

    // Contents
    document.getElementById('contents').innerHTML =
      '<h2 class="section-title">The days</h2><ol class="toc">' +
      state.entries.map(function (e) {
        var d = parseDate(e.date);
        return '<li><a href="#day-' + e.day + '">' +
          '<span class="toc-num">' + pad(e.day) + '</span>' +
          '<span class="toc-body"><span class="toc-title">' + inline(e.title) + '</span>' +
          '<span class="toc-meta">' + (d ? d.getDate() + ' ' + MONTHS[d.getMonth()] : esc(e.label || '')) +
          (e.place ? ' &middot; ' + esc(e.place) : '') + '</span></span></a></li>';
      }).join('') + '</ol>';

    // Entries
    document.getElementById('entries').innerHTML = state.entries.map(renderEntry).join(
      '<div class="divider" aria-hidden="true"><span>&#10086;</span></div>');

    document.getElementById('footer-text').innerHTML = t.footer ? inline(t.footer) : '';

    bindLightbox();
    bindProgress();
    loadAllComments();
    if (location.hash) {
      var el = document.querySelector(location.hash);
      if (el) el.scrollIntoView();
    }
  }

  function countPhotos(e) {
    var n = e.cover ? 1 : 0;
    (e.blocks || []).forEach(function (b) {
      if (b.photo) n++;
      if (b.pair) n += b.pair.length;
      if (b.gallery) n += b.gallery.length;
    });
    return n;
  }

  function renderEntry(e, idx) {
    var d = parseDate(e.date);
    var stamp = d
      ? '<div class="stamp" aria-hidden="true"><span class="stamp-m">' + MONTHS[d.getMonth()] + '</span>' +
        '<span class="stamp-d">' + d.getDate() + '</span><span class="stamp-y">' + d.getFullYear() + '</span></div>'
      : (e.stamp
        ? '<div class="stamp countdown" aria-hidden="true"><span class="stamp-m">' + esc(e.stamp[0] || '') + '</span>' +
          '<span class="stamp-d">' + esc(e.stamp[1] || '') + '</span><span class="stamp-y">' + esc(e.stamp[2] || '') + '</span></div>'
        : '');
    var first = true;
    var body = (e.blocks || []).map(function (b, bi) {
      if (b.text != null) {
        var html = paragraphs(b.text);
        if (first) { html = html.replace('<p>', '<p class="lead">'); first = false; }
        return html;
      }
      if (b.photo) return photo(b, { cls: 'single ' + (b.wide ? 'wide' : ''), tilt: bi % 2 ? 1.2 : -1.4 });
      if (b.pair) return '<div class="pair">' + b.pair.map(function (p, i) { return photo(p, { tilt: i ? 2 : -2.2 }); }).join('') + '</div>';
      if (b.gallery) return '<div class="gallery">' + b.gallery.map(function (p) { return photo(p, { cls: 'flat' }); }).join('') + '</div>';
      if (b.quote) return '<blockquote class="quote"><p>' + inline(b.quote) + '</p>' + (b.by ? '<cite>' + esc(b.by) + '</cite>' : '') + '</blockquote>';
      if (b.note) return '<aside class="note">' + inline(b.note) + '</aside>';
      return '';
    }).join('');

    var prev = state.entries[idx - 1], next = state.entries[idx + 1];

    return '<article class="entry" id="day-' + e.day + '">' +
      (e.cover ? '<div class="entry-cover">' + photo(e.cover, { cls: 'flat cover-photo' }) + '</div>' : '') +
      '<header class="entry-head">' + stamp +
        '<p class="day-label">' + (e.label ? esc(e.label) : 'Day ' + pad(e.day) + (d ? ' &middot; ' + WEEKDAYS[d.getDay()] : '')) + '</p>' +
        '<h2 class="entry-title">' + inline(e.title) + '</h2>' +
        (e.place ? '<p class="place"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>' + esc(e.place) + '</p>' : '') +
        (e.weather ? '<p class="weather">' + esc(e.weather) + '</p>' : '') +
        peopleLine(e.people) +
      '</header>' +
      '<div class="entry-body">' + body + '</div>' +
      (e.signoff ? '<p class="signoff">' + inline(e.signoff) + '</p>' : '') +
      commentsBlock(e) +
      '<nav class="entry-nav">' +
        (prev ? '<a href="#day-' + prev.day + '">&larr; ' + (prev.label ? esc(prev.label) : 'Day ' + pad(prev.day)) + '</a>' : '<span></span>') +
        '<a href="#contents">All days</a>' +
        (next ? '<a href="#day-' + next.day + '">' + (next.label ? esc(next.label) : 'Day ' + pad(next.day)) + ' &rarr;</a>' : '<span></span>') +
      '</nav>' +
      '</article>';
  }

  // ---------- comments ----------
  // Each day's comments live in a GitHub issue titled "<prefix> day-N" (label: journal-comments),
  // read through the public GitHub API and drawn in the journal's own style. Max 5 per day:
  // a workflow locks the issue after the fifth comment.
  var MAX_COMMENTS = 5;
  function commentsBlock(e) {
    var c = state.trip.comments;
    if (!c || !c.repo) return '';
    return '<section class="comments" data-day="' + e.day + '">' +
      '<div class="comments-head"><h3 class="comments-title">' + inline(e.commentPrompt || 'Notes from friends') + '</h3>' +
      '<span class="comments-count" aria-live="polite"></span></div>' +
      '<ol class="comment-list"><li class="comment-empty">Loading notes&hellip;</li></ol>' +
      '<div class="comments-foot"></div>' +
      '</section>';
  }
  function ago(iso) {
    var d = new Date(iso), s = (Date.now() - d) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 7 * 86400) return Math.floor(s / 86400) + ' d ago';
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  }
  function dots(n) {
    var out = '';
    for (var i = 0; i < MAX_COMMENTS; i++) out += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<span class="dots" aria-hidden="true">' + out + '</span>';
  }
  function drawComments(sec, issue, list) {
    var n = Math.min(list.length, MAX_COMMENTS);
    var full = n >= MAX_COMMENTS || (issue && issue.locked);
    sec.querySelector('.comments-count').innerHTML = dots(n) + '<span>' + n + ' of ' + MAX_COMMENTS + '</span>';
    sec.querySelector('.comment-list').innerHTML = n
      ? list.slice(0, MAX_COMMENTS).map(function (c, i) {
          return '<li class="comment" style="--tilt:' + (i % 2 ? .5 : -.5) + 'deg">' +
            '<img class="avatar" src="' + esc(c.user.avatar_url) + '&s=72" alt="" loading="lazy" width="36" height="36" />' +
            '<div class="comment-main"><p class="comment-who"><span class="comment-name">' + esc(c.user.login) + '</span>' +
            '<time datetime="' + esc(c.created_at) + '">' + ago(c.created_at) + '</time></p>' +
            '<div class="comment-text">' + paragraphs(c.body || '') + '</div></div></li>';
        }).join('')
      : '<li class="comment-empty">No notes yet. Be the first.</li>';
    var foot = sec.querySelector('.comments-foot');
    if (!issue) foot.innerHTML = '<p class="comments-hint">Comments open for this day soon.</p>';
    else if (full) foot.innerHTML = '<p class="comments-closed">That&rsquo;s five. Notes are closed for this day.</p>';
    else foot.innerHTML =
      '<a class="comments-btn" href="' + esc(issue.html_url) + '#new_comment_field" target="_blank" rel="noopener">Add your note</a>' +
      '<p class="comments-hint">Opens GitHub, where you sign in to post. ' + (MAX_COMMENTS - n) + ' spot' + (MAX_COMMENTS - n === 1 ? '' : 's') + ' left.</p>';
  }
  function getJSON(url) {
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function loadAllComments() {
    var c = state.trip.comments;
    if (!c || !c.repo || !window.fetch) return;
    var api = 'https://api.github.com/repos/' + c.repo;
    var secs = [].slice.call(document.querySelectorAll('.comments'));
    getJSON(api + '/issues?labels=journal-comments&state=all&per_page=100').then(function (issues) {
      var byTitle = {};
      issues.forEach(function (i) { byTitle[i.title] = i; });
      secs.forEach(function (sec) {
        var issue = byTitle[(c.prefix || 'journal') + ' day-' + sec.getAttribute('data-day')];
        if (!issue || !issue.comments) return drawComments(sec, issue, []);
        getJSON(issue.comments_url + '?per_page=' + MAX_COMMENTS)
          .then(function (list) { drawComments(sec, issue, list); })
          .catch(function () { drawComments(sec, issue, []); });
      });
    }).catch(function () {
      secs.forEach(function (sec) {
        sec.querySelector('.comment-list').innerHTML = '<li class="comment-empty">Notes couldn&rsquo;t load right now. Try again in a bit.</li>';
      });
    });
  }

  // ---------- lightbox ----------
  function bindLightbox() {
    var box = document.getElementById('lightbox');
    var img = document.getElementById('lightbox-img');
    var cap = document.getElementById('lightbox-cap');
    var current = 0;
    function show(i) {
      current = (i + state.photos.length) % state.photos.length;
      var p = state.photos[current];
      img.src = p.src; img.alt = p.alt || p.caption || '';
      cap.innerHTML = p.caption ? inline(p.caption) : '';
    }
    function open(i) { show(i); box.hidden = false; document.body.classList.add('no-scroll'); }
    function close() { box.hidden = true; document.body.classList.remove('no-scroll'); }

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.photo-btn');
      if (btn) open(+btn.getAttribute('data-photo'));
    });
    box.querySelector('.lightbox-close').onclick = close;
    box.querySelector('.prev').onclick = function () { show(current - 1); };
    box.querySelector('.next').onclick = function () { show(current + 1); };
    box.addEventListener('click', function (ev) { if (ev.target === box) close(); });
    document.addEventListener('keydown', function (ev) {
      if (box.hidden) return;
      if (ev.key === 'Escape') close();
      if (ev.key === 'ArrowLeft') show(current - 1);
      if (ev.key === 'ArrowRight') show(current + 1);
    });
    var x0 = null;
    box.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (ev) {
      if (x0 == null) return;
      var dx = ev.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  function bindProgress() {
    var bar = document.getElementById('progress-bar');
    function update() {
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
    }
    addEventListener('scroll', update, { passive: true });
    update();
  }
})();
