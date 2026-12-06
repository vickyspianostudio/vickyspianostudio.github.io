# Vicky's Piano Studio

Interactive course materials, hosted with GitHub Pages at **https://vickyspianostudio.github.io**.

## How to add a new lesson page (all in the browser)

1. **Upload the page.** On GitHub, open the folder `courses/abrsm-theory/`, click **Add file → Upload files**, drag in the new `.html` file (for example `week-02-compound-time.html`), and click **Commit changes**.
2. **List it on the site.** Open `assets/courses.js`, click the ✏️ pencil icon, and add one entry to the `lessons` list:

   ```js
   { week: 2, file: "week-02-compound-time.html", date: "2026-12-01",
     summary: "One sentence about what students will learn.",
     tags: ["rhythm", "compound time"] },
   ```

   Click **Commit changes**.
3. **Wait about a minute** and refresh the site. The lesson shows on the Home page and the week becomes clickable on the Courses page.

## Weekly quizzes and emailed results

Every week ends with an 18-question quiz. When a student types their name and presses **Submit**, they see their score at once, and `assets/quiz-bridge.js` sends the result to a Google Apps Script (`apps-script/Code.gs`), which:

- adds a row (Submitted, Student, Score, Out of, Percent) to that course's spreadsheet, in that week's tab: **one spreadsheet per course, one tab per week**, every attempt kept;
- emails the marked worksheet (PDF + HTML attachments).

Students can also save their own worksheet as a PDF.

**Student codes and the roster.** Students type a personal code instead of their name (`askForCode: true` in `assets/test-config.js`). The script checks it against the private **"Quiz roster (private)"** spreadsheet in the teacher's Google Drive (columns: Code, Student name, Courses (a dropdown of course names), Active, Notes). Only an active code enrolled in that course is accepted, and the name in the results comes from the roster. Codes are filled in automatically when a student name is typed (clearing a Code cell issues a new one; `generateCodes` does the same by hand); set Active to `no` or delete the row when a student leaves. Codes and names are never stored in this repository.

**Settings: `config/settings.env`.** Who receives the emails (`RESULTS_EMAIL`), who can edit the spreadsheets (`SHARE_SHEETS_WITH`), whether to email at all (`EMAIL_WORKSHEETS`), and the time zone. The script reads this file from GitHub, so edits apply within about 10 minutes without redeploying. The spreadsheets themselves live in the Drive of the Google account that ran the script's setup. This repo is public: never put passwords or student data in that file.

- One-time setup: follow `apps-script/setup-guide-zh.pdf` (Chinese, about 10 minutes). The script itself is `apps-script/Code.gs`.
- After deploying, paste the Web app URL into `assets/test-config.js`.
- A new lesson page gets the same quiz emails if it uses the same quiz layout (`#qz`, `#qname`, `#qsubmit`, `#qres`) and has these lines just before `</body>` (change the week and title):

  ```html
  <script src="../../assets/test-config.js"></script>
  <script src="../../assets/worksheet.js"></script>
  <script>window.QUIZ_META={"course":"abrsm-theory","courseTitle":"ABRSM Music Theory Levels 1 to 5","week":17,"title":"..."};</script>
  <script src="../../assets/quiz-bridge.js"></script>
  ```

  and its quiz questions are exposed as `window.__QZ`.

## The courses

The Courses page lets students pick a course; each course has its own page at `courses/<course-id>/`.

| Course | Folder | Status |
| --- | --- | --- |
| ABRSM Music Theory Levels 1 to 5 | `courses/abrsm-theory/` | 16 weeks |
| CM Level 1 & 2 | `courses/cm-level-1-2/` | 16 weeks |
| CM Level 3 & 4 | `courses/cm-level-3-4/` | 16 weeks |
| CM Level 5 & 6 | `courses/cm-level-5-6/` | 16 weeks |
| CM Level 7 & 8 | `courses/cm-level-7-8/` | 16 weeks |
| CM Level 9 + Advanced | `courses/cm-level-9-advanced/` | 18 weeks |

**Filling in a CM course:** upload its lesson pages into its folder, then in `assets/courses.js` find that course and fill in `weeks` (the full outline, one title per week) and `lessons` (one entry per page that is ready, same format as the ABRSM lessons). Its page switches from "Coming soon" to the week list automatically.

**A brand-new course:** copy one of the CM folders (it only holds `index.html`), change `data-course="..."` in that file to the new id, and add a matching entry in `assets/courses.js`.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home page: intro, recently added lessons, topics |
| `courses/index.html` | Course picker |
| `courses/<course-id>/index.html` | One course's week-by-week list |
| `about.html` | About and contact (edit the highlighted line) |
| `assets/courses.js` | **The only file you edit to add lessons** |
| `assets/site.css`, `assets/site.js` | Look and layout of the site |
| `courses/abrsm-theory/` | ABRSM theory lesson pages |
| `assets/test-config.js` | Where quiz results are sent (paste your Web app URL here) |
| `assets/quiz-bridge.js`, `assets/worksheet.js` | Sends quiz results, and the worksheet layout |
| `apps-script/` | Google Apps Script code and the setup guide |
| `config/settings.env` | Where quiz results go (email, spreadsheet sharing) |
| `.nojekyll` | Tells GitHub to serve the files as they are |

---

## 中文简要说明

**上传新课件：**到 `courses/abrsm-theory/` 文件夹 → **Add file → Upload files** → 拖入 .html 文件 → **Commit changes**。然后编辑 `assets/courses.js`，在 `lessons` 列表里加一行（照上面的格式），再 **Commit changes**。大约一分钟后刷新网站就能看到。

## License

© 2026 Vicky's Piano Studio. **All rights reserved.** The course content may be viewed on the website for personal study, but may not be downloaded, copied, republished or adapted, free or paid, without written consent. See [LICENSE](LICENSE) and the site's [terms of use](https://vickyspianostudio.github.io/terms.html). Permission requests: vickyspianostudio@gmail.com.
