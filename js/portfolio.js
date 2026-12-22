/* ==========================================================================
   Public Portfolio Controller (index.html)
   Views: Dashboard, Quizzes, Activities (PDF Page-1 Cover), Projects
   (Title -> Screenshots -> Description & Repo -> Supporting PDF Docs),
   and Major Examinations (Fixed Midterms & Finals).
   ========================================================================== */

(function () {
  'use strict';

  var Store = window.PortfolioStore;
  var UI = window.PortfolioUI;

  var VALID_VIEWS = ['dashboard', 'quizzes', 'activities', 'projects', 'exams'];
  var currentState = null;
  var sidebar = null;
  var lightbox = null;
  var pdfCoverCache = {};

  /* ---------- View Navigation ---------- */
  function resolveViewFromHash() {
    var hash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    return VALID_VIEWS.indexOf(hash) !== -1 ? hash : 'dashboard';
  }

  function switchView(viewName, updateHash) {
    if (VALID_VIEWS.indexOf(viewName) === -1) {
      viewName = 'dashboard';
    }

    VALID_VIEWS.forEach(function (name) {
      var section = document.getElementById('view-' + name);
      if (section) {
        section.classList.toggle('is-visible', name === viewName);
      }
    });

    document.querySelectorAll('[data-nav-target]').forEach(function (btn) {
      if (!btn.classList.contains('nav-tab')) return;
      var isTarget = btn.getAttribute('data-nav-target') === viewName;
      btn.classList.toggle('is-active', isTarget);
      if (isTarget) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    if (updateHash) {
      var nextHash = '#' + viewName;
      if (window.location.hash !== nextHash) {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', nextHash);
        } else {
          window.location.hash = nextHash;
        }
      }
    }

    if (sidebar) sidebar.close(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Dynamic PDF Page-1 Hydration (Fallback for Path-Only PDFs) ---------- */
  function hydrateDynamicPdfCovers(rootEl) {
    if (!rootEl) return;
    var placeholders = rootEl.querySelectorAll('[data-pdf-render-src]');
    placeholders.forEach(function (slot) {
      var pdfUrl = slot.getAttribute('data-pdf-render-src');
      if (!pdfUrl) return;
      if (pdfCoverCache[pdfUrl]) {
        applyRenderedCover(slot, pdfCoverCache[pdfUrl]);
        return;
      }
      UI.renderPdfFirstPage(pdfUrl, 860)
        .then(function (thumbUrl) {
          pdfCoverCache[pdfUrl] = thumbUrl;
          applyRenderedCover(slot, thumbUrl);
        })
        .catch(function () {
          slot.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:var(--text-muted);font-size:var(--text-xs);padding:12px;">PDF Document</div>';
        });
    });
  }

  function applyRenderedCover(slot, thumbUrl) {
    var title = slot.getAttribute('data-zoom-title') || 'PDF Page 1';
    slot.setAttribute('data-zoom-src', thumbUrl);
    var existingImg = slot.querySelector('img');
    if (existingImg) {
      existingImg.src = thumbUrl;
    } else {
      var img = document.createElement('img');
      img.className = slot.classList.contains('project-doc-thumb') ? '' : 'work-media-img';
      img.src = thumbUrl;
      img.alt = title + ' page 1 cover';
      slot.innerHTML = '';
      slot.appendChild(img);
      if (!slot.classList.contains('project-doc-thumb')) {
        slot.insertAdjacentHTML('beforeend',
          '<span class="pdf-page-badge" aria-hidden="true">PDF // P.1</span>' +
          '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Click to zoom</span></span>'
        );
      }
    }
  }

  /* ---------- 1. Dashboard ---------- */
  function renderDashboard(state) {
    var profile = state.profile;
    var name = profile.name || 'Student';
    var description = profile.description || 'No biography added yet.';

    document.title = name + ' — Student Portfolio';
    document.getElementById('brand-student-name').textContent = name;
    document.getElementById('sidebar-student-name').textContent = name;
    document.getElementById('dashboard-student-name').textContent = name;
    document.getElementById('dashboard-student-description').textContent = description;
    document.getElementById('footer-student-credit').textContent = name + ' • Online Portfolio';

    var photoContainer = document.getElementById('dashboard-photo-container');
    if (profile.photo) {
      photoContainer.innerHTML =
        '<button type="button" class="profile-photo-btn" data-zoom-src="' + UI.escapeHtml(profile.photo) + '" ' +
        'data-zoom-title="' + UI.escapeHtml(name) + '" data-zoom-sub="Student Profile Photo" ' +
        'aria-label="Zoom profile photo of ' + UI.escapeHtml(name) + '">' +
          '<img class="profile-photo-img" src="' + UI.escapeHtml(profile.photo) + '" alt="Profile portrait of ' + UI.escapeHtml(name) + '">' +
          '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Zoom</span></span>' +
        '</button>';
    } else {
      photoContainer.innerHTML =
        '<div class="profile-photo-btn" aria-label="Student initials avatar">' +
          '<div class="profile-photo-fallback">' + UI.escapeHtml(UI.getInitials(name)) + '</div>' +
        '</div>';
    }

    var quizCount = state.quizzes.length;
    var activityCount = (state.activities || []).length;
    var projectCount = (state.projects || []).length;
    var examCount = (state.exams.midterms ? 1 : 0) + (state.exams.finals ? 1 : 0);

    document.getElementById('dir-quizzes-count').textContent =
      quizCount + (quizCount === 1 ? ' quiz recorded' : ' quizzes recorded');
    document.getElementById('dir-activities-count').textContent =
      activityCount + (activityCount === 1 ? ' activity logged' : ' activities logged');
    document.getElementById('dir-projects-count').textContent =
      projectCount + (projectCount === 1 ? ' project built' : ' projects built');
    document.getElementById('dir-exams-count').textContent =
      examCount + ' of 2 uploaded';
  }

  /* ---------- 2. Quizzes ---------- */
  function renderQuizzes(state) {
    var grid = document.getElementById('quizzes-grid');
    var count = state.quizzes.length;
    document.getElementById('quizzes-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      count + (count === 1 ? ' quiz' : ' quizzes') + '</span>';

    if (!count) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;">' +
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<h3>No quizzes recorded yet</h3>' +
          '<p>Quizzes uploaded to this portfolio will appear here in grid view with click-to-zoom cover sheets.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = state.quizzes.map(function (quiz) {
      var titleSafe = UI.escapeHtml(quiz.title || 'Untitled');
      var dateLabel = 'Date taken: ' + UI.formatDate(quiz.date);
      var imgSafe = UI.escapeHtml(quiz.image || '');

      var mediaHtml = imgSafe
        ? '<button type="button" class="work-media-trigger" ' +
            'data-zoom-src="' + imgSafe + '" ' +
            'data-zoom-title="' + titleSafe + '" ' +
            'data-zoom-sub="' + UI.escapeHtml(dateLabel) + '" ' +
            'aria-label="Zoom cover image for ' + titleSafe + '">' +
            '<img class="work-media-img" src="' + imgSafe + '" alt="' + titleSafe + ' cover image" loading="lazy">' +
            '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Click to zoom</span></span>' +
          '</button>'
        : '<div class="work-media-trigger" style="display:grid;place-items:center;color:var(--text-muted);font-size:var(--text-sm);">No cover image</div>';

      return (
        '<article class="work-card">' +
          mediaHtml +
          '<div class="work-body">' +
            '<h2 class="work-title">' + titleSafe + '</h2>' +
            '<p class="work-date-row tabular-nums">' +
              UI.ICONS.calendar +
              '<span>' + UI.escapeHtml(dateLabel) + '</span>' +
            '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ---------- 3. Activities (PDF Page-1 Cover + Full PDF Open) ---------- */
  function renderActivities(state) {
    var grid = document.getElementById('activities-grid');
    var list = state.activities || [];
    var count = list.length;
    document.getElementById('activities-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      count + (count === 1 ? ' activity' : ' activities') + '</span>';

    if (!count) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;">' +
          '<span class="placeholder-emblem">' + UI.ICONS.pdf + '</span>' +
          '<h3>No activities recorded yet</h3>' +
          '<p>PDF activities uploaded to this portfolio will display their first page here as a cover preview.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (activity) {
      var titleSafe = UI.escapeHtml(activity.title || 'Untitled Activity');
      var dateLabel = 'Submitted: ' + UI.formatDate(activity.date);
      var coverSafe = UI.escapeHtml(activity.coverImage || '');
      var pdfSafe = UI.escapeHtml(activity.pdfUrl || '');

      var mediaHtml;
      if (coverSafe) {
        mediaHtml =
          '<button type="button" class="work-media-trigger" ' +
            'data-zoom-src="' + coverSafe + '" ' +
            'data-zoom-title="' + titleSafe + '" ' +
            'data-zoom-sub="' + UI.escapeHtml(dateLabel) + '" ' +
            (pdfSafe ? 'data-zoom-pdf="' + pdfSafe + '" ' : '') +
            'aria-label="Preview page 1 of ' + titleSafe + '">' +
            '<img class="work-media-img" src="' + coverSafe + '" alt="' + titleSafe + ' PDF page 1 cover" loading="lazy">' +
            (pdfSafe ? '<span class="pdf-page-badge" aria-hidden="true">PDF // P.1</span>' : '') +
            '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Click to zoom</span></span>' +
          '</button>';
      } else if (pdfSafe) {
        mediaHtml =
          '<button type="button" class="work-media-trigger" ' +
            'data-pdf-render-src="' + pdfSafe + '" ' +
            'data-zoom-title="' + titleSafe + '" ' +
            'data-zoom-sub="' + UI.escapeHtml(dateLabel) + '" ' +
            'data-zoom-pdf="' + pdfSafe + '" ' +
            'aria-label="Preview page 1 of ' + titleSafe + '">' +
            '<div style="display:grid;place-items:center;height:100%;color:var(--text-muted);font-size:var(--text-xs);">Rendering PDF Page 1...</div>' +
          '</button>';
      } else {
        mediaHtml =
          '<div class="work-media-trigger" style="display:grid;place-items:center;color:var(--text-muted);font-size:var(--text-sm);">No PDF uploaded</div>';
      }

      var openPdfBtn = pdfSafe
        ? '<button type="button" class="work-file-link" data-open-pdf="' + pdfSafe + '">' +
            UI.ICONS.pdf + '<span>Open PDF</span>' +
          '</button>'
        : '';

      return (
        '<article class="work-card">' +
          mediaHtml +
          '<div class="work-body">' +
            '<h2 class="work-title">' + titleSafe + '</h2>' +
            '<div class="work-meta-footer">' +
              '<p class="work-date-row tabular-nums">' +
                UI.ICONS.calendar +
                '<span>' + UI.escapeHtml(dateLabel) + '</span>' +
              '</p>' +
              openPdfBtn +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    hydrateDynamicPdfCovers(grid);
  }

  /* ---------- 4. Projects (Title -> Screenshots -> Description & GitHub Repo -> Supporting Docs) ---------- */
  function renderProjects(state) {
    var stack = document.getElementById('projects-grid');
    var list = state.projects || [];
    var count = list.length;
    document.getElementById('projects-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      count + (count === 1 ? ' project' : ' projects') + '</span>';

    if (!count) {
      stack.innerHTML =
        '<div class="empty-state">' +
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<h3>No projects published yet</h3>' +
          '<p>Projects added in the Student Panel will appear here with screenshots, GitHub repository links, and supporting PDF documents.</p>' +
        '</div>';
      return;
    }

    stack.innerHTML = list.map(function (project) {
      var projId = UI.escapeHtml(project.id);
      var titleSafe = UI.escapeHtml(project.title || 'Untitled Project');
      var descSafe = UI.escapeHtml(project.description || '');
      var repoSafe = project.repoUrl ? UI.escapeHtml(project.repoUrl) : '';
      var shots = Array.isArray(project.screenshots) ? project.screenshots : [];
      var docs = Array.isArray(project.documents) ? project.documents : [];

      /* 2. Screenshots Preview */
      var galleryHtml;
      if (shots.length) {
        var firstShot = UI.escapeHtml(shots[0]);
        var thumbsHtml = shots.length > 1
          ? '<div class="project-thumbs-strip">' +
              shots.map(function (shot, idx) {
                var sSafe = UI.escapeHtml(shot);
                return (
                  '<button type="button" class="project-thumb-btn' + (idx === 0 ? ' is-active' : '') + '" ' +
                    'data-select-shot="' + projId + '" data-shot-src="' + sSafe + '" data-shot-index="' + (idx + 1) + '" ' +
                    'aria-label="View screenshot ' + (idx + 1) + ' of ' + titleSafe + '">' +
                    '<img src="' + sSafe + '" alt="' + titleSafe + ' screenshot ' + (idx + 1) + '" loading="lazy">' +
                  '</button>'
                );
              }).join('') +
            '</div>'
          : '';

        galleryHtml =
          '<div class="project-gallery-block">' +
            '<button type="button" class="project-main-shot" id="main-shot-' + projId + '" ' +
              'data-zoom-src="' + firstShot + '" ' +
              'data-zoom-title="' + titleSafe + '" ' +
              'data-zoom-sub="Screenshot 1 of ' + shots.length + '" ' +
              'aria-label="Zoom screenshot preview of ' + titleSafe + '">' +
              '<img src="' + firstShot + '" alt="' + titleSafe + ' preview screenshot" loading="lazy">' +
              '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Click to zoom</span></span>' +
            '</button>' +
            thumbsHtml +
          '</div>';
      } else {
        galleryHtml =
          '<div class="project-gallery-block">' +
            '<div class="project-main-shot" style="display:grid;place-items:center;color:var(--text-muted);font-size:var(--text-sm);">No screenshots uploaded</div>' +
          '</div>';
      }

      /* 3. Description & GitHub Repository Link */
      var repoLinkHtml = repoSafe
        ? '<div class="project-repo-row">' +
            '<a class="btn btn-primary" href="' + repoSafe + '" target="_blank" rel="noopener noreferrer">' +
              UI.ICONS.github + '<span>GitHub Repository</span>' + UI.ICONS.externalLink +
            '</a>' +
          '</div>'
        : '';

      var infoHtml =
        '<div class="project-info-block">' +
          '<p class="project-description-copy">' + (descSafe || 'No project description provided yet.') + '</p>' +
          repoLinkHtml +
        '</div>';

      /* 4. Supporting Documents (Title + PDF File) */
      var docsHtml = '';
      if (docs.length) {
        docsHtml =
          '<div class="project-docs-block">' +
            '<h3 class="project-docs-heading">Supporting Documents (' + docs.length + ')</h3>' +
            '<div class="project-docs-grid">' +
              docs.map(function (doc) {
                var dTitle = UI.escapeHtml(doc.title || 'Supporting Document');
                var dPdf = UI.escapeHtml(doc.pdfUrl || '');
                var dCover = UI.escapeHtml(doc.coverImage || '');
                var thumbMarkup;
                if (dCover) {
                  thumbMarkup =
                    '<button type="button" class="project-doc-thumb" data-zoom-src="' + dCover + '" data-zoom-title="' + dTitle + '" data-zoom-sub="Supporting PDF (Page 1)" ' +
                      (dPdf ? 'data-zoom-pdf="' + dPdf + '" ' : '') + 'aria-label="Preview ' + dTitle + '">' +
                      '<img src="' + dCover + '" alt="' + dTitle + ' PDF preview">' +
                    '</button>';
                } else if (dPdf) {
                  thumbMarkup =
                    '<button type="button" class="project-doc-thumb" data-pdf-render-src="' + dPdf + '" data-zoom-title="' + dTitle + '" data-zoom-sub="Supporting PDF (Page 1)" data-zoom-pdf="' + dPdf + '" aria-label="Preview ' + dTitle + '">' +
                      UI.ICONS.pdf +
                    '</button>';
                } else {
                  thumbMarkup = '<span class="project-doc-thumb" aria-hidden="true">' + UI.ICONS.pdf + '</span>';
                }

                return (
                  '<div class="project-doc-card">' +
                    '<div class="project-doc-meta">' +
                      thumbMarkup +
                      '<span class="project-doc-title">' + dTitle + '</span>' +
                    '</div>' +
                    (dPdf
                      ? '<button type="button" class="work-file-link" data-open-pdf="' + dPdf + '">' + UI.ICONS.pdf + '<span>PDF</span></button>'
                      : '') +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>';
      }

      return (
        '<article class="project-showcase">' +
          '<div class="project-showcase-head">' +
            '<h2 class="project-showcase-title">' + titleSafe + '</h2>' +
            '<span class="section-count-pill tabular-nums">' +
              shots.length + (shots.length === 1 ? ' screenshot' : ' screenshots') +
            '</span>' +
          '</div>' +
          galleryHtml +
          infoHtml +
          docsHtml +
        '</article>'
      );
    }).join('');

    hydrateDynamicPdfCovers(stack);
  }

  /* ---------- 5. Major Examinations (Fixed Midterms & Finals) ---------- */
  function renderExamFrame(label, entry) {
    var isUploaded = Boolean(entry && entry.image);
    var statusPill = isUploaded
      ? '<span class="exam-status-pill is-uploaded">Uploaded</span>'
      : '<span class="exam-status-pill is-placeholder">Pending Upload</span>';

    var bodyHtml;
    var footDateHtml;

    if (isUploaded) {
      var dateFormatted = UI.formatDate(entry.date);
      var sub = 'Date taken: ' + dateFormatted;
      bodyHtml =
        '<button type="button" class="exam-media-trigger" ' +
          'data-zoom-src="' + UI.escapeHtml(entry.image) + '" ' +
          'data-zoom-title="' + UI.escapeHtml(label) + ' Examination" ' +
          'data-zoom-sub="' + UI.escapeHtml(sub) + '" ' +
          'aria-label="Zoom ' + UI.escapeHtml(label) + ' cover image">' +
          '<img class="exam-media-img" src="' + UI.escapeHtml(entry.image) + '" alt="' + UI.escapeHtml(label) + ' major examination cover" loading="lazy">' +
          '<span class="zoom-hint-pill" aria-hidden="true">' + UI.ICONS.zoomIn + '<span>Click to zoom</span></span>' +
        '</button>';

      footDateHtml =
        '<span class="work-date-row tabular-nums">' +
          UI.ICONS.calendar +
          '<span>Date taken: ' + UI.escapeHtml(dateFormatted) + '</span>' +
        '</span>';
    } else {
      bodyHtml =
        '<div class="exam-placeholder-box" aria-label="' + UI.escapeHtml(label) + ' placeholder">' +
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<p class="placeholder-title">No ' + UI.escapeHtml(label) + ' uploaded yet</p>' +
          '<p class="placeholder-copy">This fixed examination frame is reserved for the ' + UI.escapeHtml(label.toLowerCase()) + ' cover image and completion date.</p>' +
        '</div>';

      footDateHtml =
        '<span class="work-date-row" style="color:var(--text-muted);">' +
          UI.ICONS.calendar +
          '<span>Date taken: Not yet scheduled</span>' +
        '</span>';
    }

    return (
      '<article class="exam-frame">' +
        '<div class="exam-frame-top">' +
          '<h2 class="exam-frame-title">' + UI.escapeHtml(label) + '</h2>' +
          statusPill +
        '</div>' +
        bodyHtml +
        '<div class="exam-frame-foot">' +
          footDateHtml +
        '</div>' +
      '</article>'
    );
  }

  function renderExams(state) {
    var grid = document.getElementById('exams-grid');
    var uploadedCount = (state.exams.midterms && state.exams.midterms.image ? 1 : 0) +
      (state.exams.finals && state.exams.finals.image ? 1 : 0);

    document.getElementById('exams-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      uploadedCount + ' of 2 uploaded</span>';

    grid.innerHTML =
      renderExamFrame('Midterms', state.exams.midterms) +
      renderExamFrame('Finals', state.exams.finals);
  }

  function renderAll(state) {
    currentState = state;
    renderDashboard(state);
    renderQuizzes(state);
    renderActivities(state);
    renderProjects(state);
    renderExams(state);
  }

  function refreshFromStore() {
    Store.loadState().then(renderAll);
  }

  /* ---------- Event Wiring ---------- */
  function init() {
    sidebar = UI.initSidebarDrawer({
      toggleId: 'sidebar-toggle',
      closeId: 'sidebar-close',
      sidebarId: 'mobile-sidebar',
      backdropId: 'sidebar-backdrop'
    });

    lightbox = UI.initLightbox();

    document.addEventListener('click', function (event) {
      var navEl = event.target.closest('[data-nav-target]');
      if (navEl) {
        event.preventDefault();
        switchView(navEl.getAttribute('data-nav-target'), true);
        return;
      }

      var openPdfBtn = event.target.closest('[data-open-pdf]');
      if (openPdfBtn) {
        event.preventDefault();
        UI.openPdfInNewTab(openPdfBtn.getAttribute('data-open-pdf'));
        return;
      }

      var shotThumb = event.target.closest('[data-select-shot]');
      if (shotThumb) {
        var projId = shotThumb.getAttribute('data-select-shot');
        var nextSrc = shotThumb.getAttribute('data-shot-src');
        var shotIdx = shotThumb.getAttribute('data-shot-index');
        var mainBtn = document.getElementById('main-shot-' + projId);
        if (mainBtn && nextSrc) {
          var mainImg = mainBtn.querySelector('img');
          if (mainImg) mainImg.src = nextSrc;
          mainBtn.setAttribute('data-zoom-src', nextSrc);
          var total = shotThumb.parentNode ? shotThumb.parentNode.children.length : 1;
          mainBtn.setAttribute('data-zoom-sub', 'Screenshot ' + shotIdx + ' of ' + total);
        }
        if (shotThumb.parentNode) {
          Array.prototype.forEach.call(shotThumb.parentNode.children, function (el) {
            el.classList.toggle('is-active', el === shotThumb);
          });
        }
        return;
      }

      var zoomEl = event.target.closest('[data-zoom-src]');
      if (zoomEl) {
        lightbox.open({
          src: zoomEl.getAttribute('data-zoom-src'),
          title: zoomEl.getAttribute('data-zoom-title'),
          subtitle: zoomEl.getAttribute('data-zoom-sub'),
          pdfUrl: zoomEl.getAttribute('data-zoom-pdf') || ''
        });
      }
    });

    window.addEventListener('hashchange', function () {
      switchView(resolveViewFromHash(), false);
    });

    Store.subscribeUpdates(refreshFromStore);

    switchView(resolveViewFromHash(), false);
    refreshFromStore();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
