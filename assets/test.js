/* Reusable end-of-week test.
   A lesson page needs: <div id="test"></div>, then these scripts in order:
   test-config.js, worksheet.js, a <script> that sets window.TEST, and test.js.

   window.TEST = { course, courseTitle, week, title, questions: [
     { prompt: "…", options: ["…","…"], answer: 0, explain: "…",
       visual: { type: "note", clef: "treble"|"bass", note: "E4" }   // optional stave
            or { type: "glyph", g: "𝅗𝅥", dot: true, tieTo: "𝅘𝅥𝅮", alt: "dotted minim" } } ] } */
{
const T = window.TEST, CFG = window.TEST_CONFIG || {}, box = document.getElementById("test");
if (T && box) {
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const css = `
.vt{background:var(--paper,#f6f5f2);border-radius:18px;padding:clamp(18px,3vw,32px)}
.vt h2{margin:0 0 .3em}
.vt-who{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px;margin:18px 0 8px}
.vt label.f{display:grid;gap:6px;font-weight:600;font-size:15px}
.vt input[type=text]{font:inherit;font-size:16px;min-height:46px;padding:0 14px;border-radius:10px;border:1.5px solid var(--line,#2a2a2a);background:var(--bg,#fff);color:var(--ink,#151515)}
.vt-q{border:0;margin:0;padding:20px 0;border-top:1px solid color-mix(in srgb,var(--mute,#5d5d5a) 35%,transparent)}
.vt-q legend{font-weight:700;font-size:17px;padding:0;margin-bottom:10px;display:flex;gap:10px}
.vt-q legend span{color:var(--red,#d23a26);min-width:1.6em}
.vt-vis{margin:0 0 12px}
.vt-vis svg{width:min(100%,280px);height:auto;display:block}
.vt-opts{display:flex;flex-wrap:wrap;gap:10px}
.vt-opts label{display:flex;align-items:center;gap:8px;min-height:46px;padding:0 16px;border-radius:10px;border:1.5px solid var(--line,#2a2a2a);background:var(--bg,#fff);cursor:pointer;font-size:16px}
.vt-opts input{width:18px;height:18px;accent-color:var(--red,#d23a26)}
.vt-opts label:has(input:checked){border-color:var(--red,#d23a26);background:var(--hi,#ffe1d9)}
.vt-opts label:has(input:focus-visible){outline:3px solid var(--red,#d23a26);outline-offset:2px}
.vt.done .vt-opts label{cursor:default}
.vt.done .vt-opts label.right:is(*,:has(input:checked)){border-color:#1e8a4c;background:color-mix(in srgb,#1e8a4c 16%,var(--bg,#fff));color:var(--ink,#151515)}
.vt.done .vt-opts label.wrong:is(*,:has(input:checked)){border-color:var(--red,#d23a26);background:var(--hi,#ffe1d9);text-decoration:line-through}
.vt-ex{margin:10px 0 0;font-size:15px}
.vt-ex b.ok{color:#1e8a4c}.vt-ex b.no{color:var(--red,#d23a26)}
.vt-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:18px}
.vt button{font:inherit;font-size:16px;font-weight:600;min-height:48px;padding:0 20px;border-radius:10px;border:1.5px solid var(--ink,#151515);background:var(--bg,#fff);color:var(--ink,#151515);cursor:pointer}
.vt button.main{background:var(--ink,#151515);color:var(--bg,#fff)}
.vt button:focus-visible{outline:3px solid var(--red,#d23a26);outline-offset:2px}
.vt button[disabled]{opacity:.5;cursor:default}
.vt-msg{font-weight:600;min-height:1.5em}
.vt-msg.no{color:var(--red,#d23a26)}.vt-msg.ok{color:#1e8a4c}
.vt-score{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;background:var(--bg,#fff);border-radius:14px;padding:16px 20px;margin-top:18px}
.vt-score b{font-family:"Noto Serif",Georgia,serif;font-size:clamp(34px,6vw,48px);color:var(--red,#d23a26);line-height:1}
.vt-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.vt .m{font-family:"Noto Music","Apple Symbols","Segoe UI Symbol",serif}`;
document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

/* --- small stave for note questions --- */
const L = "CDEFGAB", ORD = ["","1st","2nd","3rd","4th","5th"];
const dOf = n => (+n.slice(-1)) * 7 + L.indexOf(n[0]);
const BOT = { treble: 30, bass: 18 };
function where(clef, note) {
  const k = dOf(note) - BOT[clef], st = `${clef} stave`;
  if (k >= 0 && k <= 8) return k % 2 === 0 ? `on the ${ORD[k/2+1]} line of the ${st}` : `in the ${ORD[(k+1)/2]} space of the ${st}`;
  if (k === -1) return `in the space just below the ${st}`;
  if (k === 9) return `in the space just above the ${st}`;
  if (k < 0) return k % 2 === 0 ? `on ledger line ${-k/2} below the ${st}` : `below ledger line ${(-k-1)/2} under the ${st}`;
  return (k - 8) % 2 === 0 ? `on ledger line ${(k-8)/2} above the ${st}` : `above ledger line ${(k-9)/2} over the ${st}`;
}
function staveSVG(clef, note) {
  const yb = 78, sp = 10, b = BOT[clef], d = dOf(note), y = yb - (d - b) * sp / 2, x = 170;
  let s = "";
  for (let i = 0; i < 5; i++) s += `<line x1="10" x2="270" y1="${yb - i*sp}" y2="${yb - i*sp}" stroke="currentColor" stroke-width="1.2"/>`;
  s += clef === "treble" ? `<text class="m" x="14" y="${yb - 10 + 10}" font-size="58" fill="currentColor">𝄞</text>`
                         : `<text class="m" x="16" y="${yb - 30 + 14}" font-size="40" fill="currentColor">𝄢</text>`;
  for (let l = b - 2; l >= d; l -= 2) s += `<line x1="${x-15}" x2="${x+15}" y1="${yb-(l-b)*sp/2}" y2="${yb-(l-b)*sp/2}" stroke="currentColor" stroke-width="1.4"/>`;
  for (let l = b + 10; l <= d; l += 2) s += `<line x1="${x-15}" x2="${x+15}" y1="${yb-(l-b)*sp/2}" y2="${yb-(l-b)*sp/2}" stroke="currentColor" stroke-width="1.4"/>`;
  s += `<ellipse cx="${x}" cy="${y}" rx="7.4" ry="5.3" transform="rotate(-20 ${x} ${y})" fill="currentColor"/>`;
  return `<svg viewBox="0 0 280 110" role="img" aria-label="A note ${esc(where(clef, note))}">${s}</svg>`;
}
function glyphSVG(v) {
  let s = `<text class="m" x="40" y="78" font-size="56" fill="currentColor">${v.g}</text>`;
  if (v.dot) s += `<circle cx="80" cy="70" r="4" fill="currentColor"/>`;
  if (v.tieTo) s += `<text class="m" x="110" y="78" font-size="56" fill="currentColor">${v.tieTo}</text><path d="M54 88 Q88 106 122 88" fill="none" stroke="currentColor" stroke-width="3"/>`;
  return `<svg viewBox="0 0 220 110" role="img" aria-label="${esc(v.alt || "")}">${s}</svg>`;
}
const visHTML = v => !v ? "" : `<div class="vt-vis">${v.type === "note" ? staveSVG(v.clef, v.note) : glyphSVG(v)}</div>`;
const qText = q => !q.visual ? q.prompt
  : q.visual.type === "note" ? `${q.prompt} (note ${where(q.visual.clef, q.visual.note)})`
  : `${q.prompt} (${q.visual.alt})`;

/* --- render --- */
const N = T.questions.length;
box.innerHTML = `<form class="vt" novalidate>
  <h2>Week ${T.week} test</h2>
  <p style="margin:0">${N} questions. Your score appears as soon as you submit, and your worksheet is sent to your teacher.</p>
  <div class="vt-who">
    <label class="f">Your name<input type="text" name="student" autocomplete="name" maxlength="60" required></label>
    ${CFG.askForCode ? `<label class="f">Student code<input type="text" name="code" autocomplete="off" maxlength="30" required></label>` : ""}
  </div>
  <div class="vt-hp" aria-hidden="true"><label>Leave empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  ${T.questions.map((q, i) => `<fieldset class="vt-q" data-i="${i}">
    <legend><span>${i + 1}.</span>${esc(q.prompt)}</legend>${visHTML(q.visual)}
    <div class="vt-opts">${q.options.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join("")}</div>
  </fieldset>`).join("")}
  <div class="vt-bar"><button type="submit" class="main">Submit answers</button><span class="vt-msg" role="status"></span></div>
  <div class="vt-result" hidden></div>
</form>`;

const form = box.querySelector("form"), msg = box.querySelector(".vt-msg"), result = box.querySelector(".vt-result");
let warned = false, payload = null, sheet = "";
const say = (t, cls = "") => { msg.className = "vt-msg " + cls; msg.textContent = t; };

form.addEventListener("submit", e => {
  e.preventDefault();
  if (form.classList.contains("done")) return;
  const student = form.student.value.trim(), code = form.code ? form.code.value.trim() : "";
  if (!student) { say("Please type your name first.", "no"); form.student.focus(); return; }
  if (CFG.askForCode && !code) { say("Please type your student code.", "no"); form.code.focus(); return; }
  const picks = T.questions.map((q, i) => { const r = form.querySelector(`input[name=q${i}]:checked`); return r ? +r.value : null; });
  const blank = picks.filter(p => p === null).length;
  if (blank && !warned) { warned = true; say(`${blank} question${blank > 1 ? "s are" : " is"} not answered. Click Submit again to hand in anyway.`, "no"); return; }

  /* grade and lock */
  let score = 0;
  const answers = T.questions.map((q, i) => {
    const ok = picks[i] === q.answer; if (ok) score++;
    const fs = form.querySelector(`.vt-q[data-i="${i}"]`);
    fs.querySelectorAll("label").forEach((lab, j) => { if (j === q.answer) lab.classList.add("right"); else if (j === picks[i]) lab.classList.add("wrong"); });
    fs.insertAdjacentHTML("beforeend", `<p class="vt-ex"><b class="${ok ? "ok" : "no"}">${ok ? "Correct." : picks[i] === null ? "Not answered." : "Not quite."}</b> ${esc(q.explain || "")}</p>`);
    return { n: i + 1, question: qText(q), given: picks[i] === null ? "" : q.options[picks[i]], correct: q.options[q.answer], ok };
  });
  form.querySelectorAll("input").forEach(x => x.disabled = true);
  form.classList.add("done");
  form.querySelector("button[type=submit]").hidden = true;

  const when = new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  payload = { v: 1, studio: CFG.studio || "", course: T.course, courseTitle: T.courseTitle, week: T.week, title: T.title,
              student, code, score, total: N, when, answers, page: location.href, website: form.website.value };
  sheet = worksheetHTML(payload);
  const pct = Math.round(score / N * 100);
  result.hidden = false;
  result.innerHTML = `<div class="vt-score"><b>${score} / ${N}</b><span>${pct}% · ${pct >= 80 ? "Great work!" : pct >= 60 ? "Good effort. Check the red answers above." : "Look back over this week's page, then try the practice again."}</span></div>
    <div class="vt-bar"><button type="button" data-act="pdf">Save as PDF</button><button type="button" data-act="html">Download worksheet</button>
    <button type="button" data-act="retry" hidden>Try sending again</button></div>`;
  send();
});

async function send() {
  const retry = result.querySelector("[data-act=retry]");
  if (!CFG.endpoint) { say("Score saved on this page. (Sending to your teacher is not set up yet.)"); return; }
  say("Sending your worksheet to your teacher…"); retry.hidden = true;
  try {
    const r = await fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error === "code" ? "That student code was not recognised." : (j.error || "error"));
    say("Sent to your teacher ✓", "ok");
  } catch (err) {
    say(err.message.startsWith("That student") ? err.message : "Could not send. Check your internet connection and try again.", "no");
    retry.hidden = false;
  }
}

result.addEventListener("click", e => {
  const act = e.target.closest("button")?.dataset.act; if (!act) return;
  if (act === "retry") return send();
  const name = `${payload.student.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "student"}-week-${T.week}-test`;
  if (act === "html") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([sheet], { type: "text/html" })); a.download = name + ".html";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  if (act === "pdf") {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    f.srcdoc = sheet.replace(/<title>.*?<\/title>/, `<title>${esc(name)}</title>`);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(() => f.remove(), 60000); };
    document.body.appendChild(f);
  }
});
}
}
