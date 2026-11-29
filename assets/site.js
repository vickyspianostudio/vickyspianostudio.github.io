{
const root = document.body.dataset.root || "";
const page = document.body.dataset.page;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const S = window.SITE, C = window.COURSES || [];
const fmt = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {year:"numeric", month:"short", day:"numeric"});
const pad = n => String(n).padStart(2, "0");

/* sidebar */
const nav = [["home","index.html","Home"],["courses","courses/index.html","Courses"],["about","about.html","About"]];
document.getElementById("side").innerHTML = `
  <div class="avatar" aria-hidden="true">${esc(S.initial)}</div>
  <div class="who"><h1><a href="${root}index.html">${esc(S.name)}</a></h1></div>
  <p>${esc(S.tagline)}</p>
  <nav class="nav" aria-label="Main">${nav.map(([id,href,label]) =>
    `<a href="${root}${href}"${id===page?' aria-current="page"':''}>${label}</a>`).join("")}</nav>
  <div class="foot">© 2026 ${esc(S.name)}. All rights reserved.<br><a href="${root}terms.html">Terms of use</a> · <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></div>`;

const main = document.querySelector("main");
if (main) main.insertAdjacentHTML("beforeend", `<footer class="pfoot">© 2026 ${esc(S.name)}. All rights reserved. <a href="${root}terms.html">Terms of use</a> · <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></footer>`);

/* all lessons, flat */
const all = C.flatMap(c => c.lessons.map(l => ({...l, course:c, title:c.weeks[l.week-1], href:root + c.folder + l.file})));
const postHTML = l => `<a class="post" href="${esc(l.href)}">
  <h3>Week ${l.week}: ${esc(l.title)}</h3>
  <p>${esc(l.summary)}</p>
  <div class="meta"><span>${fmt(l.date)}</span><span>${esc(l.course.title)}</span>${l.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div></a>`;

const recent = document.getElementById("recent");
if (recent) {
  const list = [...all].sort((a,b) => b.date.localeCompare(a.date) || b.week - a.week);
  recent.innerHTML = list.length ? list.map(postHTML).join("") : `<p class="empty">No lessons yet.</p>`;
}
const tagBox = document.getElementById("tags");
if (tagBox) {
  const tags = [...new Set(all.flatMap(l => l.tags))].sort();
  tagBox.innerHTML = tags.map(t => `<span class="tag">${esc(t)}</span>`).join("");
}
const courseBox = document.getElementById("courses");
if (courseBox) {
  courseBox.innerHTML = C.map(c => {
    const done = new Map(c.lessons.map(l => [l.week, l]));
    return `<section class="course" id="${esc(c.id)}">
      <h3>${esc(c.title)}</h3><p class="lead" style="margin:0">${esc(c.summary)}</p>
      <div class="bar" role="img" aria-label="${done.size} of ${c.weeks.length} weeks ready"><i style="width:${done.size/c.weeks.length*100}%"></i></div>
      <p class="meta" style="margin:6px 0 0">${done.size} of ${c.weeks.length} weeks ready</p>
      <ol class="weeks">${c.weeks.map((w,i) => {
        const l = done.get(i+1), inner = `<span class="wk">Week ${pad(i+1)}</span><span>${esc(w)}</span>`;
        return l ? `<li><a href="${esc(root + c.folder + l.file)}">${inner}<span class="st">Open →</span></a></li>`
                 : `<li><div class="it">${inner}<span class="st">Coming soon</span></div></li>`;
      }).join("")}</ol></section>`;
  }).join("");
}
}
