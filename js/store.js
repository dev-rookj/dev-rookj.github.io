/* ==========================================================================
   Portfolio Store — Zero-Backend Persistence, Auth Hashing, PDF & Image
   Handling, and GitHub Contents API Direct Publishing
   ========================================================================== */

(function () {
  'use strict';

  var DB_NAME = 'dcit26_portfolio_db';
  var DB_VERSION = 1;
  var STORE_NAME = 'state';
  var RECORD_KEY = 'portfolio_v1';
  var LS_DATA_KEY = 'dcit26_portfolio_data_v1';
  var LS_SYNC_KEY = 'dcit26_portfolio_sync_ts';
  var LS_GH_CFG_KEY = 'dcit26_gh_publish_cfg_v1';
  var SESSION_AUTH_KEY = 'dcit26_student_panel_auth_v1';
  var DEFAULT_PASSWORD = 'student2026';
  var MANIFEST_URL = 'data/portfolio.json';

  var DEFAULT_GH_CONFIG = {
    owner: 'dev-rookj',
    repo: 'dev-rookj.github.io',
    branch: 'main',
    token: '',
    rememberToken: false
  };

  var ALLOCATED_UPLOAD_PATHS = {
    profile: 'uploads/profile/',
    quizzes: 'uploads/quizzes/',
    activities: 'uploads/activities/',
    projects: 'uploads/projects/',
    exams: 'uploads/exams/'
  };

  /* ---------- Pure-JS SHA-256 (works on file://, http://, and https://) ---------- */
  function sha256(message) {
    var utf8 = unescape(encodeURIComponent(String(message)));
    var bytes = [];
    for (var i = 0; i < utf8.length; i++) {
      bytes.push(utf8.charCodeAt(i));
    }

    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    var H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];

    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) {
      bytes.push(0x00);
    }

    var highBits = Math.floor(bitLen / 0x100000000);
    var lowBits = bitLen >>> 0;
    bytes.push((highBits >>> 24) & 0xff, (highBits >>> 16) & 0xff, (highBits >>> 8) & 0xff, highBits & 0xff);
    bytes.push((lowBits >>> 24) & 0xff, (lowBits >>> 16) & 0xff, (lowBits >>> 8) & 0xff, lowBits & 0xff);

    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }

    var w = new Array(64);
    for (var offset = 0; offset < bytes.length; offset += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = (
          (bytes[offset + t * 4] << 24) |
          (bytes[offset + t * 4 + 1] << 16) |
          (bytes[offset + t * 4 + 2] << 8) |
          (bytes[offset + t * 4 + 3])
        ) >>> 0;
      }
      for (var j = 16; j < 64; j++) {
        var s0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
        var s1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3];
      var e = H[4], f = H[5], g = H[6], h = H[7];

      for (var r = 0; r < 64; r++) {
        var S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[r] + w[r]) >>> 0;
        var S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0;
      H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0;
      H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0;
      H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0;
      H[7] = (H[7] + h) >>> 0;
    }

    return H.map(function (val) {
      return ('00000000' + val.toString(16)).slice(-8);
    }).join('');
  }

  /* ---------- Default Sample Data ---------- */
  function createDefaultState() {
    return {
      version: 2,
      publishedAt: '2026-12-22T16:00:00.000Z',
      _isLocalDraft: false,
      passwordHash: sha256(DEFAULT_PASSWORD),
      profile: {
        name: 'Tan, Jefferson Michael R.',
        description: 'Computer Science undergraduate documenting coursework for DCIT 26 (Application Development & Emerging Technologies). Focused on clean front-end engineering, responsive interface layout, and structured web architecture.',
        photo: 'uploads/profile/avatar-mxyt3iq6.jpg'
      },
      quizzes: [
        {
          id: 'quizzes-mxytedyq-yur7i',
          title: 'Quiz #2',
          date: '2026-10-06',
          image: 'uploads/quizzes/quizzes-mxytedyq-yur7i-mxytfxnr.jpg'
        },
        {
          id: 'quizzes-mxytc9cr-20zs4',
          title: 'Quiz #1',
          date: '2026-08-25',
          image: 'uploads/quizzes/quizzes-mxytc9cr-20zs4-mxytfxnr.jpg'
        }
      ],
      activities: [
        {
          id: 'act-01',
          title: 'Activity 1: Interface Critique & Accessibility Audit',
          date: '2026-09-21',
          pdfUrl: '',
          coverImage: 'assets/activity-ui-critique.svg'
        },
        {
          id: 'act-02',
          title: 'Activity 2: Git Workflow & GitHub Pages Publishing',
          date: '2026-10-12',
          pdfUrl: '',
          coverImage: 'assets/activity-git-workflow.svg'
        }
      ],
      projects: [
        {
          id: 'proj-01',
          title: 'Coursework Portfolio Web App',
          screenshots: ['assets/project-portfolio-site.svg'],
          description: 'Responsive HTML, CSS, and JavaScript student portfolio featuring a 3D-flat terminal UI, click-to-zoom previews, and a password-protected Student Panel with direct GitHub Pages publishing.',
          repoUrl: 'https://github.com/dev-rookj/dev-rookj.github.io',
          documents: []
        },
        {
          id: 'proj-02',
          title: 'Study Schedule & Task Board',
          screenshots: ['assets/project-task-tracker.svg'],
          description: 'Offline-first student Kanban tracker built to organize coursework activities, quiz reviews, and exam milestones.',
          repoUrl: '',
          documents: []
        }
      ],
      exams: {
        midterms: {
          date: '2026-10-30',
          image: 'assets/exam-midterms.svg'
        },
        finals: null
      }
    };
  }

  /* ---------- State Normalization ---------- */
  function normalizeState(raw) {
    var defaults = createDefaultState();
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    var profile = raw.profile && typeof raw.profile === 'object' ? raw.profile : defaults.profile;
    var exams = raw.exams && typeof raw.exams === 'object' ? raw.exams : {};

    function normalizeExam(entry) {
      if (!entry || typeof entry !== 'object') return null;
      var img = typeof entry.image === 'string' ? entry.image.trim() : '';
      var dt = typeof entry.date === 'string' ? entry.date.trim() : '';
      if (!img && !dt) return null;
      return { image: img, date: dt };
    }

    function normalizeQuizzes(list) {
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (item) { return item && typeof item === 'object'; })
        .map(function (item, idx) {
          return {
            id: typeof item.id === 'string' && item.id ? item.id : ('quiz-' + Date.now() + '-' + idx),
            title: typeof item.title === 'string' ? item.title : 'Untitled Quiz',
            date: typeof item.date === 'string' ? item.date : '',
            image: typeof item.image === 'string' ? item.image : ''
          };
        });
    }

    function normalizeActivities(list) {
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (item) { return item && typeof item === 'object'; })
        .map(function (item, idx) {
          var pdf = typeof item.pdfUrl === 'string' ? item.pdfUrl.trim() : '';
          var cover = typeof item.coverImage === 'string'
            ? item.coverImage.trim()
            : (typeof item.image === 'string' ? item.image.trim() : '');
          return {
            id: typeof item.id === 'string' && item.id ? item.id : ('act-' + Date.now() + '-' + idx),
            title: typeof item.title === 'string' ? item.title : 'Untitled Activity',
            date: typeof item.date === 'string' ? item.date : '',
            pdfUrl: pdf,
            coverImage: cover
          };
        });
    }

    function normalizeDocuments(docs) {
      if (!Array.isArray(docs)) return [];
      return docs
        .filter(function (doc) { return doc && typeof doc === 'object'; })
        .map(function (doc, idx) {
          return {
            id: typeof doc.id === 'string' && doc.id ? doc.id : ('doc-' + Date.now() + '-' + idx),
            title: typeof doc.title === 'string' && doc.title.trim() ? doc.title.trim() : 'Supporting Document',
            pdfUrl: typeof doc.pdfUrl === 'string' ? doc.pdfUrl.trim() : '',
            coverImage: typeof doc.coverImage === 'string' ? doc.coverImage.trim() : ''
          };
        })
        .filter(function (doc) { return Boolean(doc.title || doc.pdfUrl); });
    }

    function normalizeProjects(list) {
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (item) { return item && typeof item === 'object'; })
        .map(function (item, idx) {
          var screenshots = [];
          if (Array.isArray(item.screenshots)) {
            screenshots = item.screenshots
              .filter(function (s) { return typeof s === 'string' && s.trim(); })
              .map(function (s) { return s.trim(); });
          } else if (typeof item.image === 'string' && item.image.trim()) {
            screenshots = [item.image.trim()];
          }

          var repoUrl = typeof item.repoUrl === 'string'
            ? item.repoUrl.trim()
            : (typeof item.fileUrl === 'string' && /github\.com/i.test(item.fileUrl) ? item.fileUrl.trim() : '');

          return {
            id: typeof item.id === 'string' && item.id ? item.id : ('proj-' + Date.now() + '-' + idx),
            title: typeof item.title === 'string' ? item.title : 'Untitled Project',
            screenshots: screenshots,
            description: typeof item.description === 'string' ? item.description : '',
            repoUrl: repoUrl,
            documents: normalizeDocuments(item.documents)
          };
        });
    }

    return {
      version: 2,
      publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : defaults.publishedAt,
      _isLocalDraft: Boolean(raw._isLocalDraft),
      passwordHash: typeof raw.passwordHash === 'string' && raw.passwordHash.length === 64
        ? raw.passwordHash
        : defaults.passwordHash,
      profile: {
        name: typeof profile.name === 'string' && profile.name.trim() ? profile.name : defaults.profile.name,
        description: typeof profile.description === 'string' ? profile.description : '',
        photo: typeof profile.photo === 'string' ? profile.photo : ''
      },
      quizzes: Array.isArray(raw.quizzes) ? normalizeQuizzes(raw.quizzes) : defaults.quizzes,
      activities: Array.isArray(raw.activities) ? normalizeActivities(raw.activities) : defaults.activities,
      projects: Array.isArray(raw.projects) ? normalizeProjects(raw.projects) : defaults.projects,
      exams: {
        midterms: 'midterms' in exams ? normalizeExam(exams.midterms) : defaults.exams.midterms,
        finals: 'finals' in exams ? normalizeExam(exams.finals) : defaults.exams.finals
      }
    };
  }

  /* ---------- Storage Backend (IndexedDB primary, localStorage fallback) ---------- */
  function canUseIndexedDB() {
    if (window.location.protocol === 'file:') return false;
    return typeof window.indexedDB !== 'undefined';
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      try {
        var req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (event) {
          var db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (err) {
        reject(err);
      }
    });
  }

  function idbGet() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var req = store.get(RECORD_KEY);
        req.onsuccess = function () {
          db.close();
          resolve(req.result || null);
        };
        req.onerror = function () {
          db.close();
          reject(req.error);
        };
      });
    });
  }

  function idbSet(data) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        store.put(data, RECORD_KEY);
        tx.oncomplete = function () {
          db.close();
          resolve();
        };
        tx.onerror = function () {
          db.close();
          reject(tx.error);
        };
      });
    });
  }

  function lsGet() {
    try {
      var raw = window.localStorage.getItem(LS_DATA_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function lsSet(data) {
    window.localStorage.setItem(LS_DATA_KEY, JSON.stringify(data));
  }

  var channel = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('dcit26_portfolio_channel')
    : null;

  function broadcastUpdate() {
    try {
      window.localStorage.setItem(LS_SYNC_KEY, String(Date.now()));
    } catch (e) { /* ignore */ }
    if (channel) {
      try { channel.postMessage({ type: 'state-updated', ts: Date.now() }); } catch (e) { /* ignore */ }
    }
  }

  function fetchRepoManifest() {
    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
      return Promise.resolve(null);
    }
    return window.fetch(MANIFEST_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (json) {
        if (!json || typeof json !== 'object') return null;
        var clean = normalizeState(json);
        clean._isLocalDraft = false;
        return clean;
      })
      .catch(function () {
        return null;
      });
  }

  function loadLocalRaw() {
    if (canUseIndexedDB()) {
      return idbGet()
        .then(function (found) {
          return found || lsGet() || null;
        })
        .catch(function () {
          return lsGet() || null;
        });
    }
    return Promise.resolve(lsGet() || null);
  }

  function loadState() {
    return Promise.all([loadLocalRaw(), fetchRepoManifest()]).then(function (pair) {
      var localRaw = pair[0];
      var repoState = pair[1];
      var localState = localRaw ? normalizeState(localRaw) : null;

      if (localState && localState._isLocalDraft) {
        return localState;
      }

      if (repoState) {
        if (!localState || (repoState.publishedAt && repoState.publishedAt !== localState.publishedAt)) {
          return saveState(repoState, { markDraft: false }).catch(function () { return repoState; });
        }
        return localState;
      }

      if (localState) return localState;

      var initial = createDefaultState();
      return saveState(initial, { markDraft: false }).catch(function () { return initial; });
    });
  }

  function saveState(state, options) {
    options = options || {};
    var clean = normalizeState(state);
    clean._isLocalDraft = options.markDraft !== false;

    if (canUseIndexedDB()) {
      return idbSet(clean)
        .then(function () {
          try { lsSet(clean); } catch (e) { /* large files live safely in IndexedDB */ }
          broadcastUpdate();
          return clean;
        })
        .catch(function () {
          lsSet(clean);
          broadcastUpdate();
          return clean;
        });
    }

    return new Promise(function (resolve, reject) {
      try {
        lsSet(clean);
        broadcastUpdate();
        resolve(clean);
      } catch (err) {
        reject(new Error('Storage limit reached. Try a smaller file or publish to GitHub first.'));
      }
    });
  }

  function syncFromRepo() {
    return fetchRepoManifest().then(function (repoState) {
      if (!repoState) {
        throw new Error('Could not load data/portfolio.json (available when served via HTTP/HTTPS or GitHub Pages).');
      }
      return saveState(repoState, { markDraft: false });
    });
  }

  function buildPublishManifest(state) {
    var clean = normalizeState(state);
    delete clean._isLocalDraft;
    clean.publishedAt = new Date().toISOString();
    return clean;
  }

  /* ---------- File Readers: Images & PDFs ---------- */
  function readAndCompressImage(file, maxDimension, quality) {
    maxDimension = maxDimension || 1400;
    quality = quality || 0.84;

    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        reject(new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Could not read the selected image file.'));
      };
      reader.onload = function (ev) {
        var dataUrl = ev.target.result;
        if (file.type === 'image/svg+xml' || file.size < 140 * 1024) {
          resolve(dataUrl);
          return;
        }

        var img = new Image();
        img.onerror = function () { resolve(dataUrl); };
        img.onload = function () {
          var width = img.naturalWidth || img.width;
          var height = img.naturalHeight || img.height;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          var canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          try {
            var compressed = canvas.toDataURL('image/jpeg', quality);
            resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
          } catch (e) {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function readPdfFile(file) {
    return new Promise(function (resolve, reject) {
      var isPdf = file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || ''));
      if (!isPdf) {
        reject(new Error('Please choose a valid .PDF file.'));
        return;
      }
      if (file.size > 24 * 1024 * 1024) {
        reject(new Error('PDF exceeds 24 MB. Please compress the PDF before uploading.'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Could not read the selected PDF file.'));
      };
      reader.onload = function (ev) {
        resolve({
          dataUrl: ev.target.result,
          fileName: file.name || 'document.pdf'
        });
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- GitHub Pages Direct Publisher (Contents API — Zero Backend) ---------- */
  function loadGitHubConfig() {
    try {
      var raw = window.localStorage.getItem(LS_GH_CFG_KEY);
      if (!raw) return Object.assign({}, DEFAULT_GH_CONFIG);
      var parsed = JSON.parse(raw);
      return {
        owner: (parsed && parsed.owner) ? String(parsed.owner).trim() : DEFAULT_GH_CONFIG.owner,
        repo: (parsed && parsed.repo) ? String(parsed.repo).trim() : DEFAULT_GH_CONFIG.repo,
        branch: (parsed && parsed.branch) ? String(parsed.branch).trim() : DEFAULT_GH_CONFIG.branch,
        token: (parsed && parsed.rememberToken && parsed.token) ? String(parsed.token) : '',
        rememberToken: Boolean(parsed && parsed.rememberToken)
      };
    } catch (e) {
      return Object.assign({}, DEFAULT_GH_CONFIG);
    }
  }

  function saveGitHubConfig(cfg) {
    try {
      var payload = {
        owner: String(cfg.owner || DEFAULT_GH_CONFIG.owner).trim(),
        repo: String(cfg.repo || DEFAULT_GH_CONFIG.repo).trim(),
        branch: String(cfg.branch || DEFAULT_GH_CONFIG.branch).trim(),
        rememberToken: Boolean(cfg.rememberToken),
        token: cfg.rememberToken ? String(cfg.token || '').trim() : ''
      };
      window.localStorage.setItem(LS_GH_CFG_KEY, JSON.stringify(payload));
    } catch (e) { /* ignore */ }
  }

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var binary = '';
    var chunkSize = 0x8000;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return window.btoa(binary);
  }

  function parseDataUrlAsset(dataUrl) {
    var imgMatch = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(String(dataUrl || ''));
    if (imgMatch) {
      var subtype = imgMatch[1].toLowerCase();
      var ext = 'png';
      if (subtype === 'jpeg' || subtype === 'jpg') ext = 'jpg';
      else if (subtype === 'webp') ext = 'webp';
      else if (subtype === 'gif') ext = 'gif';
      else if (subtype.indexOf('svg') !== -1) ext = 'svg';
      return { ext: ext, base64: imgMatch[2] };
    }
    var pdfMatch = /^data:application\/pdf(?:;[^,]*)?;base64,(.+)$/i.exec(String(dataUrl || ''));
    if (pdfMatch) {
      return { ext: 'pdf', base64: pdfMatch[1] };
    }
    return null;
  }

  function sanitizeSlug(value, fallback) {
    var clean = String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    return clean || fallback || 'item';
  }

  function ghPutFile(cfg, repoPath, base64Content, commitMessage) {
    var apiBase = 'https://api.github.com/repos/' +
      encodeURIComponent(cfg.owner) + '/' +
      encodeURIComponent(cfg.repo) + '/contents/' +
      repoPath.split('/').map(encodeURIComponent).join('/');

    var headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + cfg.token,
      'Content-Type': 'application/json'
    };

    return window.fetch(apiBase + '?ref=' + encodeURIComponent(cfg.branch), {
      method: 'GET',
      headers: headers,
      cache: 'no-store'
    })
      .then(function (res) {
        if (res.status === 404) return null;
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (errBody) {
            throw new Error(errBody.message || ('GitHub API error (' + res.status + ') reading ' + repoPath));
          });
        }
        return res.json();
      })
      .then(function (existing) {
        var body = {
          message: commitMessage,
          content: base64Content,
          branch: cfg.branch
        };
        if (existing && existing.sha) {
          body.sha = existing.sha;
        }
        return window.fetch(apiBase, {
          method: 'PUT',
          headers: headers,
          body: JSON.stringify(body)
        });
      })
      .then(function (putRes) {
        if (!putRes.ok) {
          return putRes.json().catch(function () { return {}; }).then(function (errBody) {
            var hint = putRes.status === 401 || putRes.status === 403
              ? 'Check that your GitHub token is valid and has "Contents: Read and write" permission for ' + cfg.owner + '/' + cfg.repo + '.'
              : (errBody.message || ('GitHub API error (' + putRes.status + ')'));
            throw new Error(hint);
          });
        }
        return putRes.json();
      });
  }

  function publishToGitHub(currentState, rawCfg, onProgress) {
    var cfg = {
      owner: String(rawCfg.owner || '').trim(),
      repo: String(rawCfg.repo || '').trim(),
      branch: String(rawCfg.branch || 'main').trim(),
      token: String(rawCfg.token || '').trim(),
      rememberToken: Boolean(rawCfg.rememberToken)
    };

    if (!cfg.owner || !cfg.repo || !cfg.branch) {
      return Promise.reject(new Error('GitHub owner, repository, and branch are required.'));
    }
    if (!cfg.token) {
      return Promise.reject(new Error('Enter your GitHub Personal Access Token to publish directly.'));
    }

    saveGitHubConfig(cfg);

    var manifest = buildPublishManifest(currentState);
    var uploadTasks = [];
    var stamp = Date.now().toString(36);

    function queueAssetIfDataUrl(holder, prop, folder, baseName) {
      var parsed = parseDataUrlAsset(holder[prop]);
      if (!parsed) return;
      var targetPath = folder + sanitizeSlug(baseName, 'upload') + '-' + stamp + '.' + parsed.ext;
      uploadTasks.push({
        path: targetPath,
        base64: parsed.base64,
        applyPath: function () { holder[prop] = targetPath; }
      });
    }

    if (manifest.profile && manifest.profile.photo) {
      queueAssetIfDataUrl(manifest.profile, 'photo', ALLOCATED_UPLOAD_PATHS.profile, 'avatar');
    }

    manifest.quizzes.forEach(function (item) {
      queueAssetIfDataUrl(item, 'image', ALLOCATED_UPLOAD_PATHS.quizzes, item.id || item.title);
    });

    manifest.activities.forEach(function (item) {
      var slug = item.id || item.title;
      queueAssetIfDataUrl(item, 'pdfUrl', ALLOCATED_UPLOAD_PATHS.activities, slug);
      queueAssetIfDataUrl(item, 'coverImage', ALLOCATED_UPLOAD_PATHS.activities, slug + '-cover');
    });

    manifest.projects.forEach(function (project) {
      var pSlug = project.id || project.title;
      (project.screenshots || []).forEach(function (shot, idx) {
        var parsed = parseDataUrlAsset(shot);
        if (!parsed) return;
        var targetPath = ALLOCATED_UPLOAD_PATHS.projects + sanitizeSlug(pSlug + '-shot-' + (idx + 1), 'shot') + '-' + stamp + '.' + parsed.ext;
        uploadTasks.push({
          path: targetPath,
          base64: parsed.base64,
          applyPath: function () { project.screenshots[idx] = targetPath; }
        });
      });
      (project.documents || []).forEach(function (doc, idx) {
        var dSlug = pSlug + '-doc-' + (idx + 1) + '-' + (doc.title || 'file');
        queueAssetIfDataUrl(doc, 'pdfUrl', ALLOCATED_UPLOAD_PATHS.projects, dSlug);
        queueAssetIfDataUrl(doc, 'coverImage', ALLOCATED_UPLOAD_PATHS.projects, dSlug + '-cover');
      });
    });

    if (manifest.exams.midterms && manifest.exams.midterms.image) {
      queueAssetIfDataUrl(manifest.exams.midterms, 'image', ALLOCATED_UPLOAD_PATHS.exams, 'midterms');
    }
    if (manifest.exams.finals && manifest.exams.finals.image) {
      queueAssetIfDataUrl(manifest.exams.finals, 'image', ALLOCATED_UPLOAD_PATHS.exams, 'finals');
    }

    var chain = Promise.resolve();
    uploadTasks.forEach(function (task, index) {
      chain = chain.then(function () {
        if (onProgress) {
          onProgress('Uploading file ' + (index + 1) + '/' + uploadTasks.length + ': ' + task.path);
        }
        return ghPutFile(cfg, task.path, task.base64, 'upload: ' + task.path).then(function () {
          task.applyPath();
        });
      });
    });

    return chain
      .then(function () {
        if (onProgress) onProgress('Committing data/portfolio.json to ' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + ')...');
        var jsonText = JSON.stringify(manifest, null, 2) + '\n';
        return ghPutFile(cfg, MANIFEST_URL, utf8ToBase64(jsonText), 'publish: update portfolio content');
      })
      .then(function () {
        return saveState(manifest, { markDraft: false });
      })
      .then(function (savedState) {
        if (onProgress) onProgress('Published! GitHub Pages will reflect changes in ~30–60 seconds.');
        return {
          state: savedState,
          uploadedFiles: uploadTasks.map(function (t) { return t.path; })
        };
      });
  }

  function subscribeUpdates(callback) {
    window.addEventListener('storage', function (event) {
      if (event.key === LS_SYNC_KEY || event.key === LS_DATA_KEY) {
        callback();
      }
    });
    if (channel) {
      channel.addEventListener('message', function (event) {
        if (event.data && event.data.type === 'state-updated') {
          callback();
        }
      });
    }
  }

  /* ---------- Auth Helpers ---------- */
  function verifyPassword(state, candidate) {
    return sha256(candidate) === state.passwordHash;
  }

  function isAuthenticated() {
    try {
      return window.sessionStorage.getItem(SESSION_AUTH_KEY) === 'authenticated';
    } catch (e) {
      return false;
    }
  }

  function setAuthenticated(flag) {
    try {
      if (flag) {
        window.sessionStorage.setItem(SESSION_AUTH_KEY, 'authenticated');
      } else {
        window.sessionStorage.removeItem(SESSION_AUTH_KEY);
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- High-Level Mutations ---------- */
  function generateId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function updateProfile(profileData) {
    return loadState().then(function (state) {
      state.profile = {
        name: String(profileData.name || '').trim() || 'Student',
        description: String(profileData.description || '').trim(),
        photo: String(profileData.photo || '').trim()
      };
      return saveState(state);
    });
  }

  function changePassword(currentPassword, newPassword) {
    return loadState().then(function (state) {
      if (!verifyPassword(state, currentPassword)) {
        throw new Error('Current password does not match.');
      }
      if (!newPassword || newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long.');
      }
      state.passwordHash = sha256(newPassword);
      return saveState(state);
    });
  }

  function upsertQuiz(item) {
    return loadState().then(function (state) {
      var list = state.quizzes;
      var payload = {
        id: item.id || generateId('quizzes'),
        title: String(item.title || '').trim(),
        date: String(item.date || '').trim(),
        image: String(item.image || '').trim()
      };
      var existingIdx = list.findIndex(function (entry) { return entry.id === payload.id; });
      if (existingIdx >= 0) list[existingIdx] = payload;
      else list.unshift(payload);
      return saveState(state);
    });
  }

  function upsertActivity(item) {
    return loadState().then(function (state) {
      var list = state.activities;
      var payload = {
        id: item.id || generateId('activities'),
        title: String(item.title || '').trim(),
        date: String(item.date || '').trim(),
        pdfUrl: String(item.pdfUrl || '').trim(),
        coverImage: String(item.coverImage || '').trim()
      };
      var existingIdx = list.findIndex(function (entry) { return entry.id === payload.id; });
      if (existingIdx >= 0) list[existingIdx] = payload;
      else list.unshift(payload);
      return saveState(state);
    });
  }

  function upsertProject(item) {
    return loadState().then(function (state) {
      var list = state.projects;
      var screenshots = Array.isArray(item.screenshots)
        ? item.screenshots.filter(function (s) { return typeof s === 'string' && s.trim(); }).map(function (s) { return s.trim(); })
        : [];
      var documents = Array.isArray(item.documents)
        ? item.documents.map(function (doc) {
            return {
              id: doc.id || generateId('doc'),
              title: String(doc.title || '').trim() || 'Supporting Document',
              pdfUrl: String(doc.pdfUrl || '').trim(),
              coverImage: String(doc.coverImage || '').trim()
            };
          }).filter(function (d) { return Boolean(d.pdfUrl || d.title); })
        : [];

      var payload = {
        id: item.id || generateId('projects'),
        title: String(item.title || '').trim(),
        screenshots: screenshots,
        description: String(item.description || '').trim(),
        repoUrl: String(item.repoUrl || '').trim(),
        documents: documents
      };
      var existingIdx = list.findIndex(function (entry) { return entry.id === payload.id; });
      if (existingIdx >= 0) list[existingIdx] = payload;
      else list.unshift(payload);
      return saveState(state);
    });
  }

  function deleteCollectionItem(collectionKey, id) {
    return loadState().then(function (state) {
      state[collectionKey] = state[collectionKey].filter(function (entry) {
        return entry.id !== id;
      });
      return saveState(state);
    });
  }

  function reorderCollection(collectionKey, fromIndex, toIndex) {
    if (['quizzes', 'activities', 'projects'].indexOf(collectionKey) === -1) {
      return Promise.reject(new Error('Unsupported collection for sorting.'));
    }
    return loadState().then(function (state) {
      var list = state[collectionKey];
      if (!Array.isArray(list)) return state;
      if (
        fromIndex < 0 || fromIndex >= list.length ||
        toIndex < 0 || toIndex >= list.length ||
        fromIndex === toIndex
      ) {
        return state;
      }
      var moved = list.splice(fromIndex, 1)[0];
      list.splice(toIndex, 0, moved);
      return saveState(state);
    });
  }

  function updateExam(slot, examData) {
    if (slot !== 'midterms' && slot !== 'finals') {
      return Promise.reject(new Error('Only Midterms and Finals are supported.'));
    }
    return loadState().then(function (state) {
      state.exams[slot] = {
        date: String(examData.date || '').trim(),
        image: String(examData.image || '').trim()
      };
      return saveState(state);
    });
  }

  function removeExam(slot) {
    if (slot !== 'midterms' && slot !== 'finals') {
      return Promise.reject(new Error('Only Midterms and Finals are supported.'));
    }
    return loadState().then(function (state) {
      state.exams[slot] = null;
      return saveState(state);
    });
  }

  function resetToDefaults() {
    var fresh = createDefaultState();
    return saveState(fresh, { markDraft: false });
  }

  function importBackupJson(jsonText) {
    return new Promise(function (resolve, reject) {
      try {
        var parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
          throw new Error('Selected file is not a valid portfolio backup.');
        }
        resolve(saveState(parsed));
      } catch (err) {
        reject(new Error(err.message || 'Could not parse backup file.'));
      }
    });
  }

  window.PortfolioStore = {
    DEFAULT_PASSWORD: DEFAULT_PASSWORD,
    ALLOCATED_UPLOAD_PATHS: ALLOCATED_UPLOAD_PATHS,
    loadState: loadState,
    saveState: saveState,
    subscribeUpdates: subscribeUpdates,
    readAndCompressImage: readAndCompressImage,
    readPdfFile: readPdfFile,
    verifyPassword: verifyPassword,
    isAuthenticated: isAuthenticated,
    setAuthenticated: setAuthenticated,
    updateProfile: updateProfile,
    changePassword: changePassword,
    upsertQuiz: upsertQuiz,
    deleteQuiz: function (id) { return deleteCollectionItem('quizzes', id); },
    upsertActivity: upsertActivity,
    deleteActivity: function (id) { return deleteCollectionItem('activities', id); },
    upsertProject: upsertProject,
    deleteProject: function (id) { return deleteCollectionItem('projects', id); },
    reorderCollection: reorderCollection,
    updateExam: updateExam,
    removeExam: removeExam,
    resetToDefaults: resetToDefaults,
    syncFromRepo: syncFromRepo,
    buildPublishManifest: buildPublishManifest,
    loadGitHubConfig: loadGitHubConfig,
    saveGitHubConfig: saveGitHubConfig,
    publishToGitHub: publishToGitHub,
    importBackupJson: importBackupJson
  };
})();
