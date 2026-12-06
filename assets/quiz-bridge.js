/* Connects each week's quiz to the teacher's email.
   Works with the quiz already on every lesson page (#qz, #qname, #qsubmit, #qres).
   When a student submits: their name (or, with askForCode, their student code)
   is required, the marked worksheet is sent
   to the Google Apps Script in test-config.js, and they get "Save as PDF" and
   "Download worksheet" buttons.
   Needs, loaded before it: test-config.js, worksheet.js, window.QUIZ_META,
   and the page's quiz questions exposed as window.__QZ. */
{
const CFG = window.TEST_CONFIG || {}, M = window.QUIZ_META || {};
const $ = id => document.getElementById(id);
const list = $("qz"), sub = $("qsubmit"), res = $("qres"), nameIn = $("qname"), warn = $("qwarn"), reset = $("qreset");
if (list && sub && res && nameIn) {
  document.head.insertAdjacentHTML("beforeend", `<style>
  .qb{margin-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .qb-msg{flex-basis:100%;font-weight:600;min-height:1.5em;margin:0}
  .qb-msg.ok{color:#1e8a4c}.qb-msg.no{color:var(--red,#d23a26)}
  </style>`);

  const GLYPH = { "𝅜": "breve", "𝅝": "semibreve", "𝅗𝅥": "minim", "𝅘𝅥": "crotchet", "𝅘𝅥𝅮": "quaver", "𝅘𝅥𝅯": "semiquaver",
    "𝅘𝅥𝅰": "demisemiquaver", "𝄺": "breve rest", "𝄻": "semibreve rest", "𝄼": "minim rest", "𝄽": "crotchet rest",
    "𝄾": "quaver rest", "𝄿": "semiquaver rest", "𝅀": "demisemiquaver rest", "𝄴": "common time sign", "𝄵": "cut time sign",
    "𝄞": "treble clef", "𝄢": "bass clef", "𝄡": "C clef" };
  const plain = s => { const d = document.createElement("div"); d.innerHTML = String(s ?? ""); return d.textContent.replace(/\s+/g, " ").trim(); };
  const figText = f => {
    if (!f) return "";
    if (typeof f === "object") {
      const notes = (f.notes || []).map(n => n.p || n.lab).filter(Boolean).join(", ");
      return ` (shown: ${f.clef || "treble"} clef${notes ? ", " + notes : ""})`;
    }
    return ` (shown: ${GLYPH[f] || plain(f)})`;
  };
  const done = () => !res.hidden && !!list.querySelector("button[disabled]");
  let attempt = 0, sentFor = -1, payload = null, sheet = "", stashed = null;

  /* student-code mode: the name box becomes a code box; the teacher's roster supplies the name */
  const USE_CODE = !!CFG.askForCode;
  if (USE_CODE) {
    const lab = nameIn.closest("label");
    const txt = lab && [...lab.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (txt) txt.textContent = "Your student code ";
    Object.assign(nameIn, { placeholder: "e.g. K7P-4QX", autocomplete: "off", spellcheck: false, maxLength: 12 });
    nameIn.setAttribute("autocapitalize", "characters");
    nameIn.setAttribute("aria-label", "Your student code");
  }

  /* name is required before the page's own Submit runs */
  document.addEventListener("click", e => {
    if (!e.target.closest || !e.target.closest("#qsubmit") || done()) return;
    if (!nameIn.value.trim()) {
      e.stopImmediatePropagation(); e.preventDefault();
      if (warn) warn.textContent = USE_CODE ? "Please type your student code first. Your teacher gave it to you."
                                            : "Please type your name first, so your teacher knows whose worksheet it is.";
      nameIn.focus(); nameIn.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    /* keep the code out of the page's own greeting ("K7P-4QX, you scored…"); put it back right after */
    if (USE_CODE) { stashed = nameIn.value; nameIn.value = ""; }
  }, true);

  /* runs after the page's own Submit has marked the quiz */
  sub.addEventListener("click", () => {
    if (stashed !== null) { nameIn.value = stashed; stashed = null; }
    if (!done() || sentFor === attempt) return;
    sentFor = attempt;
    const QZ = window.__QZ || [];
    const items = [...list.children];
    let score = 0;
    const answers = QZ.map((q, i) => {
      const li = items[i], picked = li && li.querySelector('button[aria-pressed="true"]');
      const gi = picked ? +picked.dataset.o : -1, ok = gi === q[3];
      if (ok) score++;
      return { n: i + 1, question: plain(q[0]) + figText(q[1]), given: gi >= 0 ? plain(q[2][gi]) : "", correct: plain(q[2][q[3]]), ok };
    });
    payload = { v: 1, studio: CFG.studio || "", course: M.course, courseTitle: M.courseTitle, week: M.week, title: M.title,
      student: USE_CODE ? "" : nameIn.value.trim().slice(0, 60), code: USE_CODE ? nameIn.value.trim().slice(0, 30) : "",
      score, total: QZ.length,
      when: new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }),
      answers, page: location.href, website: "" };
    sheet = worksheetHTML(payload);
    res.insertAdjacentHTML("beforeend", `<div class="qb"><p class="qb-msg" role="status"></p>
      <button type="button" data-qb="pdf">Save as PDF</button><button type="button" data-qb="html">Download worksheet</button>
      <button type="button" data-qb="retry" hidden>Try sending again</button></div>`);
    send();
  });

  if (reset) reset.addEventListener("click", () => { attempt++; res.querySelectorAll(".qb").forEach(x => x.remove()); });

  const say = (t, cls = "") => { const m = res.querySelector(".qb-msg"); if (m) { m.className = "qb-msg " + cls; m.textContent = t; } };
  async function send() {
    const retry = res.querySelector('[data-qb="retry"]');
    if (!CFG.endpoint) { say("Your teacher has not switched on emailed results yet. You can still save your worksheet below."); return; }
    if (USE_CODE) payload.code = nameIn.value.trim().slice(0, 30);   // a corrected code is used on retry
    say("Sending your worksheet to your teacher…"); if (retry) retry.hidden = true;
    const WHY = {
      code: "That student code was not recognised. Check it, correct it in the box above, then press Try sending again.",
      inactive: "This student code is no longer active. Please ask your teacher.",
      course: "Your student code is not enrolled in this course. Please ask your teacher."
    };
    try {
      const r = await fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!j.ok) { const e = new Error(j.error || "error"); e.known = WHY[j.error]; throw e; }
      if (j.student) { payload.student = j.student; sheet = worksheetHTML(payload); }
      say(j.student ? `Sent as ${j.student} ✓` : "Sent to your teacher ✓", "ok");
    } catch (err) {
      say(err.known || "Could not send. Check your internet connection and press Try sending again.", "no");
      if (retry) retry.hidden = false;
    }
  }

  res.addEventListener("click", e => {
    const act = e.target.closest && e.target.closest("[data-qb]")?.dataset.qb; if (!act || !payload) return;
    if (act === "retry") return send();
    const who = payload.student || payload.code;
    const name = `${who.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "student"}-week-${payload.week}-quiz`;
    if (act === "html") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([sheet], { type: "text/html" })); a.download = name + ".html";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    if (act === "pdf") {
      const f = document.createElement("iframe");
      f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      f.srcdoc = sheet.replace(/<title>.*?<\/title>/, `<title>${name}</title>`);
      f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(() => f.remove(), 60000); };
      document.body.appendChild(f);
    }
  });
}
}
