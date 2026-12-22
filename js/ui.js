/* ==========================================================================
   Shared UI Utilities: Vector Icons, Lightbox Zoom, Collapsible Sidebar,
   Confirm Dialog, Toast Notifications, and Safe Formatting
   ========================================================================== */

(function () {
  'use strict';

  var ICONS = {
    zoomIn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    zoomOut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="4"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    document: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.87 10.87 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    externalLink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><line x1="5" y1="8" x2="19" y2="8"/><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="16" x2="19" y2="16"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    arrowRightSmall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M14 2H6v20h12V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="14" x2="15" y2="14"/><line x1="9" y1="18" x2="13" y2="18"/></svg>'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Date not specified';
    var parts = String(dateStr).split('-');
    if (parts.length === 3) {
      var year = Number(parts[0]);
      var month = Number(parts[1]) - 1;
      var day = Number(parts[2]);
      var dt = new Date(year, month, day);
      if (!isNaN(dt.getTime())) {
        return dt.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
    }
    return dateStr;
  }

  function getInitials(name) {
    var clean = String(name || '').trim();
    if (!clean) return 'ST';
    var words = clean.split(/\s+/).slice(0, 2);
    return words.map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  }

  /* ---------- Collapsible Sidebar Drawer (Mobile & Tablet) ---------- */
  function initSidebarDrawer(options) {
    var toggleBtn = document.getElementById(options.toggleId);
    var closeBtn = document.getElementById(options.closeId);
    var sidebar = document.getElementById(options.sidebarId);
    var backdrop = document.getElementById(options.backdropId);

    if (!toggleBtn || !sidebar || !backdrop) {
      return { open: function () {}, close: function () {} };
    }

    var isOpen = false;

    function open() {
      if (isOpen) return;
      isOpen = true;
      sidebar.classList.add('is-open');
      backdrop.classList.add('is-open');
      sidebar.setAttribute('aria-hidden', 'false');
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function close(restoreFocus) {
      if (!isOpen) return;
      isOpen = false;
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      sidebar.setAttribute('aria-hidden', 'true');
      toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (restoreFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', function () {
      if (isOpen) close(true); else open();
    });
    if (closeBtn) {
      closeBtn.addEventListener('click', function () { close(true); });
    }
    backdrop.addEventListener('click', function () { close(true); });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen) {
        close(true);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024 && isOpen) {
        close(false);
      }
    });

    return { open: open, close: close };
  }

  /* ---------- Lightbox Image Zoom Modal ---------- */
  function initLightbox() {
    var backdrop = document.getElementById('lightbox-backdrop');
    var titleEl = document.getElementById('lightbox-title');
    var dateEl = document.getElementById('lightbox-date');
    var stageEl = document.getElementById('lightbox-stage');
    var zoomBtn = document.getElementById('lightbox-zoom-btn');
    var pdfBtn = document.getElementById('lightbox-pdf-btn');
    var closeBtn = document.getElementById('lightbox-close-btn');

    if (!backdrop || !stageEl) {
      return { open: function () {}, close: function () {} };
    }

    var lastFocused = null;
    var isZoomed = false;
    var activePdfUrl = '';
    var imgEl = null;

    function setZoom(nextZoom) {
      isZoomed = Boolean(nextZoom);
      stageEl.classList.toggle('is-zoomed', isZoomed);
      if (zoomBtn) {
        zoomBtn.innerHTML = (isZoomed ? ICONS.zoomOut : ICONS.zoomIn) +
          '<span>' + (isZoomed ? 'Fit' : 'Zoom') + '</span>';
        zoomBtn.setAttribute('aria-pressed', String(isZoomed));
      }
      if (isZoomed) {
        window.requestAnimationFrame(function () {
          stageEl.scrollLeft = Math.max(0, Math.round((stageEl.scrollWidth - stageEl.clientWidth) / 2));
          stageEl.scrollTop = 0;
        });
      } else {
        stageEl.scrollLeft = 0;
        stageEl.scrollTop = 0;
      }
    }

    function open(payload) {
      if (!payload || !payload.src) return;
      lastFocused = document.activeElement;
      if (!imgEl) {
        imgEl = document.createElement('img');
        imgEl.className = 'lightbox-img';
        imgEl.id = 'lightbox-img';
        imgEl.addEventListener('click', function () {
          setZoom(!isZoomed);
        });
        stageEl.innerHTML = '';
        stageEl.appendChild(imgEl);
      }
      imgEl.src = payload.src;
      imgEl.alt = payload.title || 'Zoomed image preview';
      if (titleEl) titleEl.textContent = payload.title || 'Preview';
      if (dateEl) dateEl.textContent = payload.subtitle || '';
      activePdfUrl = payload.pdfUrl || '';
      if (pdfBtn) {
        pdfBtn.hidden = !activePdfUrl;
      }
      setZoom(false);
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      if (!backdrop.classList.contains('is-open')) return;
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      activePdfUrl = '';
      setZoom(false);
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (pdfBtn) {
      pdfBtn.addEventListener('click', function () {
        if (activePdfUrl) openPdfInNewTab(activePdfUrl);
      });
    }
    if (zoomBtn) {
      zoomBtn.addEventListener('click', function () {
        setZoom(!isZoomed);
      });
    }
    backdrop.addEventListener('click', function (event) {
      if (event.target === backdrop) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && backdrop.classList.contains('is-open')) {
        close();
      }
    });

    return { open: open, close: close };
  }

  /* ---------- Confirm Dialog ---------- */
  function confirmAction(opts) {
    var backdrop = document.getElementById('confirm-backdrop');
    var titleEl = document.getElementById('confirm-title');
    var msgEl = document.getElementById('confirm-message');
    var cancelBtn = document.getElementById('confirm-cancel-btn');
    var okBtn = document.getElementById('confirm-ok-btn');

    if (!backdrop || !cancelBtn || !okBtn) {
      return Promise.resolve(window.confirm(opts.message || 'Confirm this action?'));
    }

    return new Promise(function (resolve) {
      var prevFocus = document.activeElement;
      titleEl.textContent = opts.title || 'Confirm action';
      msgEl.textContent = opts.message || 'Are you sure you want to continue?';
      okBtn.textContent = opts.confirmLabel || 'Confirm';

      function cleanup(result) {
        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
        cancelBtn.removeEventListener('click', onCancel);
        okBtn.removeEventListener('click', onOk);
        backdrop.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
        resolve(result);
      }

      function onCancel() { cleanup(false); }
      function onOk() { cleanup(true); }
      function onBackdrop(ev) { if (ev.target === backdrop) cleanup(false); }
      function onKey(ev) { if (ev.key === 'Escape') cleanup(false); }

      cancelBtn.addEventListener('click', onCancel);
      okBtn.addEventListener('click', onOk);
      backdrop.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);

      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
      cancelBtn.focus();
    });
  }

  /* ---------- Toast Notifications ---------- */
  function showToast(message, type) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type === 'error' ? 'is-error' : 'is-success');
    toast.setAttribute('role', 'status');
    toast.innerHTML =
      '<span style="color:' + (type === 'error' ? 'var(--accent-crimson-text)' : 'var(--status-success)') + ';display:grid;place-items:center;width:18px;height:18px;">' +
      (type === 'error' ? ICONS.alert : ICONS.check) +
      '</span><span>' + escapeHtml(message) + '</span>';

    region.appendChild(toast);
    window.setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 200ms ease, transform 200ms ease';
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3200);
  }

  /* ---------- PDF.js Page-1 Cover Renderer & Safe PDF Opener ---------- */
  var PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  function base64ToUint8Array(base64) {
    var binary = window.atob(base64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function renderPdfFirstPage(pdfSource, targetWidth) {
    targetWidth = targetWidth || 960;
    return new Promise(function (resolve, reject) {
      if (!window.pdfjsLib) {
        reject(new Error('PDF renderer is unavailable offline.'));
        return;
      }
      try {
        if (window.pdfjsLib.GlobalWorkerOptions) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
        }
      } catch (e) { /* ignore */ }

      var docInput;
      var match = /^data:application\/pdf(?:;[^,]*)?;base64,(.+)$/i.exec(String(pdfSource || ''));
      if (match) {
        docInput = { data: base64ToUint8Array(match[1]) };
      } else {
        docInput = { url: pdfSource };
      }

      window.pdfjsLib.getDocument(docInput).promise
        .then(function (pdfDoc) {
          return pdfDoc.getPage(1).then(function (page) {
            var baseViewport = page.getViewport({ scale: 1 });
            var scale = Math.min(2.2, Math.max(0.6, targetWidth / (baseViewport.width || 600)));
            var viewport = page.getViewport({ scale: scale });
            var canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
              var dataUrl = canvas.toDataURL('image/jpeg', 0.86);
              if (pdfDoc.destroy) pdfDoc.destroy();
              resolve(dataUrl);
            });
          });
        })
        .catch(function (err) {
          reject(err || new Error('Could not render PDF page 1.'));
        });
    });
  }

  function openPdfInNewTab(pdfUrl) {
    if (!pdfUrl) return;
    var match = /^data:application\/pdf(?:;[^,]*)?;base64,(.+)$/i.exec(String(pdfUrl));
    if (match) {
      try {
        var bytes = base64ToUint8Array(match[1]);
        var blob = new Blob([bytes], { type: 'application/pdf' });
        var blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener');
        return;
      } catch (e) { /* fallback */ }
    }
    window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  }

  window.PortfolioUI = {
    ICONS: ICONS,
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    getInitials: getInitials,
    initSidebarDrawer: initSidebarDrawer,
    initLightbox: initLightbox,
    confirmAction: confirmAction,
    showToast: showToast,
    renderPdfFirstPage: renderPdfFirstPage,
    openPdfInNewTab: openPdfInNewTab
  };
})();
