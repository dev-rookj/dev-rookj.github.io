/* ==========================================================================
   Student Panel Controller (admin_panel.html)
   Password authentication gate, Profile editor, Change Password,
   Quizzes CRUD, Laboratory Activities CRUD, and Fixed Major Exams Manager.
   ========================================================================== */

(function () {
  'use strict';

  var Store = window.PortfolioStore;
  var UI = window.PortfolioUI;

  var ADMIN_TABS = ['profile', 'quizzes', 'activities', 'labs', 'projects', 'exams', 'security'];
  var state = null;
  var adminSidebar = null;
  var editingQuizId = null;
  var editingActivityId = null;
  var editingLabId = null;
  var editingProjectId = null;
  var dragContext = null;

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
      box.innerHTML = '<img src="' + UI.escapeHtml(src.trim()) + '" alt="Selected cover preview">';
    } else {
      box.innerHTML = '<span>' + UI.escapeHtml(emptyLabel || 'No image selected') + '</span>';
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

  /* ---------- Password Show/Hide Toggles ---------- */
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

  /* ---------- Admin Tab Switching ---------- */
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

  /* ---------- Render Admin Panels ---------- */
  function renderProfileForm() {
    document.getElementById('profile-name').value = state.profile.name || '';
    document.getElementById('profile-description').value = state.profile.description || '';
    document.getElementById('profile-photo-url').value = state.profile.photo || '';
    renderPreview('profile-photo-preview', state.profile.photo, 'No photo');
  }

  function renderCollectionList(kind) {
    var list = kind === 'quizzes'
      ? state.quizzes
      : (kind === 'activities'
        ? (state.activities || [])
        : (kind === 'labs' ? state.labs : (state.projects || [])));
    var containerId = kind === 'quizzes'
      ? 'admin-quizzes-list'
      : (kind === 'activities'
        ? 'admin-activities-list'
        : (kind === 'labs' ? 'admin-labs-list' : 'admin-projects-list'));
    var countId = kind === 'quizzes'
      ? 'admin-quizzes-count'
      : (kind === 'activities'
        ? 'admin-activities-count'
        : (kind === 'labs' ? 'admin-labs-count' : 'admin-projects-count'));
    var editingId = kind === 'quizzes'
      ? editingQuizId
      : (kind === 'activities'
        ? editingActivityId
        : (kind === 'labs' ? editingLabId : editingProjectId));
    var datePrefix = kind === 'quizzes'
      ? 'Taken'
      : (kind === 'labs' ? 'Submitted' : 'Completed');
    var noun = kind === 'quizzes'
      ? (list.length === 1 ? 'quiz' : 'quizzes')
      : (kind === 'projects'
        ? (list.length === 1 ? 'project' : 'projects')
        : (list.length === 1 ? 'activity' : 'activities'));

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
            (item.image
              ? '<img src="' + UI.escapeHtml(item.image) + '" alt="' + UI.escapeHtml(item.title) + '" draggable="false">'
              : '<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:var(--text-xs);">No image</div>') +
          '</div>' +
          '<div class="admin-item-body">' +
            '<h3 class="admin-item-title">' + UI.escapeHtml(item.title) + '</h3>' +
            '<p class="admin-item-date tabular-nums">' + datePrefix + ': ' + UI.escapeHtml(UI.formatDate(item.date)) + '</p>' +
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
  }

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

  function renderAllAdmin() {
    renderProfileForm();
    renderCollectionList('quizzes');
    renderCollectionList('activities');
    renderCollectionList('labs');
    renderCollectionList('projects');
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

  /* ---------- Activity Form Helpers ---------- */
  function resetActivityForm() {
    editingActivityId = null;
    document.getElementById('activity-id').value = '';
    document.getElementById('activity-title').value = '';
    document.getElementById('activity-date').value = '';
    document.getElementById('activity-image-url').value = '';
    document.getElementById('activity-form-title').textContent = 'Add New Activity';
    document.getElementById('activity-submit-btn').textContent = 'Create Activity';
    document.getElementById('activity-cancel-edit').hidden = true;
    renderPreview('activity-image-preview', '', 'No cover selected');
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
    document.getElementById('activity-image-url').value = found.image;
    document.getElementById('activity-form-title').textContent = 'Edit Activity';
    document.getElementById('activity-submit-btn').textContent = 'Save Activity Changes';
    document.getElementById('activity-cancel-edit').hidden = false;
    renderPreview('activity-image-preview', found.image, 'No cover selected');
    showError('activity-error', '');
    renderCollectionList('activities');
    document.getElementById('activity-title').focus();
  }

  /* ---------- Lab Form Helpers ---------- */
  function resetLabForm() {
    editingLabId = null;
    document.getElementById('lab-id').value = '';
    document.getElementById('lab-title').value = '';
    document.getElementById('lab-date').value = '';
    document.getElementById('lab-image-url').value = '';
    document.getElementById('lab-form-title').textContent = 'Add Laboratory Activity';
    document.getElementById('lab-submit-btn').textContent = 'Create Activity';
    document.getElementById('lab-cancel-edit').hidden = true;
    renderPreview('lab-image-preview', '', 'No cover selected');
    showError('lab-error', '');
    renderCollectionList('labs');
  }

  function startLabEdit(id) {
    var found = state.labs.find(function (item) { return item.id === id; });
    if (!found) return;
    editingLabId = found.id;
    document.getElementById('lab-id').value = found.id;
    document.getElementById('lab-title').value = found.title;
    document.getElementById('lab-date').value = found.date;
    document.getElementById('lab-image-url').value = found.image;
    document.getElementById('lab-form-title').textContent = 'Edit Laboratory Activity';
    document.getElementById('lab-submit-btn').textContent = 'Save Activity Changes';
    document.getElementById('lab-cancel-edit').hidden = false;
    renderPreview('lab-image-preview', found.image, 'No cover selected');
    showError('lab-error', '');
    renderCollectionList('labs');
    document.getElementById('lab-title').focus();
  }

  /* ---------- Project Form Helpers ---------- */
  function resetProjectForm() {
    editingProjectId = null;
    document.getElementById('project-id').value = '';
    document.getElementById('project-title').value = '';
    document.getElementById('project-description').value = '';
    document.getElementById('project-date').value = '';
    document.getElementById('project-image-url').value = '';
    document.getElementById('project-file-url').value = '';
    document.getElementById('project-form-title').textContent = 'Add New Project';
    document.getElementById('project-submit-btn').textContent = 'Create Project';
    document.getElementById('project-cancel-edit').hidden = true;
    renderPreview('project-image-preview', '', 'No cover selected');
    showError('project-error', '');
    renderCollectionList('projects');
  }

  function startProjectEdit(id) {
    var found = (state.projects || []).find(function (item) { return item.id === id; });
    if (!found) return;
    editingProjectId = found.id;
    document.getElementById('project-id').value = found.id;
    document.getElementById('project-title').value = found.title;
    document.getElementById('project-description').value = found.description || '';
    document.getElementById('project-date').value = found.date;
    document.getElementById('project-image-url').value = found.image;
    document.getElementById('project-file-url').value = found.fileUrl || '';
    document.getElementById('project-form-title').textContent = 'Edit Project';
    document.getElementById('project-submit-btn').textContent = 'Save Project Changes';
    document.getElementById('project-cancel-edit').hidden = false;
    renderPreview('project-image-preview', found.image, 'No cover selected');
    showError('project-error', '');
    renderCollectionList('projects');
    document.getElementById('project-title').focus();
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

  /* ---------- Bind Forms & Actions ---------- */
  function bindEvents() {
    // Login submit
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

    // Admin navigation tabs & CRUD / sort button actions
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

      var editQuiz = event.target.closest('[data-edit-quizzes]');
      if (editQuiz) {
        startQuizEdit(editQuiz.getAttribute('data-edit-quizzes'));
        return;
      }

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
      if (editActivity) {
        startActivityEdit(editActivity.getAttribute('data-edit-activities'));
        return;
      }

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
        return;
      }

      var editLab = event.target.closest('[data-edit-labs]');
      if (editLab) {
        startLabEdit(editLab.getAttribute('data-edit-labs'));
        return;
      }

      var delLab = event.target.closest('[data-delete-labs]');
      if (delLab) {
        var lId = delLab.getAttribute('data-delete-labs');
        UI.confirmAction({
          title: 'Delete laboratory activity?',
          message: 'This laboratory activity will be permanently removed from your portfolio.',
          confirmLabel: 'Delete Activity'
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteLab(lId).then(function (nextState) {
            state = nextState;
            if (editingLabId === lId) resetLabForm();
            else renderCollectionList('labs');
            UI.showToast('Laboratory activity deleted.', 'success');
          });
        });
        return;
      }

      var editProject = event.target.closest('[data-edit-projects]');
      if (editProject) {
        startProjectEdit(editProject.getAttribute('data-edit-projects'));
        return;
      }

      var delProject = event.target.closest('[data-delete-projects]');
      if (delProject) {
        var pId = delProject.getAttribute('data-delete-projects');
        UI.confirmAction({
          title: 'Delete project?',
          message: 'This project entry will be permanently removed from your portfolio.',
          confirmLabel: 'Delete Project'
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteProject(pId).then(function (nextState) {
            state = nextState;
            if (editingProjectId === pId) resetProjectForm();
            else renderCollectionList('projects');
            UI.showToast('Project deleted.', 'success');
          });
        });
      }
    });

    // Drag-and-drop manual sorting across collection grids
    function clearDragMarkers() {
      document.querySelectorAll('.admin-item-card.is-dragging, .admin-item-card.is-drag-over').forEach(function (el) {
        el.classList.remove('is-dragging', 'is-drag-over');
      });
    }

    document.addEventListener('dragstart', function (event) {
      var card = event.target.closest('.admin-item-card[data-sort-kind]');
      if (!card) return;
      if (event.target.closest('button, input, textarea, a')) {
        event.preventDefault();
        return;
      }
      dragContext = {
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
      var card = event.target.closest('.admin-item-card[data-sort-kind]');
      if (!card || card.getAttribute('data-sort-kind') !== dragContext.kind) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.admin-item-card.is-drag-over').forEach(function (el) {
        if (el !== card) el.classList.remove('is-drag-over');
      });
      if (Number(card.getAttribute('data-sort-index')) !== dragContext.fromIndex) {
        card.classList.add('is-drag-over');
      }
    });

    document.addEventListener('dragleave', function (event) {
      var card = event.target.closest('.admin-item-card[data-sort-kind]');
      if (card && !card.contains(event.relatedTarget)) {
        card.classList.remove('is-drag-over');
      }
    });

    document.addEventListener('drop', function (event) {
      if (!dragContext) return;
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
    });

    document.addEventListener('dragend', function () {
      dragContext = null;
      clearDragMarkers();
    });

    // Profile image uploads & clear
    bindImageUpload('profile-photo-file', 'profile-photo-url', 'profile-photo-preview', 'No photo');
    document.getElementById('profile-photo-clear').addEventListener('click', function () {
      document.getElementById('profile-photo-url').value = '';
      renderPreview('profile-photo-preview', '', 'No photo');
    });

    // Save Profile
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

    // Quiz Form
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

    // Activity Form
    bindImageUpload('activity-image-file', 'activity-image-url', 'activity-image-preview', 'No cover selected');
    document.getElementById('activity-cancel-edit').addEventListener('click', resetActivityForm);
    document.getElementById('activity-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var id = document.getElementById('activity-id').value.trim();
      var title = document.getElementById('activity-title').value.trim();
      var date = document.getElementById('activity-date').value.trim();
      var image = document.getElementById('activity-image-url').value.trim();

      if (!title || !date || !image) {
        showError('activity-error', 'Please provide an activity title, date completed, and cover image.');
        return;
      }
      showError('activity-error', '');
      Store.upsertActivity({ id: id || undefined, title: title, date: date, image: image })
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

    // Lab Activity Form
    bindImageUpload('lab-image-file', 'lab-image-url', 'lab-image-preview', 'No cover selected');
    document.getElementById('lab-cancel-edit').addEventListener('click', resetLabForm);
    document.getElementById('lab-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var id = document.getElementById('lab-id').value.trim();
      var title = document.getElementById('lab-title').value.trim();
      var date = document.getElementById('lab-date').value.trim();
      var image = document.getElementById('lab-image-url').value.trim();

      if (!title || !date || !image) {
        showError('lab-error', 'Please provide an activity title, date of submission, and cover image.');
        return;
      }
      showError('lab-error', '');
      Store.upsertLab({ id: id || undefined, title: title, date: date, image: image })
        .then(function (nextState) {
          state = nextState;
          var wasEdit = Boolean(id);
          resetLabForm();
          UI.showToast(wasEdit ? 'Laboratory activity updated.' : 'Laboratory activity created.', 'success');
        })
        .catch(function (err) {
          showError('lab-error', err.message || 'Could not save laboratory activity.');
        });
    });

    // Project Form
    bindImageUpload('project-image-file', 'project-image-url', 'project-image-preview', 'No cover selected');
    document.getElementById('project-cancel-edit').addEventListener('click', resetProjectForm);
    document.getElementById('project-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var id = document.getElementById('project-id').value.trim();
      var title = document.getElementById('project-title').value.trim();
      var description = document.getElementById('project-description').value.trim();
      var date = document.getElementById('project-date').value.trim();
      var image = document.getElementById('project-image-url').value.trim();
      var fileUrl = document.getElementById('project-file-url').value.trim();

      if (!title || !date || !image) {
        showError('project-error', 'Please provide a project title, date completed, and cover image.');
        return;
      }
      showError('project-error', '');
      Store.upsertProject({
        id: id || undefined,
        title: title,
        description: description,
        date: date,
        image: image,
        fileUrl: fileUrl
      })
        .then(function (nextState) {
          state = nextState;
          var wasEdit = Boolean(id);
          resetProjectForm();
          UI.showToast(wasEdit ? 'Project updated.' : 'Project added to portfolio.', 'success');
        })
        .catch(function (err) {
          showError('project-error', err.message || 'Could not save project.');
        });
    });

    // Major Examinations (Midterms & Finals)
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

    // Direct Publish to GitHub Pages (Contents API)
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
              ? 'Published ' + uploadedCount + ' image(s) + data/portfolio.json to GitHub!'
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

    // Export GitHub Pages data/portfolio.json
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
              resetLabForm();
              resetProjectForm();
              renderAllAdmin();
              UI.showToast('Synced with data/portfolio.json.', 'success');
            })
            .catch(function (err) {
              UI.showToast(err.message || 'Could not sync from repository.', 'error');
            });
        });
      });
    }

    // Import Backup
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
        message: 'This replaces your profile, quizzes, laboratory activities, projects, major exams, and password with the original sample values.',
        confirmLabel: 'Reset Portfolio'
      }).then(function (ok) {
        if (!ok) return;
        Store.resetToDefaults().then(function (nextState) {
          state = nextState;
          resetQuizForm();
          resetLabForm();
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
