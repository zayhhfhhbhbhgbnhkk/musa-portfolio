/* ============================================================
   Musa Store — backend.js  (window.MusaDB)
   Firebase project: musa-whatsapp-bot (existing project)
   Collections: musa_site_projects, musa_site_videos,
     musa_site_likes, musa_site_comments, musa_site_saves,
     musa_site_guests, musa_site_settings,
     musa_site_categories
   Usage on any page (one script tag is enough — the Firebase
   compat SDK is loaded from the gstatic CDN automatically):
     <script src="assets/backend.js"></script>
     <script>
       MusaDB.init().then(function(s){ console.log(s.mode); });
       MusaDB.getProjects().then(...)
       MusaDB.toggleLike(videoId).then(...)
     </script>
   If Firestore is unreachable or its rules do not allow the
   musa_site_* collections yet, everything falls back to
   localStorage on this device so the site never breaks, and
   the real status is printed to the console + MusaDB.status.
   ============================================================ */
(function () {
  'use strict';

  /* Public Firebase web config (same project as Musa Store
     for Reseller). This is a public web config, not a secret;
     real protection is the Firestore/Storage rules. */
  var FIREBASE_CONFIG = {
  "apiKey": "AIzaSyCPQczy7UOuJOwd7MuMsgM8lELoS6VjPtE",
  "authDomain": "musa-whatsapp-bot.firebaseapp.com",
  "projectId": "musa-whatsapp-bot",
  "storageBucket": "musa-whatsapp-bot.firebasestorage.app",
  "messagingSenderId": "128619669418",
  "appId": "1:128619669418:web:9fd8faddbe20da42422dd3"
};

  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var COL = {
    projects: 'musa_site_projects',
    videos: 'musa_site_videos',
    likes: 'musa_site_likes',
    comments: 'musa_site_comments',
    saves: 'musa_site_saves',
    guests: 'musa_site_guests',
    settings: 'musa_site_settings',
    categories: 'musa_site_categories'
  };
  var LS = 'musa_site_local_';

  var DEFAULT_SETTINGS = {
    "siteName": "Musa Store",
    "tagline": "Professional Websites",
    "logo": "images/musa-logo-cut.png",
    "hero": {
      "eyebrow": "Free Demo First",
      "heading": "Your Business Deserves a Professional Website",
      "subheading": "We build modern business websites with online ordering, a simple admin panel and orders straight to your WhatsApp. See your free demo first, then decide.",
      "freeDemoText": "Free demo first. You only pay when you love it."
    },
    "dashboard": {
      "auto": true,
      "totalOverride": null,
      "demoOverride": null,
      "liveOverride": null,
      "freeDemoLabel": "FREE"
    },
    "contacts": {
      "whatsapp1": "0311 4033546",
      "whatsapp2": "0343 8220191",
      "phone": "",
      "email": "",
      "address": "Sargodha, Pakistan"
    },
    "readyMessages": {
      "general": "Assalam o Alaikum, mujhe apne business ke liye website chahiye. Free demo bana dein.",
      "freeDemo": "Assalam o Alaikum, mujhe apne business ke liye FREE demo chahiye. Detail bata dein.",
      "project": "Assalam o Alaikum, mujhe {name} jaisi website chahiye. Free demo bana dein.",
      "category": "Assalam o Alaikum, mujhe apne {category} business ke liye website chahiye. Free demo bana dein."
    },
    "social": {
      "facebook": "",
      "instagram": "",
      "youtube": "",
      "tiktok": "",
      "threads": "",
      "x": ""
    },
    "socialAccounts": [],
    "services": [
      {
        "icon": "web",
        "name": "Business Websites",
        "description": "Professional website for your business — your logo, your products, online ordering and WhatsApp orders.",
        "features": [
          "65 business categories",
          "Online ordering + cart",
          "Admin panel included",
          "FREE demo first"
        ],
        "button": "Get My Website",
        "whatsappMessage": "Assalam o Alaikum, mujhe apne business ke liye website banwani hai. FREE demo se shuru karte hain.",
        "id": "service1",
        "order": 1
      },
      {
        "icon": "social",
        "name": "Social Media Services",
        "description": "Short videos, posts and page management that bring real customers to your business.",
        "features": [
          "TikTok, YouTube, Facebook, Instagram",
          "Animated ad videos",
          "Page setup and management",
          "Regular posting"
        ],
        "button": "Start on WhatsApp",
        "whatsappMessage": "Assalam o Alaikum, mujhe apne business ke liye social media service chahiye. Detail bata dein.",
        "id": "service2",
        "order": 2
      },
      {
        "icon": "crown",
        "name": "Premium Accounts",
        "description": "Premium subscriptions and accounts at affordable prices with quick WhatsApp delivery.",
        "features": [
          "Streaming and tools accounts",
          "Student-friendly prices",
          "Quick delivery",
          "Support after delivery"
        ],
        "button": "Ask Prices",
        "whatsappMessage": "Assalam o Alaikum, mujhe premium accounts ki latest list aur prices chahiye.",
        "id": "service3",
        "order": 3
      },
      {
        "icon": "course",
        "name": "Online Courses",
        "description": "Skill courses to learn and earn — web development, freelancing and more.",
        "features": [
          "Web development courses",
          "Freelancing guidance",
          "Low prices for students",
          "Learn at your own pace"
        ],
        "button": "Course List",
        "whatsappMessage": "Assalam o Alaikum, mujhe courses ki list aur prices chahiye.",
        "id": "service4",
        "order": 4
      },
      {
        "icon": "growth",
        "name": "SMM — Social Growth",
        "description": "Followers, views and engagement services to grow your pages faster.",
        "features": [
          "Followers and likes",
          "Views and watch time",
          "All major platforms",
          "Fast start"
        ],
        "button": "Grow My Page",
        "whatsappMessage": "Assalam o Alaikum, mujhe apne page ke liye SMM service chahiye. Detail bata dein.",
        "id": "service5",
        "order": 5
      },
      {
        "icon": "order",
        "name": "Online Ordering System",
        "description": "Complete ordering system for restaurants and shops — menu, cart, checkout and order status.",
        "features": [
          "Menu with categories",
          "Cart and checkout",
          "Live location order",
          "Order status for customer"
        ],
        "button": "Order System",
        "whatsappMessage": "Assalam o Alaikum, mujhe apni shop ke liye online ordering system chahiye.",
        "id": "service6",
        "order": 6
      }
    ],
    "courses": [
      {
        "id": "course1",
        "icon": "book",
        "name": "Website Building",
        "description": "Learn how professional business websites are planned, designed and launched, step by step.",
        "features": [],
        "button": "Course Detail",
        "whatsappMessage": "Assalam o Alaikum, mujhe Website Building course ki detail chahiye.",
        "order": 1
      },
      {
        "id": "course2",
        "icon": "chart",
        "name": "Social Media Marketing",
        "description": "Grow pages, create content that sells and turn followers into real customers.",
        "features": [],
        "button": "Course Detail",
        "whatsappMessage": "Assalam o Alaikum, mujhe Social Media Marketing course ki detail chahiye.",
        "order": 2
      },
      {
        "id": "course3",
        "icon": "spark",
        "name": "Freelancing Starter",
        "description": "Start offering digital services, find your first clients and deliver work professionally.",
        "features": [],
        "button": "Course Detail",
        "whatsappMessage": "Assalam o Alaikum, mujhe Freelancing Starter course ki detail chahiye.",
        "order": 3
      }
    ],
    "sellingPoints": [
      {
        "icon": "shield",
        "title": "Demo Before Payment",
        "description": "You see your complete website demo first. Pay only when you love it — no risk, no tension.",
        "id": "selling1",
        "order": 1
      },
      {
        "icon": "bolt",
        "title": "Fast and Professional",
        "description": "Premium design, fast loading and smooth mobile experience — your business will look big and trusted.",
        "id": "selling2",
        "order": 2
      },
      {
        "icon": "heart",
        "title": "Made For Your Business",
        "description": "Your logo, your products, your prices, your WhatsApp number — everything is yours, nothing dummy.",
        "id": "selling3",
        "order": 3
      },
      {
        "icon": "clock",
        "title": "Support After Delivery",
        "description": "We stay with you after delivery. Any change or question, just message us on WhatsApp.",
        "id": "selling4",
        "order": 4
      },
      {
        "icon": "star",
        "title": "65 Categories Ready",
        "description": "Restaurant to factory, salon to school — videos and demos are ready for 65 business categories.",
        "id": "selling5",
        "order": 5
      },
      {
        "icon": "growth",
        "title": "Complete Online Growth",
        "description": "Website, social media, premium accounts, courses and SMM — everything from one trusted place.",
        "id": "selling6",
        "order": 6
      }
    ],
    "reseller": {
      "url": "https://zayhhfhhbhbhgbnhkk.github.io/musa-store-reseller/",
      "title": "Resellers",
      "text": "Reseller partner panel, right here inside Musa Store. Open it, work, and come back with the back button.",
      "button": "Open Reseller Panel"
    },
    "footerLine": "Professional websites, online ordering, social media services and courses. Free demo first, always.",
    "servicesText": "",
    "coursesText": ""
  };

  var db = null, auth = null, storage = null;
  var initPromise = null;
  var status = { mode: 'starting', online: false, reason: '', user: null };

  /* ---------- small helpers ---------- */
  function log() { try { console.log.apply(console, ['[MusaDB]'].concat([].slice.call(arguments))); } catch (e) {} }
  function warn() { try { console.warn.apply(console, ['[MusaDB]'].concat([].slice.call(arguments))); } catch (e) {} }
  function now() { return Date.now(); }
  function uid(prefix) {
    var s = '';
    try {
      var a = new Uint8Array(10); (window.crypto || {}).getRandomValues && crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    } catch (e) {}
    if (!s) s = Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
    return (prefix || '') + s;
  }
  function safeId(v) { return String(v == null ? '' : v).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item'; }
  function withTimeout(p, ms, label) {
    return Promise.race([p, new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error('timeout: ' + (label || 'firestore'))); }, ms || 7000);
    })]);
  }
  function errCode(e) { return (e && (e.code || e.message)) || String(e || 'unknown'); }

  /* ---------- localStorage fallback store ---------- */
  function lsGet(key, fallback) {
    try { var v = localStorage.getItem(LS + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function lsSet(key, val) { try { localStorage.setItem(LS + key, JSON.stringify(val)); } catch (e) {} }
  function localList(name) { return lsGet(name, []); }
  function localSaveList(name, list) { lsSet(name, list); }

  /* ---------- guest identity ---------- */
  function guestId() {
    var id = null;
    try { id = localStorage.getItem('musa_site_guest_id'); } catch (e) {}
    if (!id) {
      id = uid('g_');
      try { localStorage.setItem('musa_site_guest_id', id); } catch (e) {}
      lsSet('guest_first_seen', now());
    }
    registerGuest(id);
    return id;
  }
  var guestRegistered = false;
  function registerGuest(id) {
    if (guestRegistered) return;
    guestRegistered = true;
    var first = lsGet('guest_first_seen', now());
    var rec = { guestId: id, firstSeen: first, lastSeen: now() };
    var guests = localList('guests');
    var found = false;
    guests = guests.map(function (g) { if (g.guestId === id) { found = true; return rec; } return g; });
    if (!found) guests.push(rec);
    localSaveList('guests', guests);
    init().then(function () {
      if (!status.online || !db) return;
      return withTimeout(db.collection(COL.guests).doc(id).set(rec, { merge: true }), 7000, 'guest');
    }).catch(function (e) { warn('guest record not saved to Firestore:', errCode(e)); });
  }

  /* ---------- SDK loading + init ---------- */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('sdk load failed: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadSdk() {
    if (window.firebase && firebase.firestore) return Promise.resolve();
    return loadScript(SDK + 'firebase-app-compat.js')
      .then(function () { return loadScript(SDK + 'firebase-firestore-compat.js'); })
      .then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); })
      .then(function () { return loadScript(SDK + 'firebase-storage-compat.js'); });
  }

  function probe() {
    /* One cheap read decides online vs local honestly. */
    return withTimeout(db.collection(COL.settings).doc('main').get(), 7000, 'probe')
      .then(function () {
        status.mode = 'firestore'; status.online = true; status.reason = '';
        log('Firestore connected (project ' + FIREBASE_CONFIG.projectId + ', musa_site_* collections).');
        return status;
      })
      .catch(function (e) {
        status.mode = 'local'; status.online = false; status.reason = errCode(e);
        warn('Firestore NOT available (' + status.reason + '). ' +
          'Local fallback active on this device. If this says permission-denied, ' +
          'the musa_site_* Firestore rules still need to be published in the Firebase console.');
        return status;
      });
  }

  function init(force) {
    if (initPromise && !force) return initPromise;
    initPromise = loadSdk().then(function () {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      db = firebase.firestore();
      try { auth = firebase.auth(); } catch (e) { auth = null; }
      try { storage = firebase.storage(); } catch (e) { storage = null; }
      if (auth) auth.onAuthStateChanged(function (u) { status.user = u ? u.email : null; });
      return probe();
    }).catch(function (e) {
      status.mode = 'local'; status.online = false; status.reason = errCode(e);
      warn('Firebase SDK could not load (' + status.reason + '). Local fallback active.');
      return status;
    });
    return initPromise;
  }

  /* ---------- normalisers (frontend-friendly shapes) ---------- */
  function normProject(id, d) {
    d = d || {};
    return {
      id: id,
      title: d.title || d.name || '',
      name: d.title || d.name || '',
      description: d.description || d.desc || '',
      link: d.link || d.url || '',
      url: d.link || d.url || '',
      image: d.image || d.screenshot || d.img || '',
      screenshot: d.image || d.screenshot || d.img || '',
      logo: d.logo || '',
      screenshots: Array.isArray(d.screenshots) ? d.screenshots
        : ((d.image || d.screenshot || d.img) ? [d.image || d.screenshot || d.img] : []),
      status: (d.status === 'live' ? 'live' : 'demo'),
      category: d.category || '',
      features: Array.isArray(d.features) ? d.features : [],
      order: typeof d.order === 'number' ? d.order : 999,
      createdAt: d.createdAt || 0, updatedAt: d.updatedAt || 0
    };
  }
  function normVideo(id, d) {
    d = d || {};
    var src = d.src || d.url || d.link || '';
    var poster = d.poster || d.thumb || d.thumbnail || '';
    return {
      id: id,
      title: d.title || '',
      category: d.category || '',
      categoryName: d.categoryName || '',
      type: d.type || '',
      url: src,
      src: src,
      link: src,
      desc: d.desc || d.description || '',
      description: d.desc || d.description || '',
      thumb: poster,
      thumbnail: poster,
      poster: poster,
      order: typeof d.order === 'number' ? d.order : 999,
      createdAt: d.createdAt || 0, updatedAt: d.updatedAt || 0
    };
  }
  function normCategory(id, d) {
    d = d || {};
    return {
      id: id,
      name: d.name || d.title || '',
      icon: d.icon || '',
      tag: d.tag || '',
      video: d.video || '',
      videos: Array.isArray(d.videos) ? d.videos : (d.video ? [id] : []),
      demos: Array.isArray(d.demos) ? d.demos : [],
      order: typeof d.order === 'number' ? d.order : 999,
      createdAt: d.createdAt || 0, updatedAt: d.updatedAt || 0
    };
  }
  function sortList(list) {
    return list.sort(function (a, b) {
      return (a.order - b.order) || ((b.createdAt || 0) - (a.createdAt || 0));
    });
  }
  /* Generic deep merge: saved settings win key by key, nested
     objects merge recursively, arrays from settings replace the
     default array as-is, and no key is ever stripped (unknown /
     future admin keys survive a round-trip). */
  function deepMerge(base, over) {
    if (Array.isArray(over)) return JSON.parse(JSON.stringify(over));
    if (!over || typeof over !== 'object') return over === undefined ? base : over;
    var out = (base && typeof base === 'object' && !Array.isArray(base))
      ? JSON.parse(JSON.stringify(base)) : {};
    for (var key in over) {
      if (!Object.prototype.hasOwnProperty.call(over, key)) continue;
      out[key] = deepMerge(out[key], over[key]);
    }
    return out;
  }
  function mergeSettings(d) {
    var out = deepMerge(DEFAULT_SETTINGS, d || {});
    out.updatedAt = (d && d.updatedAt) || 0;
    return out;
  }

  /* ---------- reads ---------- */
  function readCollection(name, norm) {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL[name]).get(), 9000, name).then(function (snap) {
          var list = [];
          snap.forEach(function (doc) { list.push(norm(doc.id, doc.data())); });
          if (!list.length) {
            var local = localList(name).map(function (d) { return norm(d.id, d); });
            if (local.length) { log(name + ': Firestore empty, showing ' + local.length + ' local item(s) from this device.'); return sortList(local); }
          }
          return sortList(list);
        }).catch(function (e) {
          warn(name + ' read failed (' + errCode(e) + '), using local data.');
          return sortList(localList(name).map(function (d) { return norm(d.id, d); }));
        });
      }
      return sortList(localList(name).map(function (d) { return norm(d.id, d); }));
    });
  }
  function getProjects() { return readCollection('projects', normProject); }
  function getVideos() { return readCollection('videos', normVideo); }
  function getCategories() { return readCollection('categories', normCategory); }

  function getSettings() {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.settings).doc('main').get(), 7000, 'settings')
          .then(function (doc) {
            if (doc.exists) return mergeSettings(doc.data());
            return mergeSettings(lsGet('settings', null));
          })
          .catch(function (e) {
            warn('settings read failed (' + errCode(e) + '), using local/default settings.');
            return mergeSettings(lsGet('settings', null));
          });
      }
      return mergeSettings(lsGet('settings', null));
    });
  }

  /* ---------- likes / saves / comments ---------- */
  function pairId(videoId) { return safeId(videoId) + '__' + guestId(); }

  function localPairs(name) { return localList(name); } // [{id,videoId,guestId,createdAt}]
  function togglePair(name, videoId) {
    var gid = guestId(), id = pairId(videoId);
    return init().then(function () {
      if (status.online && db) {
        var ref = db.collection(COL[name]).doc(id);
        return withTimeout(ref.get(), 7000, name).then(function (doc) {
          if (doc.exists) return withTimeout(ref.delete(), 7000, name).then(function () { return false; });
          return withTimeout(ref.set({ videoId: String(videoId), guestId: gid, createdAt: now() }), 7000, name)
            .then(function () { return true; });
        });
      }
      throw new Error('offline-local');
    }).catch(function (e) {
      if (status.online) warn(name + ' toggle failed (' + errCode(e) + '), saved locally instead.');
      var list = localPairs(name), exists = list.some(function (x) { return x.id === id; });
      list = exists ? list.filter(function (x) { return x.id !== id; })
                    : list.concat([{ id: id, videoId: String(videoId), guestId: gid, createdAt: now() }]);
      localSaveList(name, list);
      return !exists;
    });
  }
  function pairCount(name, videoId) {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL[name]).where('videoId', '==', String(videoId)).get(), 9000, name + 'Count')
          .then(function (snap) { return snap.size; });
      }
      throw new Error('offline-local');
    }).catch(function () {
      return localPairs(name).filter(function (x) { return x.videoId === String(videoId); }).length;
    });
  }
  function pairState(name, videoId) {
    var id = pairId(videoId);
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL[name]).doc(id).get(), 7000, name)
          .then(function (doc) { return doc.exists; });
      }
      throw new Error('offline-local');
    }).catch(function () {
      return localPairs(name).some(function (x) { return x.id === id; });
    });
  }

  function toggleLike(videoId) {
    return togglePair('likes', videoId).then(function (liked) {
      return likeCount(videoId).then(function (count) { return { liked: liked, count: count }; });
    });
  }
  function likeCount(videoId) { return pairCount('likes', videoId); }
  function isLiked(videoId) { return pairState('likes', videoId); }
  function toggleSave(videoId) {
    return togglePair('saves', videoId).then(function (saved) { return { saved: saved }; });
  }
  function isSaved(videoId) { return pairState('saves', videoId); }
  function getMySaves() {
    var gid = guestId();
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.saves).where('guestId', '==', gid).get(), 9000, 'saves')
          .then(function (snap) {
            var out = []; snap.forEach(function (d) { out.push(d.data().videoId); }); return out;
          });
      }
      throw new Error('offline-local');
    }).catch(function () {
      return localPairs('saves').filter(function (x) { return x.guestId === gid; })
        .map(function (x) { return x.videoId; });
    });
  }

  function addComment(videoId, text, name) {
    text = String(text || '').trim().slice(0, 500);
    if (!text) return Promise.reject(new Error('Comment is empty.'));
    var rec = {
      videoId: String(videoId), guestId: guestId(),
      name: String(name || 'Guest').slice(0, 40), text: text, createdAt: now()
    };
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.comments).add(rec), 7000, 'comment')
          .then(function (ref) { rec.id = ref.id; return rec; });
      }
      throw new Error('offline-local');
    }).catch(function (e) {
      if (status.online) warn('comment failed (' + errCode(e) + '), saved locally instead.');
      rec.id = uid('c_');
      var list = localList('comments'); list.push(rec); localSaveList('comments', list);
      return rec;
    });
  }
  function getComments(videoId) {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.comments).where('videoId', '==', String(videoId)).get(), 9000, 'comments')
          .then(function (snap) {
            var out = [];
            snap.forEach(function (d) { var v = d.data(); v.id = d.id; out.push(v); });
            return out.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
          });
      }
      throw new Error('offline-local');
    }).catch(function () {
      return localList('comments').filter(function (c) { return c.videoId === String(videoId); })
        .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    });
  }
  function commentCount(videoId) {
    return getComments(videoId).then(function (list) { return list.length; });
  }

  /* ---------- admin writes (used by the secret admin panel) ----------
     These need Firebase Auth admin sign-in + published rules to
     reach Firestore; otherwise they save locally and say so. */
  function adminSave(name, data) {
    data.updatedAt = now();
    if (!data.createdAt) data.createdAt = data.updatedAt;
    var id = data.id || uid(name.slice(0, 1) + '_');
    data.id = id;
    return init().then(function () {
      if (status.online && db) {
        var copy = JSON.parse(JSON.stringify(data)); delete copy.id;
        return withTimeout(db.collection(COL[name]).doc(id).set(copy, { merge: true }), 9000, name)
          .then(function () { return { ok: true, mode: 'firestore', id: id }; });
      }
      throw new Error('offline-local');
    }).catch(function (e) {
      var list = localList(name), found = false;
      list = list.map(function (x) { if (x.id === id) { found = true; return data; } return x; });
      if (!found) list.push(data);
      localSaveList(name, list);
      return { ok: true, mode: 'local', id: id, reason: errCode(e) };
    });
  }
  function adminDelete(name, id) {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL[name]).doc(id).delete(), 9000, name)
          .then(function () { return { ok: true, mode: 'firestore' }; });
      }
      throw new Error('offline-local');
    }).catch(function (e) {
      localSaveList(name, localList(name).filter(function (x) { return x.id !== id; }));
      return { ok: true, mode: 'local', reason: errCode(e) };
    }).then(function (res) {
      /* also drop any local copy so it cannot reappear */
      localSaveList(name, localList(name).filter(function (x) { return x.id !== id; }));
      return res;
    });
  }
  function saveSettings(settings) {
    var data = mergeSettings(settings); data.updatedAt = now();
    lsSet('settings', data);
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.settings).doc('main').set(data), 9000, 'settings')
          .then(function () { return { ok: true, mode: 'firestore' }; });
      }
      throw new Error('offline-local');
    }).catch(function (e) { return { ok: true, mode: 'local', reason: errCode(e) }; });
  }

  function signIn(email, password) {
    return init().then(function () {
      if (!auth) throw new Error('Firebase Auth SDK not loaded.');
      return withTimeout(auth.signInWithEmailAndPassword(email, password), 12000, 'auth')
        .then(function (cred) {
          status.user = cred.user.email;
          log('Admin signed in to Firebase Auth.');
          return init(true); /* re-probe now that we are signed in */
        });
    });
  }
  function signOut() {
    return init().then(function () { return auth ? auth.signOut() : null; })
      .then(function () { status.user = null; });
  }

  /* Upload a video file from the gallery to Firebase Storage.
     Rejects with the real error if Storage is not enabled /
     rules block it — the admin panel shows that message and
     the video-URL option keeps working either way. */
  function uploadVideo(file, onProgress) {
    return init().then(function () {
      if (!storage) throw new Error('Firebase Storage SDK not loaded.');
      var safe = String(file.name || 'video.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
      var ref = storage.ref('musa_site_videos/' + now() + '_' + safe);
      return new Promise(function (resolve, reject) {
        var task = ref.put(file, { contentType: file.type || 'video/mp4' });
        task.on('state_changed',
          function (snap) {
            if (onProgress && snap.totalBytes) onProgress(Math.round(snap.bytesTransferred / snap.totalBytes * 100));
          },
          function (e) { reject(e); },
          function () {
            task.snapshot.ref.getDownloadURL().then(resolve, reject);
          });
      });
    });
  }

  function adminCounts() {
    var names = ['projects', 'videos', 'categories', 'likes', 'comments', 'saves', 'guests'];
    return init().then(function () {
      if (!(status.online && db)) {
        var out = { mode: 'local' };
        names.forEach(function (n) { out[n] = localList(n).length; });
        return out;
      }
      var out = { mode: 'firestore' };
      return Promise.all(names.map(function (n) {
        return withTimeout(db.collection(COL[n]).get(), 9000, n)
          .then(function (snap) { out[n] = snap.size; })
          .catch(function () { out[n] = null; });
      })).then(function () { return out; });
    });
  }
  function getAllComments() {
    return init().then(function () {
      if (status.online && db) {
        return withTimeout(db.collection(COL.comments).get(), 9000, 'comments').then(function (snap) {
          var out = []; snap.forEach(function (d) { var v = d.data(); v.id = d.id; out.push(v); });
          return out.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        });
      }
      throw new Error('offline-local');
    }).catch(function () {
      return localList('comments').slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    });
  }
  /* Push anything saved locally (before rules were published)
     up to Firestore. Returns per-collection counts pushed. */
  function syncLocalToFirestore() {
    return init(true).then(function () {
      if (!status.online) throw new Error('Firestore still not reachable: ' + status.reason);
      var pushed = {};
      var jobs = ['projects', 'videos', 'categories'].map(function (name) {
        var list = localList(name); pushed[name] = 0;
        return Promise.all(list.map(function (item) {
          var copy = JSON.parse(JSON.stringify(item)); var id = copy.id || uid('x_'); delete copy.id;
          return db.collection(COL[name]).doc(id).set(copy, { merge: true })
            .then(function () { pushed[name]++; });
        }));
      });
      var s = lsGet('settings', null);
      if (s) jobs.push(db.collection(COL.settings).doc('main').set(s, { merge: true })
        .then(function () { pushed.settings = 1; }));
      return Promise.all(jobs).then(function () { return pushed; });
    });
  }

  window.MusaDB = {
    init: init,
    status: status,
    config: { projectId: FIREBASE_CONFIG.projectId, storageBucket: FIREBASE_CONFIG.storageBucket },
    guestId: guestId,
    getProjects: getProjects,
    getVideos: getVideos,
    getCategories: getCategories,
    getSettings: getSettings,
    toggleLike: toggleLike,
    likeCount: likeCount,
    isLiked: isLiked,
    addComment: addComment,
    getComments: getComments,
    commentCount: commentCount,
    toggleSave: toggleSave,
    isSaved: isSaved,
    getMySaves: getMySaves,
    /* admin panel */
    signIn: signIn,
    signOut: signOut,
    saveProject: function (p) { return adminSave('projects', p); },
    deleteProject: function (id) { return adminDelete('projects', id); },
    saveVideo: function (v) { return adminSave('videos', v); },
    deleteVideo: function (id) { return adminDelete('videos', id); },
    saveCategory: function (c) { return adminSave('categories', c); },
    deleteCategory: function (id) { return adminDelete('categories', id); },
    saveSettings: saveSettings,
    uploadVideo: uploadVideo,
    adminCounts: adminCounts,
    getAllComments: getAllComments,
    deleteComment: function (id) { return adminDelete('comments', id); },
    syncLocalToFirestore: syncLocalToFirestore
  };

  log('backend.js loaded. Call MusaDB.init() to connect.');
})();
