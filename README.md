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

Every week ends with an 18-question quiz. When a student types their name and presses **Submit**, they see their score at once, and `assets/quiz-bridge.js` emails you the marked worksheet (PDF + HTML attachments) and logs it in a Google Sheet. Students can also save their own worksheet as a PDF.

- One-time setup: follow `apps-script/setup-guide-zh.pdf` (Chinese, about 10 minutes). The script itself is `apps-script/Code.gs`.
- After deploying, paste the Web app URL into `assets/test-config.js`.
- A new lesson page gets the same quiz emails if it uses the same quiz layout (`#qz`, `#qname`, `#qsubmit`, `#qres`) and has these lines just before `</body>` (change the week and title):

  ```html
  <script src="../../assets/test-config.js"></script>
  <script src="../../assets/worksheet.js"></script>
  <script>window.QUIZ_META={"course":"abrsm-theory","courseTitle":"ABRSM Music Theory · Grades 1–5","week":17,"title":"..."};</script>
  <script src="../../assets/quiz-bridge.js"></script>
  ```

  and its quiz questions are exposed as `window.__QZ`.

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
| `assets/test-config.js` | Where quiz results are sent (paste your Web app URL here) |
| `assets/quiz-bridge.js`, `assets/worksheet.js` | Sends quiz results, and the worksheet layout |
| `apps-script/` | Google Apps Script code and the setup guide |
| `.nojekyll` | Tells GitHub to serve the files as they are |

---

## 中文简要说明

**上传新课件：**到 `courses/abrsm-theory/` 文件夹 → **Add file → Upload files** → 拖入 .html 文件 → **Commit changes**。然后编辑 `assets/courses.js`，在 `lessons` 列表里加一行（照上面的格式），再 **Commit changes**。大约一分钟后刷新网站就能看到。

## License

© 2026 Vicky's Piano Studio. **All rights reserved.** The course content may be viewed on the website for personal study, but may not be downloaded, copied, republished or adapted, free or paid, without written consent. See [LICENSE](LICENSE) and the site's [terms of use](https://vickyspianostudio.github.io/terms.html). Permission requests: vickyspianostudio@gmail.com.
