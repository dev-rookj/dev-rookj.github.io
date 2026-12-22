# Allocated Uploads Directory

Place files and cover images you want to publish permanently (for example, on GitHub Pages) in their corresponding subfolders:

- `uploads/profile/` — Student profile photo (e.g., `uploads/profile/avatar.jpg`)
- `uploads/quizzes/` — Quiz cover images (e.g., `uploads/quizzes/quiz-01.png`)
- `uploads/labs/` — Laboratory activity cover images (e.g., `uploads/labs/lab-01.png`)
- `uploads/projects/` — Project cover images and downloadable project files (e.g., `uploads/projects/project-01-cover.png`, `uploads/projects/project-01-report.pdf`)
- `uploads/exams/` — Major examination cover sheets for Midterms and Finals (e.g., `uploads/exams/midterms.jpg`, `uploads/exams/finals.jpg`)

## How to Use These Paths
1. Copy your image or document into the matching folder above.
2. In `admin_panel.html`, enter its relative path (for example, `uploads/projects/my-app.png`) or use the file uploader for immediate local browser preview.
3. Commit and push the `uploads/` folder alongside your site files when deploying to GitHub Pages.
