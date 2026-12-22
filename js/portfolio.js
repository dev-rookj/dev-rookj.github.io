/* ==========================================================================
   Public Portfolio Controller (index.html)
   Handles view switching, rendering Dashboard, Quizzes, Laboratory Activities,
   two fixed Major Examinations frames, Lightbox zoom, and cross-tab live sync.
   ========================================================================== */

(function () {
  'use strict';

  var Store = window.PortfolioStore;
  var UI = window.PortfolioUI;

  var VALID_VIEWS = ['dashboard', 'quizzes', 'activities', 'labs', 'projects', 'exams'];
  var currentState = null;
  var activeView = 'dashboard';
  var sidebar = null;
  var lightbox = null;

  /* ---------- View Navigation ---------- */
  function resolveViewFromHash() {
    var hash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    return VALID_VIEWS.indexOf(hash) !== -1 ? hash : 'dashboard';
  }

  function switchView(viewName, updateHash) {
    if (VALID_VIEWS.indexOf(viewName) === -1) {
      viewName = 'dashboard';
    }
    activeView = viewName;

    VALID_VIEWS.forEach(function (name) {
      var section = document.getElementById('view-' + name);
      if (section) {
        section.classList.toggle('is-visible', name === viewName);
      }
    });

    var navButtons = document.querySelectorAll('[data-nav-target]');
    navButtons.forEach(function (btn) {
      if (!btn.classList.contains('nav-tab')) return;
      var isTarget = btn.getAttribute('data-nav-target') === viewName;
      btn.classList.toggle('is-active', isTarget);
      if (isTarget) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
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

  /* ---------- Rendering Functions ---------- */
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
    var labCount = state.labs.length;
    var projectCount = (state.projects || []).length;
    var examCount = (state.exams.midterms ? 1 : 0) + (state.exams.finals ? 1 : 0);

    document.getElementById('dir-quizzes-count').textContent =
      quizCount + (quizCount === 1 ? ' quiz recorded' : ' quizzes recorded');
    document.getElementById('dir-activities-count').textContent =
      activityCount + (activityCount === 1 ? ' activity logged' : ' activities logged');
    document.getElementById('dir-labs-count').textContent =
      labCount + (labCount === 1 ? ' lab submitted' : ' labs submitted');
    document.getElementById('dir-projects-count').textContent =
      projectCount + (projectCount === 1 ? ' project built' : ' projects built');
    document.getElementById('dir-exams-count').textContent =
      examCount + ' of 2 uploaded';
  }

  function renderWorkCard(item, datePrefix) {
    var titleSafe = UI.escapeHtml(item.title || 'Untitled');
    var dateFormatted = UI.formatDate(item.date);
    var dateLabel = datePrefix + ': ' + dateFormatted;
    var imgSafe = UI.escapeHtml(item.image || '');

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
  }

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
      return renderWorkCard(quiz, 'Date taken');
    }).join('');
  }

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
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<h3>No activities recorded yet</h3>' +
          '<p>Class activities uploaded to this portfolio will appear here in grid view with click-to-zoom cover sheets.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (activity) {
      return renderWorkCard(activity, 'Completed');
    }).join('');
  }

  function renderLabs(state) {
    var grid = document.getElementById('labs-grid');
    var count = state.labs.length;
    document.getElementById('labs-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      count + (count === 1 ? ' activity' : ' activities') + '</span>';

    if (!count) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;">' +
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<h3>No laboratory activities submitted yet</h3>' +
          '<p>Submitted laboratory exercises will appear here with their cover previews and submission dates.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = state.labs.map(function (lab) {
      return renderWorkCard(lab, 'Submitted');
    }).join('');
  }

  function renderProjects(state) {
    var grid = document.getElementById('projects-grid');
    var list = state.projects || [];
    var count = list.length;
    document.getElementById('projects-count-pill').innerHTML =
      '<span class="section-count-dot" aria-hidden="true"></span><span>' +
      count + (count === 1 ? ' project' : ' projects') + '</span>';

    if (!count) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;">' +
          '<span class="placeholder-emblem">' + UI.ICONS.document + '</span>' +
          '<h3>No projects published yet</h3>' +
          '<p>Coursework projects uploaded to this portfolio will appear here in grid view with cover previews and completion dates.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (project) {
      var titleSafe = UI.escapeHtml(project.title || 'Untitled Project');
      var descSafe = UI.escapeHtml(project.description || '');
      var dateFormatted = UI.formatDate(project.date);
      var dateLabel = 'Completed: ' + dateFormatted;
      var imgSafe = UI.escapeHtml(project.image || '');
      var fileUrlSafe = project.fileUrl ? UI.escapeHtml(project.fileUrl) : '';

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

      var fileLinkHtml = fileUrlSafe
        ? '<a class="work-file-link" href="' + fileUrlSafe + '" target="_blank" rel="noopener noreferrer">' +
            UI.ICONS.externalLink + '<span>Open File</span>' +
          '</a>'
        : '';

      return (
        '<article class="work-card">' +
          mediaHtml +
          '<div class="work-body">' +
            '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<h2 class="work-title">' + titleSafe + '</h2>' +
              (descSafe ? '<p class="work-summary">' + descSafe + '</p>' : '') +
            '</div>' +
            '<div class="work-meta-footer">' +
              '<p class="work-date-row tabular-nums">' +
                UI.ICONS.calendar +
                '<span>' + UI.escapeHtml(dateLabel) + '</span>' +
              '</p>' +
              fileLinkHtml +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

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
    renderLabs(state);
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

      var zoomEl = event.target.closest('[data-zoom-src]');
      if (zoomEl) {
        lightbox.open({
          src: zoomEl.getAttribute('data-zoom-src'),
          title: zoomEl.getAttribute('data-zoom-title'),
          subtitle: zoomEl.getAttribute('data-zoom-sub')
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
