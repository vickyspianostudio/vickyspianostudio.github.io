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
const courseURL = c => root + c.folder + "index.html";
const ready = c => c.lessons.length > 0;

/* course picker: Home and Courses pages */
const picker = document.getElementById("picker");
if (picker) {
  const G = window.GROUPS || [{ id: undefined, title: "" }];
  picker.innerHTML = G.map(g => {
    const list = C.filter(c => c.group === g.id);
    if (!list.length) return "";
    return `<section class="grp"><h4>${esc(g.title)}</h4>${g.note ? `<p class="note">${esc(g.note)}</p>` : ""}
      <div class="cards">${list.map(c => `<a class="card${ready(c) ? "" : " soon"}" href="${esc(courseURL(c))}">
        <span class="badge">${esc(c.group || "")}</span>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.summary)}</p>
        <span class="go">${ready(c) ? `${c.lessons.length} of ${c.weeks.length} weeks ready · Start →` : "Coming soon"}</span>
      </a>`).join("")}</div></section>`;
  }).join("");
}

/* one course: courses/<id>/index.html */
const courseBox = document.getElementById("course");
if (courseBox) {
  const c = C.find(x => x.id === document.body.dataset.course);
  if (!c) { courseBox.innerHTML = `<p class="empty">Course not found. <a href="${root}courses/index.html">See all courses</a>.</p>`; }
  else {
    document.title = `${c.title} · ${S.name}`;
    const done = new Map(c.lessons.map(l => [l.week, l]));
    const head = `<p class="crumb"><a href="${root}courses/index.html">← All courses</a></p>
      <span class="badge">${esc(c.group || "")}</span><h2>${esc(c.title)}</h2><p class="lead">${esc(c.summary)}</p>`;
    if (!c.weeks.length) {
      courseBox.innerHTML = head + `<div class="course"><h3>Coming soon</h3>
        <p style="margin:0">The lessons for this course are being prepared. Check back soon, or ask your teacher when it will open.</p></div>`;
    } else {
      courseBox.innerHTML = head + `<section class="course">
      <div class="bar" role="img" aria-label="${done.size} of ${c.weeks.length} weeks ready"><i style="width:${done.size/c.weeks.length*100}%"></i></div>
      <p class="meta" style="margin:6px 0 0">${done.size} of ${c.weeks.length} weeks ready</p>
      <ol class="weeks">${c.weeks.map((w,i) => {
        const l = done.get(i+1), inner = `<span class="wk">Week ${pad(i+1)}</span><span>${esc(w)}</span>`;
        return l ? `<li><a href="${esc(root + c.folder + l.file)}">${inner}<span class="st">Open →</span></a></li>`
                 : `<li><div class="it">${inner}<span class="st">Coming soon</span></div></li>`;
      }).join("")}</ol></section>`;
    }
  }
}
}
