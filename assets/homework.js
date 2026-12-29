/* Weekly homework checklist.
   A lesson page needs: <div id="homework"></div> inside its "This week's homework" card,
   then a <script> that sets window.HOMEWORK, then this file.

   window.HOMEWORK = { course: "abrsm-theory", week: 1, groups: [
     { title: "Note & rest names and values", items: [
       { book: 1, ex: "1, 2", page: "2", note: "" } ] } ] }

   Ticks are saved only in the student's own browser (nothing is sent anywhere). */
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
  @media (prefers-reduced-motion:reduce){.hw-bar i{transition:none}}
  </style>`);

  let n = 0;
  const groups = H.groups.map((g, gi) => `<div class="hw-group"><h3>${gi + 1}. ${esc(g.title)}</h3><ul class="hw-list">${
    g.items.map(it => { const id = `${it.book}-${it.page}-${it.ex}`; n++;
      return `<li><label><input type="checkbox" data-id="${esc(id)}"${saved[id] ? " checked" : ""}>
        <span class="hw-what"><b>Book ${esc(it.book)}</b> · Ex. ${esc(it.ex)} · p. ${esc(it.page)}${it.note ? ` <span class="hw-note">(${esc(it.note)})</span>` : ""}</span></label></li>`;
    }).join("")}</ul></div>`).join("");
  box.innerHTML = `<div class="hw-top"><span class="hw-count" aria-live="polite"></span><span class="hw-bar" aria-hidden="true"><i></i></span>
    <button type="button" class="hw-reset">Clear ticks</button></div>${groups}
    <p class="hw-note" style="margin:10px 0 0">Tick each exercise when you finish it. Your ticks are saved on this device only.</p>`;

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
}
}
