# Allocated Uploads Directory (`dev-rookj.github.io`)

This folder stores permanent files published through GitHub Pages (`https://dev-rookj.github.io/`):

- `uploads/profile/` — Student profile photo (`uploads/profile/avatar.jpg`)
- `uploads/quizzes/` — Quiz cover images (`uploads/quizzes/quiz-01.png`)
- `uploads/activities/` — Class activity cover images (`uploads/activities/activity-01.png`)
- `uploads/labs/` — Laboratory activity cover images (`uploads/labs/lab-01.png`)
- `uploads/projects/` — Project cover images and downloadable deliverables (`uploads/projects/project-01.png`, `uploads/projects/report.pdf`)
- `uploads/exams/` — Major examination cover sheets (`uploads/exams/midterms.jpg`, `uploads/exams/finals.jpg`)

## Publishing Workflow for GitHub Pages
1. Copy your image or deliverable into its allocated `uploads/` subfolder.
2. Open `admin_panel.html` manually, reference the relative path (e.g., `uploads/activities/activity-01.png`), and save your updates.
3. Click **Export `data/portfolio.json`** in the **Publish** tab and overwrite `data/portfolio.json` in this repository.
4. Run `git add .`, `git commit -m "Update portfolio"`, and `git push` to publish live.
