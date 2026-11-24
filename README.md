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

## End-of-week tests

Each lesson page can end with a test. When a student submits, their score shows right away and the marked worksheet is emailed to you (PDF + HTML attachments) and logged in a Google Sheet.

- One-time setup: follow `apps-script/setup-guide-zh.pdf` (Chinese, about 10 minutes). The script itself is `apps-script/Code.gs`.
- After deploying, paste the Web app URL into `assets/test-config.js`.
- To add a test to a new lesson page, copy the `<div id="test">` section and the four `<script>` lines at the bottom of `week-01-rhythm.html`, then change the questions in `window.TEST`.

## Starting a new course

Make a new folder under `courses/` (for example `courses/sight-reading/`), then copy the whole `{ id: ..., title: ..., lessons: [...] }` block in `assets/courses.js` and change the title, folder and week list.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home page: intro, recently added lessons, topics |
| `courses/index.html` | All courses with the week-by-week list |
| `about.html` | About and contact (edit the highlighted line) |
| `assets/courses.js` | **The only file you edit to add lessons** |
| `assets/site.css`, `assets/site.js` | Look and layout of the site |
| `courses/abrsm-theory/` | ABRSM theory lesson pages |
| `assets/test-config.js` | Where test results are sent (paste your Web app URL here) |
| `assets/test.js`, `assets/worksheet.js` | The test block and the worksheet layout |
| `apps-script/` | Google Apps Script code and the setup guide |
| `.nojekyll` | Tells GitHub to serve the files as they are |

---

## 中文简要说明

**上传新课件：**到 `courses/abrsm-theory/` 文件夹 → **Add file → Upload files** → 拖入 .html 文件 → **Commit changes**。然后编辑 `assets/courses.js`，在 `lessons` 列表里加一行（照上面的格式），再 **Commit changes**。大约一分钟后刷新网站就能看到。
