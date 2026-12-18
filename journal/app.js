/* Travel Journal — renders trip.js + entries/*.js. No build step.
 * Works from file:// and from any static host because data is loaded with <script> tags. */
(function () {
  'use strict';

  var state = { trip: null, entries: [], photos: [], notes: {} };
  var VERSION = '20261218a';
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
      s.src = 'entries/' + name + '.js?v=' + VERSION;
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
    bindComments();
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
  // Readers add a note right here (name + note). It is sent to a Google Form owned by the
  // journal's author and shown at once to the person who wrote it. Behind the scenes the
  // notes are retold in the journal's voice and published in comments/notes.json, which
  // everyone sees. Max 5 notes per day.
  var MAX_COMMENTS = 5;
  var LS_KEY = 'journal-my-notes', LS_NAME = 'journal-my-name';
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function commentsBlock(e) {
    if (!state.trip.comments) return '';
    return '<section class="comments" data-day="' + e.day + '">' +
      '<div class="comments-head"><h3 class="comments-title">' + inline(e.commentPrompt || 'Notes from friends') + '</h3>' +
      '<span class="comments-count" aria-live="polite"></span></div>' +
      '<ol class="comment-list"></ol>' +
      '<form class="note-form" novalidate>' +
        '<input class="note-name" name="name" maxlength="40" placeholder="Your name" autocomplete="name" aria-label="Your name" required />' +
        '<textarea class="note-text" name="note" rows="3" maxlength="600" placeholder="Write a note&hellip;" aria-label="Your note" required></textarea>' +
        '<button class="comments-btn" type="submit">Add note</button>' +
      '</form>' +
      '<p class="comments-hint">Notes get written up in the journal&rsquo;s style.</p>' +
      '</section>';
  }
  function ago(iso) {
    var d = new Date(iso), s = (Date.now() - d) / 1000;
    if (isNaN(s)) return '';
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
  function initial(name) { return esc((String(name).trim()[0] || '?').toUpperCase()); }
  function noteHTML(n, mine, i) {
    return '<li class="comment' + (mine ? ' mine' : '') + '" style="--tilt:' + (i % 2 ? .5 : -.5) + 'deg">' +
      '<span class="avatar" aria-hidden="true">' + initial(n.name) + '</span>' +
      '<div class="comment-main"><p class="comment-who"><span class="comment-name">' + esc(n.name) + '</span>' +
      '<time datetime="' + esc(n.at) + '">' + ago(n.at) + '</time></p>' +
      '<div class="comment-text">' + paragraphs(n.text) + '</div>' +
      '<p class="comment-retold">' + (mine ? 'Only you see this for now. It joins the journal once it&rsquo;s written up.' : 'retold by the journal') + '</p>' +
      '</div></li>';
  }
  function pendingFor(day, published) {
    var mine = store(LS_KEY) || [];
    return mine.filter(function (p) {
      if (String(p.day) !== String(day)) return false;
      // drop once a published note from the same name appears at about the same time
      return !published.some(function (n) {
        return n.name === p.name && Math.abs(new Date(n.at) - new Date(p.at)) < 15 * 60 * 1000;
      });
    });
  }
  function drawComments(sec) {
    var day = sec.getAttribute('data-day');
    var published = (state.notes[day] || []).filter(function (p) { return p && !p.hidden && p.text; }).slice(0, MAX_COMMENTS);
    var pending = pendingFor(day, published);
    var n = Math.min(published.length + pending.length, MAX_COMMENTS);
    sec.querySelector('.comments-count').innerHTML = dots(n) + '<span>' + n + ' of ' + MAX_COMMENTS + '</span>';
    var html = published.map(function (p, i) { return noteHTML(p, false, i); })
      .concat(pending.map(function (p, i) { return noteHTML({ name: p.name, text: p.note, at: p.at }, true, published.length + i); }));
    sec.querySelector('.comment-list').innerHTML = html.length ? html.join('') : '<li class="comment-empty">No notes yet. Be the first.</li>';
    var form = sec.querySelector('.note-form');
    var full = n >= MAX_COMMENTS;
    form.hidden = full;
    sec.querySelector('.comments-hint').innerHTML = full
      ? '<span class="comments-closed">That&rsquo;s five. Notes are closed for this day.</span>'
      : 'Notes get written up in the journal&rsquo;s style.';
  }
  function bindComments() {
    var c = state.trip.comments;
    if (!c) return;
    var secs = [].slice.call(document.querySelectorAll('.comments'));
    var name = store(LS_NAME) || '';
    secs.forEach(function (sec) {
      sec.querySelector('.note-name').value = name;
      drawComments(sec);
      sec.querySelector('.note-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, nm = f.name.value.trim(), note = f.note.value.trim();
        if (!nm) { f.name.focus(); return; }
        if (!note) { f.note.focus(); return; }
        var day = sec.getAttribute('data-day');
        var body = new URLSearchParams();
        body.append(c.fields.day, day);
        body.append(c.fields.name, nm);
        body.append(c.fields.note, note);
        fetch(c.form, { method: 'POST', mode: 'no-cors', body: body }).catch(function () {});
        var mine = store(LS_KEY) || [];
        mine.push({ day: day, name: nm, note: note, at: new Date().toISOString() });
        store(LS_KEY, mine);
        store(LS_NAME, nm);
        f.note.value = '';
        drawComments(sec);
        pollForRetold(secs);
      });
    });
    loadNotes(secs);
  }
  // Retold notes are read straight from the repo, so a new one shows within a minute
  // without waiting for the site to republish; the published copy is the fallback.
  var NOTES_LIVE = 'https://api.github.com/repos/amitdu6ey/experiments/contents/journal/comments/notes.json?ref=main';
  var pollTimer = null;
  function getJSON(url, headers) {
    return fetch(url, { headers: headers || {}, cache: 'no-store' }).then(function (r) { if (!r.ok) throw r; return r.json(); });
  }
  function loadNotes(secs) {
    if (!window.fetch) return Promise.resolve();
    return getJSON(NOTES_LIVE + '&t=' + Date.now(), { Accept: 'application/vnd.github.raw+json' })
      .catch(function () { return getJSON('comments/notes.json?' + Date.now()); })
      .catch(function () { return null; })
      .then(function (m) { if (m) state.notes = m; secs.forEach(drawComments); });
  }
  // After someone adds a note, look for its retold version for a few minutes.
  function pollForRetold(secs) {
    var tries = 0;
    clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      tries++;
      loadNotes(secs).then(function () {
        var waiting = secs.some(function (sec) {
          var day = sec.getAttribute('data-day');
          return pendingFor(day, state.notes[day] || []).length;
        });
        if (!waiting || tries >= 12) clearInterval(pollTimer);
      });
    }, 15000);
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
