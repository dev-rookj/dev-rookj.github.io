/* ==========================================================================
   Student Panel Controller (admin_panel.html)
   Auth gate, Profile editor, Quizzes CRUD, Activities (.PDF + Page-1 Cover),
   Restructured Projects (Title, Multi-Screenshots, Description, Repo URL,
   Supporting PDF Docs), Fixed Major Exams, Manual Sorting, & GitHub Publish.
   ========================================================================== */

(function () {
  'use strict';

  var Store = window.PortfolioStore;
  var UI = window.PortfolioUI;

  var ADMIN_TABS = ['profile', 'quizzes', 'activities', 'project', 'exams', 'security'];
  var state = null;
  var adminSidebar = null;
  var editingQuizId = null;
  var editingActivityId = null;
  var dragContext = null;

  /* Working state for Project composer */
  var draftScreenshots = [];
  var draftDocuments = [];
  var stagedDocPdf = { pdfUrl: '', coverImage: '', fileName: '' };

  /* ---------- Utility Helpers ---------- */
  function showError(elementId, message) {
    var el = document.getElementById(elementId);
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.classList.add('is-visible');
    } else {
      el.textContent = '';
      el.classList.remove('is-visible');
    }
  }

  function renderPreview(boxId, src, emptyLabel) {
    var box = document.getElementById(boxId);
    if (!box) return;
    if (src && src.trim()) {
      box.innerHTML = '<img src="' + UI.escapeHtml(src.trim()) + '" alt="Preview">';
    } else {
      box.innerHTML = '<span>' + UI.escapeHtml(emptyLabel || 'No preview') + '</span>';
    }
  }

  function bindImageUpload(fileInputId, urlInputId, previewBoxId, emptyLabel) {
    var fileInput = document.getElementById(fileInputId);
    var urlInput = document.getElementById(urlInputId);

    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        Store.readAndCompressImage(file)
          .then(function (dataUrl) {
            if (urlInput) urlInput.value = dataUrl;
            renderPreview(previewBoxId, dataUrl, emptyLabel);
            UI.showToast('Image ready to save.', 'success');
          })
          .catch(function (err) {
            UI.showToast(err.message || 'Could not process image.', 'error');
          })
          .finally(function () {
            fileInput.value = '';
          });
      });
    }

    if (urlInput) {
      urlInput.addEventListener('input', function () {
        renderPreview(previewBoxId, urlInput.value, emptyLabel);
      });
    }
  }

  function initPasswordToggles() {
    document.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-toggle-pw]');
      if (!btn) return;
      var input = document.getElementById(btn.getAttribute('data-toggle-pw'));
      if (!input) return;
      var isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      btn.innerHTML = isHidden ? UI.ICONS.eyeOff : UI.ICONS.eye;
    });
  }

  function switchAdminTab(tabName) {
    if (ADMIN_TABS.indexOf(tabName) === -1) tabName = 'profile';

    ADMIN_TABS.forEach(function (name) {
      var sec = document.getElementById('admin-view-' + name);
      if (sec) sec.classList.toggle('is-visible', name === tabName);
    });

    document.querySelectorAll('[data-admin-tab]').forEach(function (el) {
      if (!el.classList.contains('nav-tab')) return;
      var active = el.getAttribute('data-admin-tab') === tabName;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    if (adminSidebar) adminSidebar.close(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Render Admin Views ---------- */
  function renderSyncStatus() {
    var pill = document.getElementById('sync-status-pill');
    if (!pill || !state) return;
    var isDraft = Boolean(state._isLocalDraft);
    pill.innerHTML =
      '<span class="section-count-dot" style="background:' +
      (isDraft ? 'var(--accent-crimson-text)' : 'var(--status-success)') +
      ';" aria-hidden="true"></span><span>' +
      (isDraft ? 'Local Draft (Unpublished)' : 'Synced with Repo') +
      '</span>';
  }

  function renderProfileForm() {
    document.getElementById('profile-name').value = state.profile.name || '';
    document.getElementById('profile-description').value = state.profile.description || '';
    document.getElementById('profile-photo-url').value = state.profile.photo || '';
    renderPreview('profile-photo-preview', state.profile.photo, 'No photo');
  }

  function renderCollectionList(kind) {
    var list = kind === 'quizzes' ? state.quizzes : (state.activities || []);
    var containerId = kind === 'quizzes' ? 'admin-quizzes-list' : 'admin-activities-list';
    var countId = kind === 'quizzes' ? 'admin-quizzes-count' : 'admin-activities-count';
    var editingId = kind === 'quizzes' ? editingQuizId : editingActivityId;
    var noun = kind === 'quizzes'
      ? (list.length === 1 ? 'quiz' : 'quizzes')
      : (list.length === 1 ? 'activity' : 'activities');

    var container = document.getElementById(containerId);
    var countPill = document.getElementById(countId);

    if (countPill) {
      countPill.innerHTML = '<span class="section-count-dot" aria-hidden="true"></span><span>' + list.length + ' ' + noun + '</span>';
    }
    renderSyncStatus();

    if (!list.length) {
      container.innerHTML =
        '<div class="empty-state" style="grid-column:1 / -1;padding:36px 20px;">' +
          '<h3>No items yet</h3>' +
          '<p>Use the form to create your first entry.</p>' +
        '</div>';
      return;
    }

    container.innerHTML = list.map(function (item, index) {
      var isEditing = item.id === editingId;
      var isFirst = index === 0;
      var isLast = index === list.length - 1;

      var thumbSrc = '';
      var metaLine = '';
      if (kind === 'quizzes') {
        thumbSrc = item.image || '';
        metaLine = 'Taken: ' + UI.formatDate(item.date);
      } else {
        thumbSrc = item.coverImage || '';
        metaLine = 'Completed: ' + UI.formatDate(item.date) + (item.pdfUrl ? ' • PDF' : '');
      }

      return (
        '<article class="admin-item-card' + (isEditing ? ' is-editing' : '') + '" ' +
          'draggable="true" data-sort-kind="' + kind + '" data-sort-index="' + index + '" data-item-id="' + UI.escapeHtml(item.id) + '">' +
          '<div class="admin-sort-bar">' +
            '<span class="admin-drag-handle" title="Drag to reorder">' +
              UI.ICONS.grip +
              '<span class="admin-order-index tabular-nums">#' + (index + 1) + '</span>' +
              '<span>DRAG</span>' +
            '</span>' +
            '<div class="admin-sort-controls">' +
              '<button type="button" class="sort-step-btn" data-move-kind="' + kind + '" data-move-index="' + index + '" data-move-dir="-1" ' +
                (isFirst ? 'disabled ' : '') + 'aria-label="Move ' + UI.escapeHtml(item.title) + ' earlier" title="Move earlier">' +
                UI.ICONS.arrowLeft +
              '</button>' +
              '<button type="button" class="sort-step-btn" data-move-kind="' + kind + '" data-move-index="' + index + '" data-move-dir="1" ' +
                (isLast ? 'disabled ' : '') + 'aria-label="Move ' + UI.escapeHtml(item.title) + ' later" title="Move later">' +
                UI.ICONS.arrowRightSmall +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="admin-item-thumb">' +
            (thumbSrc
              ? '<img src="' + UI.escapeHtml(thumbSrc) + '" alt="' + UI.escapeHtml(item.title) + '" draggable="false">'
              : '<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:var(--text-xs);">' + (kind === 'activities' ? 'PDF Document' : 'No preview') + '</div>') +
          '</div>' +
          '<div class="admin-item-body">' +
            '<h3 class="admin-item-title">' + UI.escapeHtml(item.title) + '</h3>' +
            '<p class="admin-item-date tabular-nums">' + UI.escapeHtml(metaLine) + '</p>' +
          '</div>' +
          '<div class="admin-item-actions">' +
            '<button type="button" class="btn btn-secondary" data-edit-' + kind + '="' + UI.escapeHtml(item.id) + '">' + UI.ICONS.edit + '<span>Edit</span></button>' +
            '<button type="button" class="btn btn-danger" data-delete-' + kind + '="' + UI.escapeHtml(item.id) + '">' + UI.ICONS.trash + '<span>Delete</span></button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderExamForms() {
    ['midterms', 'finals'].forEach(function (slot) {
      var entry = state.exams[slot];
      var statusEl = document.getElementById('exam-' + slot + '-status');
      var urlEl = document.getElementById('exam-' + slot + '-url');
      var dateEl = document.getElementById('exam-' + slot + '-date');
      var removeBtn = document.getElementById('exam-' + slot + '-remove');

      if (entry && entry.image) {
        statusEl.textContent = 'Uploaded';
        statusEl.className = 'exam-status-pill is-uploaded';
        urlEl.value = entry.image;
        dateEl.value = entry.date || '';
        renderPreview('exam-' + slot + '-preview', entry.image, 'No cover uploaded');
        removeBtn.disabled = false;
      } else {
        statusEl.textContent = 'Placeholder';
        statusEl.className = 'exam-status-pill is-placeholder';
        urlEl.value = '';
        dateEl.value = '';
        renderPreview('exam-' + slot + '-preview', '', 'Placeholder active');
        removeBtn.disabled = true;
      }
    });
    renderSyncStatus();
  }

  function renderGitHubForm() {
    var cfg = Store.loadGitHubConfig();
    var ownerEl = document.getElementById('gh-owner');
    var repoEl = document.getElementById('gh-repo');
    var branchEl = document.getElementById('gh-branch');
    var tokenEl = document.getElementById('gh-token');
    var remEl = document.getElementById('gh-remember-token');
    if (ownerEl) ownerEl.value = cfg.owner;
    if (repoEl) repoEl.value = cfg.repo;
    if (branchEl) branchEl.value = cfg.branch;
    if (tokenEl && !tokenEl.value) tokenEl.value = cfg.token;
    if (remEl) remEl.checked = cfg.rememberToken;
  }

  function renderProjectComposerLists() {
    var countPill = document.getElementById('admin-project-docs-count');
    if (countPill) {
      var dCount = draftDocuments.length;
      countPill.innerHTML =
        '<span class="section-count-dot" aria-hidden="true"></span><span>' +
        dCount + (dCount === 1 ? ' supporting doc' : ' supporting docs') + '</span>';
    }

    var shotsBox = document.getElementById('project-shots-list');
    if (shotsBox) {
      if (!draftScreenshots.length) {
        shotsBox.innerHTML = '<div style="grid-column:1 / -1;padding:12px;border:2px dashed var(--border-default);color:var(--text-muted);font-size:var(--text-xs);text-align:center;">No screenshots added yet.</div>';
      } else {
        shotsBox.innerHTML = draftScreenshots.map(function (src, idx) {
          return (
            '<div class="shot-chip-card" draggable="true" data-shot-index="' + idx + '" title="Drag to reorder screenshot #' + (idx + 1) + '">' +
              '<span class="shot-order-badge tabular-nums">#' + (idx + 1) + '</span>' +
              '<img src="' + UI.escapeHtml(src) + '" alt="Project screenshot ' + (idx + 1) + '" draggable="false">' +
              '<button type="button" class="shot-remove-btn" data-remove-shot="' + idx + '" aria-label="Remove screenshot ' + (idx + 1) + '">' +
                UI.ICONS.close +
              '</button>' +
            '</div>'
          );
        }).join('');
      }
    }

    var docsBox = document.getElementById('project-docs-list');
    if (docsBox) {
      if (!draftDocuments.length) {
        docsBox.innerHTML = '';
      } else {
        docsBox.innerHTML = draftDocuments.map(function (doc, idx) {
          var isFirst = idx === 0;
          var isLast = idx === draftDocuments.length - 1;
          var fileDesc = /^data:application\/pdf/i.test(doc.pdfUrl || '')
            ? 'Uploaded .PDF (ready to publish)'
            : (doc.pdfUrl || 'No PDF attached');
          return (
            '<div class="doc-row-item" draggable="true" data-doc-index="' + idx + '">' +
              '<div class="doc-row-left">' +
                '<span class="admin-drag-handle" title="Drag to reorder">' +
                  UI.ICONS.grip +
                  '<span class="admin-order-index tabular-nums">#' + (idx + 1) + '</span>' +
                '</span>' +
                '<div class="doc-row-info">' +
                  '<input type="text" class="doc-rename-input" data-rename-doc="' + idx + '" maxlength="120" value="' + UI.escapeHtml(doc.title) + '" aria-label="Supporting document ' + (idx + 1) + ' name">' +
                  '<span class="doc-row-file">' + UI.escapeHtml(fileDesc) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="admin-sort-controls">' +
                '<button type="button" class="sort-step-btn" data-move-doc="' + idx + '" data-move-dir="-1" ' + (isFirst ? 'disabled ' : '') + 'aria-label="Move document up" title="Move earlier">' + UI.ICONS.arrowLeft + '</button>' +
                '<button type="button" class="sort-step-btn" data-move-doc="' + idx + '" data-move-dir="1" ' + (isLast ? 'disabled ' : '') + 'aria-label="Move document down" title="Move later">' + UI.ICONS.arrowRightSmall + '</button>' +
                '<button type="button" class="btn btn-danger" style="min-height:30px;padding:0.25rem 0.65rem;" data-remove-doc="' + idx + '">Remove</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }
    }
  }

  function renderProjectForm() {
    var proj = state.project || { title: '', screenshots: [], description: '', repoUrl: '', documents: [] };
    draftScreenshots = (proj.screenshots || []).slice();
    draftDocuments = (proj.documents || []).map(function (d) { return Object.assign({}, d); });
    resetStagedDoc();
    document.getElementById('project-title').value = proj.title || '';
    document.getElementById('project-description').value = proj.description || '';
    document.getElementById('project-repo-url').value = proj.repoUrl || '';
    document.getElementById('project-shot-url-input').value = '';
    showError('project-error', '');
    renderProjectComposerLists();
  }

  function renderAllAdmin() {
    renderProfileForm();
    renderCollectionList('quizzes');
    renderCollectionList('activities');
    renderProjectForm();
    renderExamForms();
    renderSyncStatus();
    renderGitHubForm();
  }

  /* ---------- Quiz Form Helpers ---------- */
  function resetQuizForm() {
    editingQuizId = null;
    document.getElementById('quiz-id').value = '';
    document.getElementById('quiz-title').value = '';
    document.getElementById('quiz-date').value = '';
    document.getElementById('quiz-image-url').value = '';
    document.getElementById('quiz-form-title').textContent = 'Add New Quiz';
    document.getElementById('quiz-submit-btn').textContent = 'Create Quiz';
    document.getElementById('quiz-cancel-edit').hidden = true;
    renderPreview('quiz-image-preview', '', 'No cover selected');
    showError('quiz-error', '');
    renderCollectionList('quizzes');
  }

  function startQuizEdit(id) {
    var found = state.quizzes.find(function (item) { return item.id === id; });
    if (!found) return;
    editingQuizId = found.id;
    document.getElementById('quiz-id').value = found.id;
    document.getElementById('quiz-title').value = found.title;
    document.getElementById('quiz-date').value = found.date;
    document.getElementById('quiz-image-url').value = found.image;
    document.getElementById('quiz-form-title').textContent = 'Edit Quiz';
    document.getElementById('quiz-submit-btn').textContent = 'Save Quiz Changes';
    document.getElementById('quiz-cancel-edit').hidden = false;
    renderPreview('quiz-image-preview', found.image, 'No cover selected');
    showError('quiz-error', '');
    renderCollectionList('quizzes');
    document.getElementById('quiz-title').focus();
  }

  /* ---------- Activity (.PDF) Form Helpers ---------- */
  function resetActivityForm() {
    editingActivityId = null;
    document.getElementById('activity-id').value = '';
    document.getElementById('activity-title').value = '';
    document.getElementById('activity-date').value = '';
    document.getElementById('activity-pdf-url').value = '';
    document.getElementById('activity-cover-data').value = '';
    document.getElementById('activity-form-title').textContent = 'Add New Activity';
    document.getElementById('activity-submit-btn').textContent = 'Create Activity';
    document.getElementById('activity-cancel-edit').hidden = true;
    renderPreview('activity-pdf-preview', '', 'Upload a .PDF to preview Page 1');
    showError('activity-error', '');
    renderCollectionList('activities');
  }

  function startActivityEdit(id) {
    var found = (state.activities || []).find(function (item) { return item.id === id; });
    if (!found) return;
    editingActivityId = found.id;
    document.getElementById('activity-id').value = found.id;
    document.getElementById('activity-title').value = found.title;
    document.getElementById('activity-date').value = found.date;
    document.getElementById('activity-pdf-url').value = found.pdfUrl || '';
    document.getElementById('activity-cover-data').value = found.coverImage || '';
    document.getElementById('activity-form-title').textContent = 'Edit Activity';
    document.getElementById('activity-submit-btn').textContent = 'Save Activity Changes';
    document.getElementById('activity-cancel-edit').hidden = false;
    renderPreview('activity-pdf-preview', found.coverImage || '', found.pdfUrl ? 'PDF linked (Page 1 renders live)' : 'Upload a .PDF to preview Page 1');
    showError('activity-error', '');
    renderCollectionList('activities');
    document.getElementById('activity-title').focus();
  }

  /* ---------- Single Highlighted Project Form Helpers ---------- */
  function resetStagedDoc() {
    stagedDocPdf = { pdfUrl: '', coverImage: '', fileName: '' };
    var tEl = document.getElementById('doc-title-input');
    var uEl = document.getElementById('doc-pdf-url-input');
    var lEl = document.getElementById('doc-pdf-file-label');
    if (tEl) tEl.value = '';
    if (uEl) uEl.value = '';
    if (lEl) lEl.textContent = 'Choose .PDF File';
  }

  /* ---------- Auth Gate Transition ---------- */
  function showAuthView(authenticated) {
    var authScreen = document.getElementById('auth-screen');
    var adminShell = document.getElementById('admin-shell');
    authScreen.hidden = authenticated;
    adminShell.hidden = !authenticated;
    if (authenticated) {
      renderAllAdmin();
    } else {
      var pwInput = document.getElementById('login-password');
      if (pwInput) {
        pwInput.value = '';
        pwInput.focus();
      }
    }
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    // Login
    document.getElementById('login-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var candidate = document.getElementById('login-password').value;
      if (!candidate) {
        showError('login-error', 'Please enter your Student Panel password.');
        return;
      }
      if (!Store.verifyPassword(state, candidate)) {
        showError('login-error', 'Incorrect password. Please try again.');
        document.getElementById('login-password').select();
        return;
      }
      showError('login-error', '');
      Store.setAuthenticated(true);
      showAuthView(true);
      UI.showToast('Signed in to Student Panel.', 'success');
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', function () {
      Store.setAuthenticated(false);
      showAuthView(false);
      UI.showToast('Signed out.', 'success');
    });

    // Delegated Click Actions (Tabs, Sort Arrows, CRUD, Shot/Doc Removers)
    document.addEventListener('click', function (event) {
      var tabEl = event.target.closest('[data-admin-tab]');
      if (tabEl) {
        event.preventDefault();
        switchAdminTab(tabEl.getAttribute('data-admin-tab'));
        return;
      }

      var moveBtn = event.target.closest('[data-move-kind]');
      if (moveBtn && !moveBtn.disabled) {
        var mKind = moveBtn.getAttribute('data-move-kind');
        var mIndex = Number(moveBtn.getAttribute('data-move-index'));
        var mDir = Number(moveBtn.getAttribute('data-move-dir'));
        var targetIndex = mIndex + mDir;
        Store.reorderCollection(mKind, mIndex, targetIndex).then(function (nextState) {
          state = nextState;
          renderCollectionList(mKind);
          UI.showToast('Order updated.', 'success');
          var focusSelector = '[data-move-kind="' + mKind + '"][data-move-index="' + targetIndex + '"][data-move-dir="' + mDir + '"]';
          var nextFocus = document.querySelector(focusSelector);
          if (nextFocus && !nextFocus.disabled) nextFocus.focus();
        });
        return;
      }

      var rmShot = event.target.closest('[data-remove-shot]');
      if (rmShot) {
        var sIdx = Number(rmShot.getAttribute('data-remove-shot'));
        draftScreenshots.splice(sIdx, 1);
        renderProjectComposerLists();
        return;
      }

      var moveDoc = event.target.closest('[data-move-doc]');
      if (moveDoc && !moveDoc.disabled) {
        var docIdx = Number(moveDoc.getAttribute('data-move-doc'));
        var docDir = Number(moveDoc.getAttribute('data-move-dir'));
        var nextDocIdx = docIdx + docDir;
        if (nextDocIdx >= 0 && nextDocIdx < draftDocuments.length) {
          var movedDoc = draftDocuments.splice(docIdx, 1)[0];
          draftDocuments.splice(nextDocIdx, 0, movedDoc);
          renderProjectComposerLists();
        }
        return;
      }

      var rmDoc = event.target.closest('[data-remove-doc]');
      if (rmDoc) {
        var dIdx = Number(rmDoc.getAttribute('data-remove-doc'));
        draftDocuments.splice(dIdx, 1);
        renderProjectComposerLists();
        return;
      }

      var editQuiz = event.target.closest('[data-edit-quizzes]');
      if (editQuiz) { startQuizEdit(editQuiz.getAttribute('data-edit-quizzes')); return; }

      var delQuiz = event.target.closest('[data-delete-quizzes]');
      if (delQuiz) {
        var qId = delQuiz.getAttribute('data-delete-quizzes');
        UI.confirmAction({
          title: 'Delete quiz?',
          message: 'This quiz entry will be permanently removed from your portfolio.',
          confirmLabel: 'Delete Quiz'
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteQuiz(qId).then(function (nextState) {
            state = nextState;
            if (editingQuizId === qId) resetQuizForm();
            else renderCollectionList('quizzes');
            UI.showToast('Quiz deleted.', 'success');
          });
        });
        return;
      }

      var editActivity = event.target.closest('[data-edit-activities]');
      if (editActivity) { startActivityEdit(editActivity.getAttribute('data-edit-activities')); return; }

      var delActivity = event.target.closest('[data-delete-activities]');
      if (delActivity) {
        var aId = delActivity.getAttribute('data-delete-activities');
        UI.confirmAction({
          title: 'Delete activity?',
          message: 'This activity entry will be permanently removed from your portfolio.',
          confirmLabel: 'Delete Activity'
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteActivity(aId).then(function (nextState) {
            state = nextState;
            if (editingActivityId === aId) resetActivityForm();
            else renderCollectionList('activities');
            UI.showToast('Activity deleted.', 'success');
          });
        });
      }
    });

    // Inline Rename for Project Supporting Documents
    document.addEventListener('input', function (event) {
      var renameInput = event.target.closest('[data-rename-doc]');
      if (!renameInput) return;
      var idx = Number(renameInput.getAttribute('data-rename-doc'));
      if (draftDocuments[idx]) {
        draftDocuments[idx].title = renameInput.value;
      }
    });

    // Drag-and-Drop Manual Sorting (Quizzes, Activities, Project Screenshots, & Supporting Docs)
    function clearDragMarkers() {
      document.querySelectorAll('.is-dragging, .is-drag-over').forEach(function (el) {
        el.classList.remove('is-dragging', 'is-drag-over');
      });
    }

    document.addEventListener('dragstart', function (event) {
      if (event.target.closest('button, input, textarea, a')) {
        event.preventDefault();
        return;
      }

      var shotCard = event.target.closest('.shot-chip-card[data-shot-index]');
      if (shotCard) {
        dragContext = {
          type: 'shot',
          fromIndex: Number(shotCard.getAttribute('data-shot-index'))
        };
        shotCard.classList.add('is-dragging');
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', String(dragContext.fromIndex));
        }
        return;
      }

      var docRow = event.target.closest('.doc-row-item[data-doc-index]');
      if (docRow) {
        dragContext = {
          type: 'doc',
          fromIndex: Number(docRow.getAttribute('data-doc-index'))
        };
        docRow.classList.add('is-dragging');
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', String(dragContext.fromIndex));
        }
        return;
      }

      var card = event.target.closest('.admin-item-card[data-sort-kind]');
      if (!card) return;
      dragContext = {
        type: 'collection',
        kind: card.getAttribute('data-sort-kind'),
        fromIndex: Number(card.getAttribute('data-sort-index'))
      };
      card.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(dragContext.fromIndex));
      }
    });

    document.addEventListener('dragover', function (event) {
      if (!dragContext) return;
      var targetEl = null;
      var targetIndex = -1;

      if (dragContext.type === 'shot') {
        targetEl = event.target.closest('.shot-chip-card[data-shot-index]');
        if (!targetEl) return;
        targetIndex = Number(targetEl.getAttribute('data-shot-index'));
      } else if (dragContext.type === 'doc') {
        targetEl = event.target.closest('.doc-row-item[data-doc-index]');
        if (!targetEl) return;
        targetIndex = Number(targetEl.getAttribute('data-doc-index'));
      } else if (dragContext.type === 'collection') {
        targetEl = event.target.closest('.admin-item-card[data-sort-kind]');
        if (!targetEl || targetEl.getAttribute('data-sort-kind') !== dragContext.kind) return;
        targetIndex = Number(targetEl.getAttribute('data-sort-index'));
      } else {
        return;
      }

      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.is-drag-over').forEach(function (el) {
        if (el !== targetEl) el.classList.remove('is-drag-over');
      });
      if (targetIndex !== dragContext.fromIndex) {
        targetEl.classList.add('is-drag-over');
      }
    });

    document.addEventListener('dragleave', function (event) {
      var targetEl = event.target.closest('.admin-item-card[data-sort-kind], .shot-chip-card[data-shot-index], .doc-row-item[data-doc-index]');
      if (targetEl && !targetEl.contains(event.relatedTarget)) {
        targetEl.classList.remove('is-drag-over');
      }
    });

    document.addEventListener('drop', function (event) {
      if (!dragContext) return;

      if (dragContext.type === 'shot') {
        var shotTarget = event.target.closest('.shot-chip-card[data-shot-index]');
        if (!shotTarget) return;
        event.preventDefault();
        var toShot = Number(shotTarget.getAttribute('data-shot-index'));
        var fromShot = dragContext.fromIndex;
        dragContext = null;
        clearDragMarkers();
        if (fromShot === toShot) return;
        var movedShot = draftScreenshots.splice(fromShot, 1)[0];
        draftScreenshots.splice(toShot, 0, movedShot);
        renderProjectComposerLists();
        UI.showToast('Screenshot order updated. Click Save Project Changes to apply.', 'success');
        return;
      }

      if (dragContext.type === 'doc') {
        var docTarget = event.target.closest('.doc-row-item[data-doc-index]');
        if (!docTarget) return;
        event.preventDefault();
        var toDoc = Number(docTarget.getAttribute('data-doc-index'));
        var fromDoc = dragContext.fromIndex;
        dragContext = null;
        clearDragMarkers();
        if (fromDoc === toDoc) return;
        var movedDoc = draftDocuments.splice(fromDoc, 1)[0];
        draftDocuments.splice(toDoc, 0, movedDoc);
        renderProjectComposerLists();
        UI.showToast('Supporting document order updated. Click Save Project Changes to apply.', 'success');
        return;
      }

      if (dragContext.type === 'collection') {
        var card = event.target.closest('.admin-item-card[data-sort-kind]');
        if (!card || card.getAttribute('data-sort-kind') !== dragContext.kind) return;
        event.preventDefault();
        var toIndex = Number(card.getAttribute('data-sort-index'));
        var kind = dragContext.kind;
        var fromIndex = dragContext.fromIndex;
        dragContext = null;
        clearDragMarkers();
        if (fromIndex === toIndex) return;
        Store.reorderCollection(kind, fromIndex, toIndex).then(function (nextState) {
          state = nextState;
          renderCollectionList(kind);
          UI.showToast('Order updated.', 'success');
        });
      }
    });

    document.addEventListener('dragend', function () {
      dragContext = null;
      clearDragMarkers();
    });

    // Profile
    bindImageUpload('profile-photo-file', 'profile-photo-url', 'profile-photo-preview', 'No photo');
    document.getElementById('profile-photo-clear').addEventListener('click', function () {
      document.getElementById('profile-photo-url').value = '';
      renderPreview('profile-photo-preview', '', 'No photo');
    });

    document.getElementById('profile-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var name = document.getElementById('profile-name').value.trim();
      var description = document.getElementById('profile-description').value.trim();
      var photo = document.getElementById('profile-photo-url').value.trim();

      if (!name) {
        showError('profile-error', 'Student name is required.');
        return;
      }
      showError('profile-error', '');
      Store.updateProfile({ name: name, description: description, photo: photo })
        .then(function (nextState) {
          state = nextState;
          renderSyncStatus();
          UI.showToast('Student profile saved.', 'success');
        })
        .catch(function (err) {
          showError('profile-error', err.message || 'Could not save profile.');
        });
    });

    // Quizzes
    bindImageUpload('quiz-image-file', 'quiz-image-url', 'quiz-image-preview', 'No cover selected');
    document.getElementById('quiz-cancel-edit').addEventListener('click', resetQuizForm);
    document.getElementById('quiz-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var id = document.getElementById('quiz-id').value.trim();
      var title = document.getElementById('quiz-title').value.trim();
      var date = document.getElementById('quiz-date').value.trim();
      var image = document.getElementById('quiz-image-url').value.trim();

      if (!title || !date || !image) {
        showError('quiz-error', 'Please provide a quiz title, date taken, and cover image.');
        return;
      }
      showError('quiz-error', '');
      Store.upsertQuiz({ id: id || undefined, title: title, date: date, image: image })
        .then(function (nextState) {
          state = nextState;
          var wasEdit = Boolean(id);
          resetQuizForm();
          UI.showToast(wasEdit ? 'Quiz updated.' : 'Quiz added to portfolio.', 'success');
        })
        .catch(function (err) {
          showError('quiz-error', err.message || 'Could not save quiz.');
        });
    });

    // Activities (.PDF Upload + Automatic Page-1 Cover Render)
    var actPdfFile = document.getElementById('activity-pdf-file');
    var actPdfUrl = document.getElementById('activity-pdf-url');
    var actCoverData = document.getElementById('activity-cover-data');

    actPdfFile.addEventListener('change', function () {
      var file = actPdfFile.files && actPdfFile.files[0];
      if (!file) return;
      renderPreview('activity-pdf-preview', '', 'Rendering PDF Page 1...');
      Store.readPdfFile(file)
        .then(function (res) {
          actPdfUrl.value = res.dataUrl;
          return UI.renderPdfFirstPage(res.dataUrl, 960)
            .then(function (page1Cover) {
              actCoverData.value = page1Cover;
              renderPreview('activity-pdf-preview', page1Cover, 'PDF loaded');
              UI.showToast('PDF loaded — Page 1 set as cover.', 'success');
            })
            .catch(function () {
              actCoverData.value = '';
              renderPreview('activity-pdf-preview', '', 'PDF ready (' + res.fileName + ')');
              UI.showToast('PDF loaded (page-1 preview renders online).', 'success');
            });
        })
        .catch(function (err) {
          renderPreview('activity-pdf-preview', '', 'Upload a .PDF to preview Page 1');
          UI.showToast(err.message || 'Could not read PDF file.', 'error');
        })
        .finally(function () {
          actPdfFile.value = '';
        });
    });

    actPdfUrl.addEventListener('change', function () {
      var val = actPdfUrl.value.trim();
      if (!val || /^data:application\/pdf/i.test(val)) return;
      actCoverData.value = '';
      renderPreview('activity-pdf-preview', '', 'Rendering PDF Page 1...');
      UI.renderPdfFirstPage(val, 960)
        .then(function (page1Cover) {
          actCoverData.value = page1Cover;
          renderPreview('activity-pdf-preview', page1Cover, 'PDF loaded');
        })
        .catch(function () {
          renderPreview('activity-pdf-preview', '', 'PDF path linked');
        });
    });

    document.getElementById('activity-cancel-edit').addEventListener('click', resetActivityForm);
    document.getElementById('activity-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var id = document.getElementById('activity-id').value.trim();
      var title = document.getElementById('activity-title').value.trim();
      var date = document.getElementById('activity-date').value.trim();
      var pdfUrl = actPdfUrl.value.trim();
      var coverImage = actCoverData.value.trim();

      if (!title || !date || (!pdfUrl && !coverImage)) {
        showError('activity-error', 'Please provide an activity title, completion date, and upload a .PDF file.');
        return;
      }
      showError('activity-error', '');
      Store.upsertActivity({
        id: id || undefined,
        title: title,
        date: date,
        pdfUrl: pdfUrl,
        coverImage: coverImage
      })
        .then(function (nextState) {
          state = nextState;
          var wasEdit = Boolean(id);
          resetActivityForm();
          UI.showToast(wasEdit ? 'Activity updated.' : 'Activity added to portfolio.', 'success');
        })
        .catch(function (err) {
          showError('activity-error', err.message || 'Could not save activity.');
        });
    });

    // Projects — Multi-Screenshots Upload & URL Add
    var shotsFileInput = document.getElementById('project-shots-file');
    shotsFileInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(shotsFileInput.files || []);
      if (!files.length) return;
      Promise.all(files.map(function (f) { return Store.readAndCompressImage(f); }))
        .then(function (dataUrls) {
          dataUrls.forEach(function (url) { draftScreenshots.push(url); });
          renderProjectComposerLists();
          UI.showToast(dataUrls.length + ' screenshot(s) added.', 'success');
        })
        .catch(function (err) {
          UI.showToast(err.message || 'Could not read screenshot.', 'error');
        })
        .finally(function () {
          shotsFileInput.value = '';
        });
    });

    document.getElementById('project-shot-add-url').addEventListener('click', function () {
      var input = document.getElementById('project-shot-url-input');
      var url = input.value.trim();
      if (!url) return;
      draftScreenshots.push(url);
      input.value = '';
      renderProjectComposerLists();
    });

    // Projects — Supporting Documents (.PDF) Stager & Adder
    var docPdfFile = document.getElementById('doc-pdf-file');
    var docPdfUrlInput = document.getElementById('doc-pdf-url-input');
    docPdfFile.addEventListener('change', function () {
      var file = docPdfFile.files && docPdfFile.files[0];
      if (!file) return;
      document.getElementById('doc-pdf-file-label').textContent = 'Processing PDF...';
      Store.readPdfFile(file)
        .then(function (res) {
          stagedDocPdf.pdfUrl = res.dataUrl;
          stagedDocPdf.fileName = res.fileName;
          docPdfUrlInput.value = res.fileName;
          document.getElementById('doc-pdf-file-label').textContent = 'PDF Ready: ' + res.fileName;
          return UI.renderPdfFirstPage(res.dataUrl, 480)
            .then(function (thumb) { stagedDocPdf.coverImage = thumb; })
            .catch(function () { stagedDocPdf.coverImage = ''; });
        })
        .catch(function (err) {
          document.getElementById('doc-pdf-file-label').textContent = 'Choose .PDF File';
          UI.showToast(err.message || 'Could not read PDF.', 'error');
        })
        .finally(function () {
          docPdfFile.value = '';
        });
    });

    document.getElementById('doc-add-btn').addEventListener('click', function () {
      var titleInput = document.getElementById('doc-title-input');
      var docTitle = titleInput.value.trim();
      var manualUrl = docPdfUrlInput.value.trim();
      var finalPdfUrl = stagedDocPdf.pdfUrl || manualUrl;

      if (!docTitle || !finalPdfUrl) {
        showError('project-error', 'Enter a supporting document title and choose a .PDF file before adding.');
        return;
      }
      showError('project-error', '');
      draftDocuments.push({
        id: 'doc-' + Date.now().toString(36),
        title: docTitle,
        pdfUrl: finalPdfUrl,
        coverImage: stagedDocPdf.coverImage || ''
      });
      resetStagedDoc();
      renderProjectComposerLists();
      UI.showToast('Supporting document attached.', 'success');
    });

    document.getElementById('project-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var title = document.getElementById('project-title').value.trim();
      var description = document.getElementById('project-description').value.trim();
      var repoUrl = document.getElementById('project-repo-url').value.trim();

      if (!title) {
        showError('project-error', 'Project title is required.');
        return;
      }
      if (!draftScreenshots.length) {
        showError('project-error', 'Please add at least one project screenshot preview.');
        return;
      }
      showError('project-error', '');
      Store.updateProject({
        title: title,
        screenshots: draftScreenshots.slice(),
        description: description,
        repoUrl: repoUrl,
        documents: draftDocuments.slice()
      })
        .then(function (nextState) {
          state = nextState;
          renderProjectForm();
          renderSyncStatus();
          UI.showToast('Project saved.', 'success');
        })
        .catch(function (err) {
          showError('project-error', err.message || 'Could not save project.');
        });
    });

    // Major Examinations (Fixed Midterms & Finals)
    ['midterms', 'finals'].forEach(function (slot) {
      var label = slot === 'midterms' ? 'Midterms' : 'Finals';
      bindImageUpload('exam-' + slot + '-file', 'exam-' + slot + '-url', 'exam-' + slot + '-preview', 'Placeholder active');

      document.getElementById('exam-' + slot + '-form').addEventListener('submit', function (event) {
        event.preventDefault();
        var image = document.getElementById('exam-' + slot + '-url').value.trim();
        var date = document.getElementById('exam-' + slot + '-date').value.trim();

        if (!image || !date) {
          showError('exam-' + slot + '-error', 'Please upload a cover image and choose the date taken for ' + label + '.');
          return;
        }
        showError('exam-' + slot + '-error', '');
        Store.updateExam(slot, { image: image, date: date })
          .then(function (nextState) {
            state = nextState;
            renderExamForms();
            UI.showToast(label + ' examination saved.', 'success');
          })
          .catch(function (err) {
            showError('exam-' + slot + '-error', err.message || 'Could not save examination.');
          });
      });

      document.getElementById('exam-' + slot + '-remove').addEventListener('click', function () {
        UI.confirmAction({
          title: 'Remove ' + label + ' entry?',
          message: 'The ' + label + ' frame will stay on the portfolio and show an empty placeholder until you upload a new cover.',
          confirmLabel: 'Remove Entry'
        }).then(function (ok) {
          if (!ok) return;
          Store.removeExam(slot).then(function (nextState) {
            state = nextState;
            renderExamForms();
            UI.showToast(label + ' cleared to placeholder.', 'success');
          });
        });
      });
    });

    // Change Password
    document.getElementById('password-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var currentPw = document.getElementById('pw-current').value;
      var newPw = document.getElementById('pw-new').value;
      var confirmPw = document.getElementById('pw-confirm').value;

      if (!currentPw || !newPw || !confirmPw) {
        showError('password-error', 'Fill in all three password fields.');
        return;
      }
      if (newPw.length < 6) {
        showError('password-error', 'New password must be at least 6 characters.');
        return;
      }
      if (newPw !== confirmPw) {
        showError('password-error', 'New password and confirmation do not match.');
        return;
      }

      showError('password-error', '');
      Store.changePassword(currentPw, newPw)
        .then(function (nextState) {
          state = nextState;
          renderSyncStatus();
          document.getElementById('password-form').reset();
          UI.showToast('Student Panel password updated.', 'success');
        })
        .catch(function (err) {
          showError('password-error', err.message || 'Could not change password.');
        });
    });

    // Direct Publish to GitHub Pages
    var ghForm = document.getElementById('github-publish-form');
    if (ghForm) {
      ghForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var publishBtn = document.getElementById('gh-publish-btn');
        var logEl = document.getElementById('gh-publish-log');
        var cfg = {
          owner: document.getElementById('gh-owner').value.trim(),
          repo: document.getElementById('gh-repo').value.trim(),
          branch: document.getElementById('gh-branch').value.trim(),
          token: document.getElementById('gh-token').value.trim(),
          rememberToken: document.getElementById('gh-remember-token').checked
        };

        showError('gh-publish-error', '');
        if (logEl) {
          logEl.hidden = false;
          logEl.textContent = '> Connecting to GitHub API...';
        }
        publishBtn.disabled = true;
        publishBtn.textContent = 'Publishing...';

        Store.publishToGitHub(state, cfg, function (statusLine) {
          if (logEl) logEl.textContent = '> ' + statusLine;
        })
          .then(function (result) {
            state = result.state;
            renderAllAdmin();
            var uploadedCount = result.uploadedFiles.length;
            var summary = uploadedCount
              ? 'Published ' + uploadedCount + ' file(s) + data/portfolio.json to GitHub!'
              : 'Published data/portfolio.json to GitHub!';
            UI.showToast(summary, 'success');
          })
          .catch(function (err) {
            if (logEl) logEl.hidden = true;
            showError('gh-publish-error', err.message || 'Could not publish to GitHub.');
            UI.showToast('Publish failed.', 'error');
          })
          .finally(function () {
            publishBtn.disabled = false;
            publishBtn.textContent = 'Publish Live to GitHub';
          });
      });
    }

    // Export data/portfolio.json
    document.getElementById('export-backup-btn').addEventListener('click', function () {
      var manifest = Store.buildPublishManifest(state);
      var blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'portfolio.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      UI.showToast('Downloaded portfolio.json — replace data/portfolio.json and push.', 'success');
    });

    // Sync from live data/portfolio.json
    var syncRepoBtn = document.getElementById('sync-repo-btn');
    if (syncRepoBtn) {
      syncRepoBtn.addEventListener('click', function () {
        UI.confirmAction({
          title: 'Sync from repository manifest?',
          message: 'This discards unpublished browser drafts and reloads the live data/portfolio.json file.',
          confirmLabel: 'Sync From Repo'
        }).then(function (ok) {
          if (!ok) return;
          Store.syncFromRepo()
            .then(function (nextState) {
              state = nextState;
              resetQuizForm();
              resetActivityForm();
              renderAllAdmin();
              UI.showToast('Synced with data/portfolio.json.', 'success');
            })
            .catch(function (err) {
              UI.showToast(err.message || 'Could not sync from repository.', 'error');
            });
        });
      });
    }

    // Import JSON
    document.getElementById('import-backup-file').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        Store.importBackupJson(ev.target.result)
          .then(function (nextState) {
            state = nextState;
            renderAllAdmin();
            UI.showToast('Portfolio backup restored.', 'success');
          })
          .catch(function (err) {
            UI.showToast(err.message || 'Invalid backup file.', 'error');
          })
          .finally(function () {
            event.target.value = '';
          });
      };
      reader.readAsText(file);
    });

    // Reset Sample Data
    document.getElementById('reset-defaults-btn').addEventListener('click', function () {
      UI.confirmAction({
        title: 'Reset to default sample data?',
        message: 'This replaces your profile, quizzes, activities, projects, major exams, and password with the repository defaults.',
        confirmLabel: 'Reset Portfolio'
      }).then(function (ok) {
        if (!ok) return;
        Store.resetToDefaults().then(function (nextState) {
          state = nextState;
          resetQuizForm();
          resetActivityForm();
          resetProjectForm();
          renderAllAdmin();
          UI.showToast('Default sample data restored.', 'success');
        });
      });
    });
  }

  /* ---------- Bootstrap ---------- */
  function init() {
    initPasswordToggles();

    adminSidebar = UI.initSidebarDrawer({
      toggleId: 'admin-sidebar-toggle',
      closeId: 'admin-sidebar-close',
      sidebarId: 'admin-mobile-sidebar',
      backdropId: 'admin-sidebar-backdrop'
    });

    bindEvents();

    Store.loadState().then(function (loaded) {
      state = loaded;
      showAuthView(Store.isAuthenticated());
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
