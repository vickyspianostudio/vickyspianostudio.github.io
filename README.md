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
| `.nojekyll` | Tells GitHub to serve the files as they are |

---

## 中文简要说明

**上传新课件：**到 `courses/abrsm-theory/` 文件夹 → **Add file → Upload files** → 拖入 .html 文件 → **Commit changes**。然后编辑 `assets/courses.js`，在 `lessons` 列表里加一行（照上面的格式），再 **Commit changes**。大约一分钟后刷新网站就能看到。
