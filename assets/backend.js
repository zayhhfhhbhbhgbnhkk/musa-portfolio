/* ============================================================
   Musa Store — backend.js  (window.MusaDB)
   Firebase project: musa-whatsapp-bot (existing project)
   Collections: musa_site_projects, musa_site_videos,
     musa_site_likes, musa_site_comments, musa_site_saves,
     musa_site_guests, musa_site_settings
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
    settings: 'musa_site_settings'
  };
  var LS = 'musa_site_local_';

  var DEFAULT_SETTINGS = {
    dashboard: { websites: 12, categories: 65, clients: 0, videos: 0, support: '24/7' },
    servicesText: '',
    coursesText: '',
    social: { tiktok: '', youtube: '', facebook: '', instagram: '', threads: '' },
    contacts: {
      whatsapp1: '0311 4033546',
      whatsapp2: '0343 8220191',
      phone: '',
      email: '',
      address: 'Sargodha, Pakistan'
    }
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
      status: (d.status === 'live' ? 'live' : 'demo'),
      category: d.category || '',
      features: Array.isArray(d.features) ? d.features : [],
      order: typeof d.order === 'number' ? d.order : 999,
      createdAt: d.createdAt || 0, updatedAt: d.updatedAt || 0
    };
  }
  function normVideo(id, d) {
    d = d || {};
    return {
      id: id,
      title: d.title || '',
      category: d.category || '',
      url: d.url || d.link || '',
      thumb: d.thumb || d.thumbnail || '',
      order: typeof d.order === 'number' ? d.order : 999,
      createdAt: d.createdAt || 0, updatedAt: d.updatedAt || 0
    };
  }
  function sortList(list) {
    return list.sort(function (a, b) {
      return (a.order - b.order) || ((b.createdAt || 0) - (a.createdAt || 0));
    });
  }
  function mergeSettings(d) {
    var out = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    if (!d) return out;
    ['dashboard', 'social', 'contacts'].forEach(function (k) {
      if (d[k]) for (var key in d[k]) out[k][key] = d[k][key];
    });
    if (typeof d.servicesText === 'string') out.servicesText = d.servicesText;
    if (typeof d.coursesText === 'string') out.coursesText = d.coursesText;
    out.updatedAt = d.updatedAt || 0;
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
        return withTimeout(db.collection(COL.settings).doc('main').set(data, { merge: true }), 9000, 'settings')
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
    var names = ['projects', 'videos', 'likes', 'comments', 'saves', 'guests'];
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
      var jobs = ['projects', 'videos'].map(function (name) {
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
    saveSettings: saveSettings,
    uploadVideo: uploadVideo,
    adminCounts: adminCounts,
    getAllComments: getAllComments,
    deleteComment: function (id) { return adminDelete('comments', id); },
    syncLocalToFirestore: syncLocalToFirestore
  };

  log('backend.js loaded. Call MusaDB.init() to connect.');
})();
