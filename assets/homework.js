/* Weekly homework checklist.
   A lesson page needs: <div id="homework"></div> inside its "This week's homework" card,
   then a <script> that sets window.HOMEWORK, then this file.

   window.HOMEWORK = { course: "abrsm-theory", week: 1, groups: [
     { title: "Note & rest names and values", items: [
       { book: 1, ex: "1, 2", page: "2", note: "" } ] } ] }

   Ticks are saved in the student's own browser. With a student code, "Send my progress"
   adds a row to the teacher's Homework tab (through the same Apps Script as the quizzes).
   The send box appears only when that script says it accepts homework. */
{
const H = window.HOMEWORK, box = document.getElementById("homework");
if (H && box) {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const key = `hw:${H.course}:${H.week}`;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (_) {}
  const store = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {} };

  document.head.insertAdjacentHTML("beforeend", `<style>
  .hw-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:4px 0 6px}
  .hw-count{font-weight:700;font-size:15px}
  .hw-bar{flex:1 1 160px;max-width:280px;height:8px;border-radius:99px;background:color-mix(in srgb,var(--mute,#5d5d5a) 25%,transparent);overflow:hidden}
  .hw-bar i{display:block;height:100%;width:0;background:var(--red,#d23a26);transition:width .2s}
  .hw-reset{font:inherit;font-size:14px;min-height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--mute,#5d5d5a);background:transparent;color:inherit;cursor:pointer;margin-left:auto}
  .hw-group{margin-top:16px}
  .hw-group h3{font-size:16px;margin:0 0 6px}
  .hw-list{list-style:none;padding:0;margin:0;display:grid;gap:4px}
  .hw-list label{display:flex;align-items:center;gap:12px;min-height:44px;padding:6px 12px;border-radius:10px;background:var(--bg,#fff);cursor:pointer;font-size:16px}
  .hw-list input{width:20px;height:20px;flex:none;accent-color:var(--red,#d23a26)}
  .hw-list label:has(input:focus-visible){outline:3px solid var(--red,#d23a26);outline-offset:2px}
  .hw-list label:has(input:checked) .hw-what{text-decoration:line-through;opacity:.55}
  .hw-what b{font-weight:700}
  .hw-note{color:var(--mute,#5d5d5a);font-size:14px}
  .hw-send{margin-top:16px;padding-top:14px;border-top:1px solid color-mix(in srgb,var(--mute,#5d5d5a) 30%,transparent);display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px}
  .hw-send[hidden]{display:none}
  .hw-send label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:600}
  .hw-send input{font:inherit;font-size:16px;min-height:44px;width:11em;padding:0 10px;border-radius:8px;border:1px solid var(--mute,#5d5d5a);text-transform:uppercase}
  .hw-send button{font:inherit;font-size:16px;font-weight:600;min-height:44px;padding:0 16px;border-radius:8px;border:0;background:var(--red,#d23a26);color:#fff;cursor:pointer}
  .hw-send button:disabled{opacity:.6;cursor:default}
  .hw-msg{flex-basis:100%;margin:0;min-height:1.4em;font-weight:600}
  .hw-msg.ok{color:#1e8a4c}.hw-msg.no{color:var(--red,#d23a26)}
  @media (prefers-reduced-motion:reduce){.hw-bar i{transition:none}}
  </style>`);

  let n = 0;
  const labels = [];
  const groups = H.groups.map((g, gi) => `<div class="hw-group"><h3>${gi + 1}. ${esc(g.title)}</h3><ul class="hw-list">${
    g.items.map(it => { const id = `${it.book}-${it.page}-${it.ex}`; n++;
      labels.push({ id, label: `Book ${it.book} Ex. ${it.ex} p. ${it.page}` });
      return `<li><label><input type="checkbox" data-id="${esc(id)}"${saved[id] ? " checked" : ""}>
        <span class="hw-what"><b>Book ${esc(it.book)}</b> · Ex. ${esc(it.ex)} · p. ${esc(it.page)}${it.note ? ` <span class="hw-note">(${esc(it.note)})</span>` : ""}</span></label></li>`;
    }).join("")}</ul></div>`).join("");
  box.innerHTML = `<div class="hw-top"><span class="hw-count" aria-live="polite"></span><span class="hw-bar" aria-hidden="true"><i></i></span>
    <button type="button" class="hw-reset">Clear ticks</button></div>${groups}
    <p class="hw-note hw-tip" style="margin:10px 0 0">Tick each exercise when you finish it. Your ticks are saved on this device.</p>
    <form class="hw-send" hidden novalidate>
      <label>Your student code<input name="code" autocomplete="off" spellcheck="false" maxlength="12" autocapitalize="characters" placeholder="e.g. K7P-4QX"></label>
      <button type="submit">Send my progress to my teacher</button>
      <p class="hw-msg" role="status"></p>
    </form>`;

  const count = box.querySelector(".hw-count"), bar = box.querySelector(".hw-bar i");
  const update = () => {
    const done = box.querySelectorAll(".hw-list input:checked").length;
    count.textContent = done === n ? `All ${n} done!` : `${done} of ${n} done`;
    bar.style.width = (done / n * 100) + "%";
  };
  box.addEventListener("change", e => {
    const c = e.target.closest("input[data-id]"); if (!c) return;
    if (c.checked) saved[c.dataset.id] = 1; else delete saved[c.dataset.id];
    store(); update();
  });
  box.querySelector(".hw-reset").addEventListener("click", () => {
    saved = {}; store(); box.querySelectorAll(".hw-list input").forEach(c => c.checked = false); update();
  });
  update();

  /* sending progress to the teacher */
  const CFG = window.TEST_CONFIG || {}, form = box.querySelector(".hw-send");
  const msg = (t, cls = "") => { const m = form.querySelector(".hw-msg"); m.className = "hw-msg " + cls; m.textContent = t; };
  if (CFG.endpoint) {
    fetch(CFG.endpoint).then(r => r.json()).then(j => {
      if (!j || !(j.features || []).includes("homework")) return;
      form.hidden = false;
      box.querySelector(".hw-tip").textContent = "Tick each exercise when you finish it, then send your progress to your teacher. You can send again later.";
    }).catch(() => {});
  }
  const WHY = {
    code: "That student code was not recognised. Check it and try again.",
    inactive: "This student code is no longer active. Please ask your teacher.",
    course: "Your student code is not enrolled in this course. Please ask your teacher."
  };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const inp = form.elements.code, btn = form.querySelector("button"), code = inp.value.trim();
    if (!code) { msg("Please type your student code first. Your teacher gave it to you.", "no"); inp.focus(); return; }
    const items = labels.map(l => ({ label: l.label, done: !!saved[l.id] }));
    btn.disabled = true; msg("Sending…");
    try {
      const r = await fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ kind: "homework", course: H.course, week: H.week, code: code.slice(0, 30), items, website: "" }) });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.error || "error"), { known: WHY[j.error] });
      msg(`Sent as ${j.student} ✓  (${j.done} of ${j.total} done)`, "ok");
    } catch (err) {
      msg(err.known || "Could not send. Check your internet connection and try again.", "no");
    } finally { btn.disabled = false; }
  });
  /* the quiz on the same page asks for the same code: fill it in for the student */
  const q = document.getElementById("qname");
  if (q) q.addEventListener("change", () => { if (!form.elements.code.value) form.elements.code.value = q.value.trim(); });
}
}
