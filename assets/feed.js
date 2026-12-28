/* Musa Store — TikTok-style video feed.
 *
 * Istemal:
 *   <link rel="stylesheet" href="assets/feed.css">
 *   <script src="assets/feed.js"></script>
 *   MusaFeed.open([{id, title, category, src, desc}, ...]);   // optional 2nd arg: start index
 *   MusaFeed.close();
 *
 * Backend: window.MusaDB (guestId, toggleLike, addComment, getComments,
 * toggleSave, likeCount, commentCount) — sync ya Promise, dono chalte hain.
 * MusaDB na ho / koi method missing ya fail ho to localStorage fallback
 * khud sambhal leta hai, feed akela bhi poora chalta hai.
 *
 * Tap: play/pause; pehla tap sound bhi on kar deta hai (autoplay muted hota
 * hai). Upar right wala speaker button sirf sound on/off karta hai.
 */
(function () {
  'use strict';

  var WA_NUMBER = '923114033546'; /* Musa Store main WhatsApp */

  /* ---------------- SVG icons (emoji zero) ---------------- */
  function svg(path) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  var ICON = {
    heart: svg('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'),
    comment: svg('M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z'),
    bookmark: svg('M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z'),
    share: svg('M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z'),
    whatsapp: svg('M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3Z'),
    close: svg('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'),
    play: svg('M8 5v14l11-7z'),
    pause: svg('M6 19h4V5H6v14zm8-14v14h4V5h-4z'),
    volOn: svg('M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'),
    volOff: svg('M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z'),
    send: svg('M2.01 21 23 12 2.01 3 2 10l15 2-15 2z')
  };

  /* ---------------- localStorage fallback DB ---------------- */
  var LS_KEY = 'musa_feed_v1';
  var lsCache = null;
  function lsLoad() {
    if (lsCache) return lsCache;
    try { lsCache = JSON.parse(localStorage.getItem(LS_KEY)) || {}; }
    catch (e) { lsCache = {}; }
    if (!lsCache.likes) lsCache.likes = {};       /* id -> 1 (is guest ne like kiya) */
    if (!lsCache.saves) lsCache.saves = {};       /* id -> 1 */
    if (!lsCache.likeBase) lsCache.likeBase = {}; /* id -> count delta */
    if (!lsCache.comments) lsCache.comments = {}; /* id -> [{text,name,guestId,time}] */
    return lsCache;
  }
  function lsSave() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(lsCache)); } catch (e) { /* private mode */ }
  }

  var FallbackDB = {
    guestId: function () {
      var d = lsLoad();
      if (!d.guestId) {
        d.guestId = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
        lsSave();
      }
      return d.guestId;
    },
    toggleLike: function (id) {
      var d = lsLoad();
      var liked = !d.likes[id];
      if (liked) d.likes[id] = 1; else delete d.likes[id];
      d.likeBase[id] = Math.max(0, (d.likeBase[id] || 0) + (liked ? 1 : -1));
      lsSave();
      return { liked: liked, count: d.likeBase[id] };
    },
    toggleSave: function (id) {
      var d = lsLoad();
      var saved = !d.saves[id];
      if (saved) d.saves[id] = 1; else delete d.saves[id];
      lsSave();
      return { saved: saved };
    },
    addComment: function (id, text) {
      var d = lsLoad();
      var c = { text: text, name: 'Guest', guestId: FallbackDB.guestId(), time: Date.now() };
      (d.comments[id] = d.comments[id] || []).push(c);
      lsSave();
      return c;
    },
    getComments: function (id) { return (lsLoad().comments[id] || []).slice(); },
    likeCount: function (id) { return lsLoad().likeBase[id] || 0; },
    commentCount: function (id) { return (lsLoad().comments[id] || []).length; },
    isLiked: function (id) { return !!lsLoad().likes[id]; },
    isSaved: function (id) { return !!lsLoad().saves[id]; }
  };

  /* MusaDB pehle, missing/fail par fallback. Hamesha Promise deta hai. */
  function dbCall(method, args) {
    var db = window.MusaDB;
    if (db && typeof db[method] === 'function') {
      try {
        return Promise.resolve(db[method].apply(db, args)).catch(function () {
          return FallbackDB[method].apply(null, args);
        });
      } catch (e) { /* sync throw -> fallback */ }
    }
    return Promise.resolve(FallbackDB[method].apply(null, args));
  }
  function myGuestId() {
    var db = window.MusaDB;
    if (db && typeof db.guestId === 'function') {
      try { return db.guestId() || FallbackDB.guestId(); } catch (e) { /* fall through */ }
    }
    return FallbackDB.guestId();
  }

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtCount(n) {
    n = Math.max(0, Number(n) || 0);
    if (n >= 1000000) return trimNum(n / 1000000) + 'M';
    if (n >= 1000) return trimNum(n / 1000) + 'K';
    return String(Math.round(n));
  }
  function trimNum(x) { return (Math.round(x * 10) / 10).toString().replace(/\.0$/, ''); }
  function relTime(t) {
    var ms = typeof t === 'number' ? t : Date.parse(t);
    if (!ms || isNaN(ms)) return '';
    var s = Math.floor((Date.now() - ms) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 604800) return Math.floor(s / 86400) + 'd ago';
    return new Date(ms).toLocaleDateString();
  }
  /* MusaDB comment ki shape jo bhi ho, ek jaisi bana lo */
  function normComment(c) {
    if (typeof c === 'string') return { text: c, name: 'Guest', time: null, guestId: null };
    c = c || {};
    return {
      text: c.text != null ? c.text : (c.body != null ? c.body : (c.comment || '')),
      name: c.name || c.author || c.user || 'Guest',
      time: c.time != null ? c.time : (c.ts != null ? c.ts : (c.createdAt != null ? c.createdAt : c.date)),
      guestId: c.guestId || c.guest_id || null
    };
  }
  function waLink(video) {
    var msg = 'Assalam o Alaikum, mujhe apne ' + (video.category || 'business') +
      ' business ke liye website banwani hai. Maine Musa Store par "' +
      (video.title || 'website demo') + '" ki video dekh li hai. FREE demo se shuru karte hain.';
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  }

  /* ---------------- state ---------------- */
  var root = null, scroller = null, sheet = null, dim = null, toastEl = null;
  var slides = [];          /* [{video, el, vid, likeBtn, likeCountEl, commentCountEl, saveBtn, prog, state}] */
  var activeIdx = -1;
  var isOpen = false;
  var muted = true;         /* autoplay muted; tap/speaker se sound on */
  var sheetVideoIdx = -1;
  var ioPlay = null, ioLoad = null;
  var prevBodyOverflow = '';
  var toastTimer = null;

  function buildRoot() {
    root = document.createElement('div');
    root.className = 'mf-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Musa Store videos');
    root.innerHTML =
      '<div class="mf-scroller"></div>' +
      '<div class="mf-top">' +
        '<button class="mf-iconbtn mf-close" type="button" aria-label="Close videos">' + ICON.close + '</button>' +
        '<div class="mf-top-title"><small>Musa Store</small>Website Videos</div>' +
        '<button class="mf-iconbtn mf-sound" type="button" aria-label="Sound on or off">' + ICON.volOff + '</button>' +
      '</div>' +
      '<div class="mf-dim"></div>' +
      '<div class="mf-sheet" role="dialog" aria-label="Comments">' +
        '<div class="mf-sheet-head"><b class="mf-sheet-title">Comments</b>' +
          '<button class="mf-sheet-close" type="button" aria-label="Close comments">' + ICON.close + '</button></div>' +
        '<div class="mf-comments"></div>' +
        '<form class="mf-comment-form">' +
          '<input class="mf-comment-input" type="text" maxlength="300" placeholder="Write a comment..." autocomplete="off">' +
          '<button class="mf-send" type="submit" aria-label="Send comment">' + ICON.send + '</button>' +
        '</form>' +
      '</div>' +
      '<div class="mf-toast"></div>';
    document.body.appendChild(root);

    scroller = root.querySelector('.mf-scroller');
    sheet = root.querySelector('.mf-sheet');
    dim = root.querySelector('.mf-dim');
    toastEl = root.querySelector('.mf-toast');

    root.querySelector('.mf-close').addEventListener('click', close);
    root.querySelector('.mf-sound').addEventListener('click', function () { setMuted(!muted, true); });
    dim.addEventListener('click', closeSheet);
    root.querySelector('.mf-sheet-close').addEventListener('click', closeSheet);
    root.querySelector('.mf-comment-form').addEventListener('submit', onSendComment);

    /* tap = play/pause (+ pehle tap par sound on). Scroll ko tap na samjho. */
    var downX = 0, downY = 0, downT = 0;
    scroller.addEventListener('pointerdown', function (e) {
      downX = e.clientX; downY = e.clientY; downT = Date.now();
    });
    scroller.addEventListener('pointerup', function (e) {
      if (Math.abs(e.clientX - downX) > 12 || Math.abs(e.clientY - downY) > 12) return;
      if (Date.now() - downT > 400) return;
      if (e.target.closest('button, a, input, .mf-rail, .mf-info')) return;
      togglePlay();
    });

    document.addEventListener('keydown', onKey);
  }

  function onKey(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      if (sheet.classList.contains('mf-show')) closeSheet(); else close();
    } else if (sheet.classList.contains('mf-show')) {
      return;
    } else if (e.key === 'ArrowDown') { e.preventDefault(); goTo(activeIdx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); goTo(activeIdx - 1); }
    else if (e.key === ' ' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      e.preventDefault(); togglePlay();
    }
  }

  /* ---------------- slides ---------------- */
  function slideHTML(v) {
    return '<video class="mf-video" playsinline webkit-playsinline loop muted preload="none"' +
        (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + '></video>' +
      '<div class="mf-spin"></div>' +
      '<div class="mf-center">' + ICON.play + '</div>' +
      '<div class="mf-hint">' + ICON.volOff + 'Tap for sound</div>' +
      '<div class="mf-rail">' +
        '<button class="mf-act mf-like" type="button" aria-label="Like this video">' +
          '<span class="mf-bubble">' + ICON.heart + '</span><span class="mf-count">0</span></button>' +
        '<button class="mf-act mf-comment-btn" type="button" aria-label="Open comments">' +
          '<span class="mf-bubble">' + ICON.comment + '</span><span class="mf-count">0</span></button>' +
        '<button class="mf-act mf-save" type="button" aria-label="Save this video">' +
          '<span class="mf-bubble">' + ICON.bookmark + '</span><span class="mf-count">Save</span></button>' +
        '<button class="mf-act mf-share" type="button" aria-label="Share this video">' +
          '<span class="mf-bubble">' + ICON.share + '</span><span class="mf-count">Share</span></button>' +
        '<a class="mf-act mf-wa" target="_blank" rel="noopener" aria-label="Get this website on WhatsApp" href="' + esc(waLink(v)) + '">' +
          '<span class="mf-bubble">' + ICON.whatsapp + '</span><span class="mf-count">Get Site</span></a>' +
      '</div>' +
      '<div class="mf-info">' +
        (v.category ? '<span class="mf-cat">' + esc(v.category) + '</span>' : '') +
        '<h3 class="mf-title">' + esc(v.title || 'Website Demo') + '</h3>' +
        (v.desc ? '<p class="mf-desc">' + esc(v.desc) + '</p>' : '') +
        '<a class="mf-get" target="_blank" rel="noopener" href="' + esc(waLink(v)) + '">' +
          ICON.whatsapp + 'Get This Website</a>' +
      '</div>' +
      '<div class="mf-prog"><i></i></div>';
  }

  function buildSlides(videos) {
    scroller.innerHTML = '';
    slides = [];
    activeIdx = -1;

    if (!videos.length) {
      scroller.innerHTML = '<div class="mf-empty"><b>No videos yet</b>' +
        '<span>New website videos are coming soon. Message us on WhatsApp for a FREE demo.</span></div>';
      return;
    }

    videos.forEach(function (v, i) {
      var el = document.createElement('section');
      el.className = 'mf-slide';
      el.innerHTML = slideHTML(v);
      scroller.appendChild(el);

      var s = {
        video: v, el: el, vid: el.querySelector('.mf-video'),
        likeBtn: el.querySelector('.mf-like'),
        likeCountEl: el.querySelector('.mf-like .mf-count'),
        commentCountEl: el.querySelector('.mf-comment-btn .mf-count'),
        saveBtn: el.querySelector('.mf-save'),
        prog: el.querySelector('.mf-prog i'),
        center: el.querySelector('.mf-center'),
        loaded: false,
        state: {
          liked: !!v.liked, saved: !!v.saved,
          likes: Number(v.likes != null ? v.likes : v.likeCount) || 0,
          comments: Number(v.comments != null ? v.comments : v.commentCount) || 0
        }
      };
      slides.push(s);
      paintState(s);

      s.likeBtn.addEventListener('click', function () { onLike(i); });
      s.saveBtn.addEventListener('click', function () { onSave(i); });
      el.querySelector('.mf-comment-btn').addEventListener('click', function () { openSheet(i); });
      el.querySelector('.mf-share').addEventListener('click', function () { onShare(i); });

      s.vid.addEventListener('waiting', function () { el.classList.add('mf-buffering'); });
      s.vid.addEventListener('playing', function () {
        el.classList.remove('mf-buffering', 'mf-paused');
      });
      s.vid.addEventListener('pause', function () {
        el.classList.remove('mf-buffering');
        if (i === activeIdx && isOpen) el.classList.add('mf-paused');
      });
      s.vid.addEventListener('timeupdate', function () {
        if (s.vid.duration > 0) {
          s.prog.style.transform = 'scaleX(' + (s.vid.currentTime / s.vid.duration) + ')';
        }
      });

      /* asal counts backend se (video object wale sirf starting point hain) */
      dbCall('likeCount', [v.id]).then(function (n) {
        if (typeof n === 'number' && isFinite(n)) { s.state.likes = n; paintState(s); }
      });
      dbCall('commentCount', [v.id]).then(function (n) {
        if (typeof n === 'number' && isFinite(n)) { s.state.comments = n; paintState(s); }
      });
      if (window.MusaDB && typeof window.MusaDB.isLiked === 'function') {
        dbCall('isLiked', [v.id]).then(function (b) { s.state.liked = !!b; paintState(s); });
      } else if (!window.MusaDB) {
        s.state.liked = FallbackDB.isLiked(v.id); paintState(s);
      }
      if (window.MusaDB && typeof window.MusaDB.isSaved === 'function') {
        dbCall('isSaved', [v.id]).then(function (b) { s.state.saved = !!b; paintState(s); });
      } else if (!window.MusaDB) {
        s.state.saved = FallbackDB.isSaved(v.id); paintState(s);
      }
    });
  }

  function paintState(s) {
    s.likeBtn.classList.toggle('mf-liked', s.state.liked);
    s.likeBtn.setAttribute('aria-pressed', s.state.liked ? 'true' : 'false');
    s.likeCountEl.textContent = fmtCount(s.state.likes);
    s.commentCountEl.textContent = fmtCount(s.state.comments);
    s.saveBtn.classList.toggle('mf-saved', s.state.saved);
    s.saveBtn.setAttribute('aria-pressed', s.state.saved ? 'true' : 'false');
    s.saveBtn.querySelector('.mf-count').textContent = s.state.saved ? 'Saved' : 'Save';
  }

  /* ---------------- playback ---------------- */
  function loadSlide(s) {
    if (s.loaded || !s.video.src) return;
    s.loaded = true;
    s.vid.preload = 'auto';
    if (/\.b64\.txt($|\?)/.test(s.video.src)) {
      fetch(s.video.src).then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); })
        .then(function(t){ var b=t.replace(/\s+/g,''), bin=atob(b), bytes=new Uint8Array(bin.length);
          for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
          s.vid.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
          if(s.el.classList.contains('mf-active')) playSlide(s); })
        .catch(function(){ s.loaded=false; s.el.classList.add('mf-paused'); });
    } else { s.vid.src = s.video.src; }
  }

  function playSlide(s) {
    loadSlide(s);
    s.vid.muted = muted;
    s.el.classList.toggle('mf-showhint', muted);
    var p = s.vid.play();
    if (p && p.catch) p.catch(function () {
      /* autoplay roka gaya (maslan sound on tha) -> muted retry, warna play icon */
      if (!s.vid.muted) {
        s.vid.muted = true;
        var p2 = s.vid.play();
        if (p2 && p2.catch) p2.catch(function () { s.el.classList.add('mf-paused'); });
      } else {
        s.el.classList.add('mf-paused');
      }
    });
  }

  function setActive(i) {
    if (i === activeIdx || !slides[i]) return;
    slides.forEach(function (s, j) {
      if (j !== i && !s.vid.paused) s.vid.pause();
      s.el.classList.remove('mf-showhint');
      if (j !== i) s.el.classList.remove('mf-paused');
    });
    activeIdx = i;
    if (slides[i + 1]) loadSlide(slides[i + 1]); /* agla pehle se buffer */
    playSlide(slides[i]);
  }

  function goTo(i) {
    if (i < 0 || i >= slides.length) return;
    slides[i].el.scrollIntoView({ behavior: 'smooth' });
  }

  function togglePlay() {
    var s = slides[activeIdx];
    if (!s) return;
    if (s.vid.paused) {
      if (muted) setMuted(false, false); /* tap: play + sound on */
      playSlide(s);
      flashCenter(s, ICON.play);
    } else if (muted) {
      /* chal rahi hai lekin muted: pehla tap sirf sound kholta hai, pause nahi */
      setMuted(false, false);
      flashCenter(s, ICON.volOn);
    } else {
      s.vid.pause();
      flashCenter(s, ICON.pause);
    }
  }

  function flashCenter(s, icon) {
    s.center.innerHTML = icon;
    s.center.classList.remove('mf-flash');
    void s.center.offsetWidth; /* animation restart */
    s.center.classList.add('mf-flash');
    setTimeout(function () {
      s.center.classList.remove('mf-flash');
      s.center.innerHTML = ICON.play;
    }, 560);
  }

  function setMuted(m, toast) {
    muted = m;
    var btn = root.querySelector('.mf-sound');
    btn.innerHTML = muted ? ICON.volOff : ICON.volOn;
    slides.forEach(function (s, i) {
      s.vid.muted = muted;
      s.el.classList.toggle('mf-showhint', muted && i === activeIdx && !s.vid.paused);
    });
    if (toast) showToast(muted ? 'Sound off' : 'Sound on');
  }

  /* ---------------- actions ---------------- */
  function pop(btn) {
    btn.classList.remove('mf-pop');
    void btn.offsetWidth;
    btn.classList.add('mf-pop');
  }

  function onLike(i) {
    var s = slides[i];
    var prevLiked = s.state.liked, prevCount = s.state.likes;
    s.state.liked = !prevLiked;
    s.state.likes = Math.max(0, prevCount + (s.state.liked ? 1 : -1));
    paintState(s);
    if (s.state.liked) pop(s.likeBtn);
    dbCall('toggleLike', [s.video.id]).then(function (res) {
      if (typeof res === 'boolean') {
        s.state.liked = res;
        if (res !== prevLiked) s.state.likes = Math.max(0, prevCount + (res ? 1 : -1));
      } else if (typeof res === 'number') {
        s.state.likes = res;
      } else if (res && typeof res === 'object') {
        if (typeof res.liked === 'boolean') s.state.liked = res.liked;
        var n = res.count != null ? res.count : res.likeCount;
        if (typeof n === 'number') s.state.likes = n;
      }
      paintState(s);
    });
  }

  function onSave(i) {
    var s = slides[i];
    s.state.saved = !s.state.saved;
    paintState(s);
    if (s.state.saved) pop(s.saveBtn);
    showToast(s.state.saved ? 'Saved. Find it anytime on Musa Store.' : 'Removed from saved');
    dbCall('toggleSave', [s.video.id]).then(function (res) {
      if (typeof res === 'boolean') s.state.saved = res;
      else if (res && typeof res.saved === 'boolean') s.state.saved = res.saved;
      paintState(s);
    });
  }

  function onShare(i) {
    var v = slides[i].video;
    var data = {
      title: (v.title || 'Website Demo') + ' — Musa Store',
      text: 'Watch this ' + (v.category || 'business') + ' website demo on Musa Store. FREE demo first, pay only when you love it.',
      url: window.location.href
    };
    if (navigator.share) {
      navigator.share(data).catch(function () { /* user ne cancel kiya */ });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(data.url).then(function () {
        showToast('Link copied. Share it with anyone.');
      }, function () { window.open(waLink(v), '_blank'); });
    } else {
      window.open(waLink(v), '_blank');
    }
  }

  /* ---------------- comments sheet ---------------- */
  function openSheet(i) {
    sheetVideoIdx = i;
    var s = slides[i];
    root.querySelector('.mf-sheet-title').textContent =
      'Comments (' + fmtCount(s.state.comments) + ')';
    var box = root.querySelector('.mf-comments');
    box.innerHTML = '<div class="mf-comments-loading">Loading comments...</div>';
    dim.classList.add('mf-show');
    sheet.classList.add('mf-show');

    dbCall('getComments', [s.video.id]).then(function (list) {
      if (sheetVideoIdx !== i) return; /* sheet band / video badal gaya */
      renderComments(Array.isArray(list) ? list : []);
      s.state.comments = Array.isArray(list) ? list.length : s.state.comments;
      paintState(s);
      root.querySelector('.mf-sheet-title').textContent =
        'Comments (' + fmtCount(s.state.comments) + ')';
    });
    setTimeout(function () {
      var input = root.querySelector('.mf-comment-input');
      if (window.innerWidth > 760) input.focus(); /* mobile par keyboard khud na khule */
    }, 340);
  }

  function renderComments(list) {
    var box = root.querySelector('.mf-comments');
    if (!list.length) {
      box.innerHTML = '<div class="mf-comments-empty">No comments yet.<br>' +
        'Be the first to ask about this website.</div>';
      return;
    }
    var me = myGuestId();
    box.innerHTML = list.map(function (raw) {
      var c = normComment(raw);
      var mine = c.guestId && String(c.guestId) === String(me);
      var name = mine ? 'You' : c.name;
      var initial = (name || 'G').trim().charAt(0) || 'G';
      return '<div class="mf-comment">' +
        '<div class="mf-avatar">' + esc(initial) + '</div>' +
        '<div class="mf-comment-main">' +
          '<div class="mf-comment-name">' + esc(name) +
            (c.time ? '<time>' + esc(relTime(c.time)) + '</time>' : '') + '</div>' +
          '<div class="mf-comment-text">' + esc(c.text) + '</div>' +
        '</div></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function closeSheet() {
    sheet.classList.remove('mf-show');
    dim.classList.remove('mf-show');
    sheetVideoIdx = -1;
  }

  function onSendComment(e) {
    e.preventDefault();
    var i = sheetVideoIdx;
    if (i < 0 || !slides[i]) return;
    var input = root.querySelector('.mf-comment-input');
    var sendBtn = root.querySelector('.mf-send');
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendBtn.disabled = true;

    var s = slides[i];
    dbCall('addComment', [s.video.id, text]).then(function () {
      return dbCall('getComments', [s.video.id]);
    }).then(function (list) {
      sendBtn.disabled = false;
      if (Array.isArray(list) && list.length) {
        s.state.comments = list.length;
        if (sheetVideoIdx === i) renderComments(list);
      } else {
        s.state.comments += 1;
        if (sheetVideoIdx === i) {
          renderComments([{ text: text, name: 'You', guestId: myGuestId(), time: Date.now() }]);
        }
      }
      paintState(s);
      root.querySelector('.mf-sheet-title').textContent =
        'Comments (' + fmtCount(s.state.comments) + ')';
    }).catch(function () {
      sendBtn.disabled = false;
      showToast('Comment could not be sent. Try again.');
    });
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('mf-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('mf-show'); }, 2200);
  }

  /* ---------------- open / close ---------------- */
  function open(videos, startIndex) {
    if (!root) buildRoot();
    videos = Array.isArray(videos) ? videos : [];
    buildSlides(videos);
    muted = true;
    root.querySelector('.mf-sound').innerHTML = ICON.volOff;
    closeSheet();

    if (!isOpen) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    isOpen = true;
    root.classList.add('mf-open');

    var start = Math.min(Math.max(0, startIndex | 0), Math.max(0, slides.length - 1));
    /* seedha us video par jump (animation se pehle, pehli video flash na ho) */
    scroller.scrollTop = start * (scroller.clientHeight || window.innerHeight);

    if (ioPlay) ioPlay.disconnect();
    if (ioLoad) ioLoad.disconnect();
    if ('IntersectionObserver' in window) {
      ioLoad = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) loadSlide(slides[Number(en.target.dataset.idx)]);
        });
      }, { root: scroller, rootMargin: '60% 0px' });
      ioPlay = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.intersectionRatio >= 0.55) setActive(Number(en.target.dataset.idx));
        });
      }, { root: scroller, threshold: [0.55] });
      slides.forEach(function (s, i) {
        s.el.dataset.idx = i;
        ioLoad.observe(s.el);
        ioPlay.observe(s.el);
      });
    } else if (slides.length) {
      setActive(start); /* purana browser fallback */
    }
    /* pehli video foran chalao, observer ka intezar na karo */
    if (slides[start]) setTimeout(function () { if (isOpen) setActive(start); }, 60);
  }

  function close() {
    if (!root || !isOpen) return;
    isOpen = false;
    closeSheet();
    slides.forEach(function (s) {
      s.vid.pause();
      s.el.classList.remove('mf-paused', 'mf-showhint', 'mf-buffering');
    });
    if (ioPlay) ioPlay.disconnect();
    if (ioLoad) ioLoad.disconnect();
    root.classList.remove('mf-open');
    document.body.style.overflow = prevBodyOverflow;
    /* downloads band karo; dobara open par slides fresh bante hain */
    setTimeout(function () {
      if (isOpen) return;
      slides.forEach(function (s) {
        s.vid.removeAttribute('src');
        s.loaded = false;
        try { s.vid.load(); } catch (e) { /* ignore */ }
      });
      activeIdx = -1;
    }, 380);
  }

  window.MusaFeed = {
    open: open,
    close: close,
    isOpen: function () { return isOpen; }
  };
})();
