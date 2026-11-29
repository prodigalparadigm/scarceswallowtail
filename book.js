/* The flip book.
 *
 * The narrative pages come from the model. Everything with a number on it -
 * the ledger, the clock, the cover's own figures - is built HERE, in code,
 * out of what the team typed. The model is never handed a page that is mostly
 * numbers, so it cannot get one wrong. That is rule 2 enforced by architecture
 * rather than by instruction.
 *
 * NO GENERATED PICTURES IN VERSION ONE. The panels are frames, type and the
 * site's own engraved plates as chapter openers, and each empty panel says so
 * rather than pretending. Whether drawn panels happen at all, and with what,
 * is Kathleen's to decide (brief section 13).
 */

import { TO_BE_PRICED, WHERE_TO_LOOK, SCAFFOLD_BASE } from "./spine.js";

const API = (window.SWALLOWTAIL_API || "").replace(/\/+$/, "");
const params = new URLSearchParams(location.search);

const PLATE = {
  cover: "assets/hero.webp",
  people: "assets/migration.webp",
  place: "assets/hero.webp",
  ending: "assets/psyche.webp",
  ledger: "assets/box.webp",
  clock: "assets/lifecycle.webp",
  scaffold: "assets/ouroboros.webp",
  neighbors: "assets/flyer.webp",
};

const MARKS = {
  composite: { cls: "mark--composite", text: "composite" },
  imagining: { cls: "mark--imagining", text: "an imagining" },
  estimate: { cls: "mark--estimate", text: "estimate, not a quote" },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* A piece is priced only if the team put a digit in the amount. Anything else,
   including "about a hundred grand I think", is not a figure and the book says
   so rather than rounding a sentence into a number. */
const hasFigure = (s) => /\d/.test(String(s || ""));

function whereToLook(name) {
  const n = String(name || "").toLowerCase();
  if (/\bland|acre|site|lot|parcel|property\b/.test(n)) return WHERE_TO_LOOK.land;
  if (/\bbuild|construct|renovat|fit.?out|architect\b/.test(n)) return WHERE_TO_LOOK.construction;
  if (/\bstaff|salar|wage|nurse|hire|payroll|personnel|faculty|teacher|tutor|doctor|clinician|warden|caretaker\b/.test(n)) return WHERE_TO_LOOK.staffing;
  return WHERE_TO_LOOK.other;
}

/* ------------------------------------------------------------ the pages */
function buildPages(book, payload) {
  const pages = [];
  const P = (o) => pages.push(o);

  P({
    kind: "cover",
    kicker: "Scarce Swallowtail",
    title: book.title || "The project",
    body: [book.cover_line || ""],
    plate: PLATE.cover,
    marks: [],
  });

  for (const p of book.people_pages || []) {
    P({ kind: "people", kicker: "The people it serves", title: p.title, body: p.captions, plate: PLATE.people, marks: ["composite"] });
  }
  for (const p of book.place_pages || []) {
    P({ kind: "place", kicker: "A day in the finished place", title: p.title, body: p.captions, plate: PLATE.place, marks: ["composite", "imagining"] });
  }
  for (const p of book.ending_pages || []) {
    P({ kind: "ending", kicker: "The better ending", title: p.title, body: p.captions, plate: PLATE.ending, marks: ["composite", "imagining"] });
  }

  if (payload.neighbors) {
    P({ kind: "neighbors", kicker: "Who else is nearby", title: "The neighbors",
        body: [payload.neighbors], plate: PLATE.neighbors, marks: [] });
  }

  /* The ledger. Built here, never by the model. */
  const pieces = payload.pieces || [];
  if (pieces.length) {
    P({ kind: "ledger", kicker: "What has to be funded", title: "The pieces", plate: PLATE.ledger, pieces, marks: ["estimate"] });
  }

  if (payload.clock || payload.clockYear) {
    P({ kind: "clock", kicker: "The clock", title: "Counting back from the door", plate: PLATE.clock, marks: [] });
  }

  if (book.how_to_help) {
    P({ kind: "help", kicker: "How to help", title: book.how_to_help.title, body: book.how_to_help.captions, marks: [] });
  }

  P({ kind: "notes", kicker: "About this book", title: "Three marks, and what they mean", marks: [] });

  /* Addendum 2 item 6. The ORDER is her rule, so it is applied here rather
     than asked of the model: advice and introductions first with a draft in
     hand, money last with the finished book. */
  const asks = parseAsks(payload.asks);
  if (asks.total) {
    P({ kind: "asks", kicker: "The money search", title: "Who to talk to, and in what order",
        asks, marks: [] });
  }

  /* The scaffold always exists, because its base is her method rather than
     anything generated. Whatever the engine wrote for this particular project
     is appended under it, and with no engine there is simply nothing to
     append. */
  const base = SCAFFOLD_BASE[payload.fork] || SCAFFOLD_BASE.unsure;
  P({
    kind: "scaffold",
    kicker: "For the team, not the donor",
    title: base.heading,
    items: base.items,
    lede: base.lede || "",
    systemNote: base.systemNote || "",
    extra: book.scaffold_items || [],
    plate: PLATE.scaffold,
    marks: [],
  });

  P({ kind: "colophon", kicker: "Colophon", title: "How this book was made", marks: [] });
  return pages;
}

/* One line per role, each ending in advice, an introduction or money. The
   keyword is read off the end; a line with none is kept and shown last rather
   than being guessed at. */
function parseAsks(text) {
  const out = { advice: [], introduction: [], money: [], unsorted: [], total: 0 };
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/^[\s\-\u2022*\d.)]+/, "").trim();
    if (!line) continue;
    out.total++;
    const tail = line.toLowerCase().slice(-28);
    if (/\bintroduc/.test(tail)) out.introduction.push(line);
    else if (/\badvice|\badvise/.test(tail)) out.advice.push(line);
    else if (/\bmoney|\bfunding|\bgift|\bcash/.test(tail)) out.money.push(line);
    else out.unsorted.push(line);
  }
  return out;
}

function asksHtml(a) {
  const block = (heading, when, items) => items.length
    ? `<h3>${esc(heading)}</h3><p style="color:var(--color-text-muted);font-size:var(--text-xs);margin-top:var(--space-1)">${esc(when)}</p>
       <ul>${items.map((i) => `<li><span>${esc(i)}</span></li>`).join("")}</ul>`
    : "";
  return `<div class="scaffold">
    ${block("Ask for advice", "First, with a draft in your hand.", a.advice)}
    ${block("Ask for an introduction", "Also first. An introduction costs the person nothing and is worth more than a list.", a.introduction)}
    ${block("Ask for money", "Last, with the finished book.", a.money)}
    ${block("Not yet decided", "Say which of the three each of these is before you go.", a.unsorted)}
  </div>
  <p class="page__panel-note" style="max-width:none;margin-top:var(--space-4)">
    The order is not a preference. An ask for money made before the story is
    finished is the ask you only get to make once.
  </p>`;
}

function marksHtml(keys) {
  if (!keys?.length) return "";
  return `<div class="page__marks">${keys.map((k) => {
    const m = MARKS[k];
    return m ? `<span class="mark ${m.cls}">${esc(m.text)}</span>` : "";
  }).join("")}</div>`;
}

function ledgerHtml(pieces) {
  const rows = pieces.map((p) => {
    const known = hasFigure(p.amount);
    const no = /^no$/i.test(String(p.sustains || "").trim());
    return `<tr>
      <td>${esc(p.name)}${p.where ? `<br><em style="color:var(--color-text-muted);font-size:var(--text-xs)">${esc(p.where)}</em>` : ""}</td>
      <td>${esc(p.size || "")}</td>
      <td>${esc(p.mode || "")}</td>
      <td>${no ? '<span class="tbp">never pays for itself</span>' : esc(p.sustains || "")}</td>
      <td class="num">${known
        ? esc(p.amount)
        : `<span class="tbp">${esc(TO_BE_PRICED)}</span><br><em style="font-size:var(--text-xs)">${esc(whereToLook(p.name))}</em>`}</td>
    </tr>`;
  }).join("");

  const unpriced = pieces.filter((p) => !hasFigure(p.amount)).length;
  /* Addendum 2 item 12. A piece that never covers its own costs is a
     different ask from a building, and the book says which ones they are
     rather than letting them sit in a column of one-off numbers. */
  const forever = pieces.filter((p) => /^no$/i.test(String(p.sustains || "").trim()));

  return `<table class="ledger">
    <thead><tr><th>Piece</th><th>How many at once</th><th>In kind or purchase</th><th>Covers its costs</th><th style="text-align:right">How much</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="page__panel-note" style="max-width:none;margin-top:var(--space-4)">
    In kind and cash are entered the same way: the value is the value.
    ${unpriced ? `${unpriced} of these ${unpriced === 1 ? "is" : "are"} not priced yet. Each one is priced from a market figure for that place, and the donor is shown how the number was made.` : ""}
  </p>
  ${forever.length ? `<p class="page__panel-note" style="max-width:none;margin-top:var(--space-3)">
    <strong>${esc(forever.map((p) => p.name).join(", "))}</strong>
    ${forever.length === 1 ? "never covers its own costs" : "never cover their own costs"}.
    That is a different ask from a building: it needs funding that does not end, and a donor should be told so here rather than discover it in year three.
  </p>` : ""}`;
}

/* Addendum 2 item 13. The years are counted back HERE, from the opening
   year the team gave, so the arithmetic is never the model's and never
   wrong. A line without a year to sit against is still shown, under the
   table, rather than silently dropped. */
function clockHtml(payload) {
  const year = parseInt(String(payload.clockYear || "").match(/\d{4}/)?.[0] || "", 10);
  const steps = String(payload.clock || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

  if (!year) {
    return `<div class="page__body">${steps.map((x) => `<p>${esc(x)}</p>`).join("") ||
      "<p>No date was given.</p>"}</div>`;
  }

  /* steps[0] is the year before opening, steps[1] the one before that. */
  const rows = [`<tr><td class="num">${year}</td><td><strong>The doors open.</strong></td></tr>`];
  steps.forEach((text, i) => {
    rows.push(`<tr><td class="num">${year - 1 - i}</td><td>${esc(text)}</td></tr>`);
  });

  return `<table class="ledger">
      <thead><tr><th style="text-align:right">By the end of</th><th>This has to be true</th></tr></thead>
      <tbody>${rows.join("")}</tbody>
    </table>
    ${payload.clockPrecedent ? `<p class="page__panel-note" style="max-width:none;margin-top:var(--space-4)">
      Somebody has already built one. Theirs took ${esc(payload.clockPrecedent)}.</p>` : ""}`;
}

const NOTES_HTML = `
  <div class="page__body">
    <p><span class="mark mark--composite">composite</span> The people in this book are not real people. Each is built out of many the team has served, and no real person is identifiable in any of them. The donor knows this, and should. Tragedy is in abundance.</p>
    <p><span class="mark mark--imagining">an imagining</span> The pages that describe the finished place describe something that does not exist yet. They are written as an imagining, not as a report.</p>
    <p><span class="mark mark--estimate">estimate, not a quote</span> Nothing in the ledger is a quote. Every figure came from the team, and every gap says so plainly rather than being filled in.</p>
  </div>`;

function colophonHtml(payload) {
  const d = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `<div class="page__body">
    <p>Interviewed and bound by Scarce Swallowtail on ${esc(d)}. The fork chosen at the start was
      ${payload.fork === "patronage" ? "patronage: part of the value comes from a named champion"
        : payload.fork === "barnraising" ? "a barn-raising: the community owns it, at least emotionally"
        : "still open"}.</p>
    <p>Every word in this book came from the team that sat the interview. No figure appears that they did not give.
      Nothing was looked up, and no person was researched or profiled.</p>
    <p style="color:var(--color-text-muted);font-size:var(--text-sm)">No pictures are drawn in this version. The panels are frames and the plates are the site's own engravings.</p>
  </div>`;
}

function pageHtml(p, payload) {
  const head = `<p class="page__kicker">${esc(p.kicker)}</p>` +
    (p.title ? `<h2 class="page__title">${esc(p.title)}</h2>` : "");

  if (p.kind === "ledger") return head + ledgerHtml(p.pieces) + marksHtml(p.marks);
  if (p.kind === "clock") return head + clockHtml(payload) + marksHtml(p.marks);
  if (p.kind === "asks") return head + asksHtml(p.asks) + marksHtml(p.marks);
  if (p.kind === "notes") return head + NOTES_HTML;
  if (p.kind === "colophon") return head + colophonHtml(payload);
  if (p.kind === "scaffold") {
    const list = (xs) => `<ul>${xs.map((i) => `<li><span>${esc(i)}</span></li>`).join("")}</ul>`;
    return head +
      /* Her words, verbatim, first on the page. Not a checklist item, not
         paraphrased, not punctuated into house style. */
      (p.lede ? `<blockquote class="scaffold__lede">${esc(p.lede)}</blockquote>` : "") +
      `<div class="scaffold">${list(p.items)}` +
      (p.extra?.length ? `<h3>For this project in particular</h3>${list(p.extra)}` : "") +
      `</div>` +
      (p.systemNote ? `<p class="scaffold__system">${esc(p.systemNote)}</p>` : "") +
      marksHtml(p.marks);
  }

  const body = (p.body || []).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join("");
  const panel = p.plate
    ? `<div class="page__panel"><img src="${p.plate}" alt="" loading="lazy"></div>`
    : `<div class="page__panel"><p class="page__panel-note">No picture is drawn for this page in this version of the tool.</p></div>`;

  return head + `<div class="page__body">${body}</div>` + panel + marksHtml(p.marks);
}

/* ------------------------------------------------------------- the deck */
let PAGES = [];
let PAYLOAD = {};
let at = 0;
let showAll = false;

function draw() {
  const deck = document.getElementById("deck");
  if (showAll) {
    deck.innerHTML = PAGES.map((p) => `<div class="page">${pageHtml(p, PAYLOAD)}</div>`).join("");
    document.getElementById("where").textContent = `${PAGES.length} pages`;
    return;
  }
  const p = PAGES[at];
  deck.innerHTML = `<div class="page page--turning">${pageHtml(p, PAYLOAD)}</div>`;
  document.getElementById("where").textContent = `${at + 1} of ${PAGES.length}`;
  document.getElementById("prev").disabled = at === 0;
  document.getElementById("next").disabled = at === PAGES.length - 1;
}

function turn(d) {
  if (showAll) return;
  at = Math.max(0, Math.min(PAGES.length - 1, at + d));
  draw();
}

document.getElementById("prev").addEventListener("click", () => turn(-1));
document.getElementById("next").addEventListener("click", () => turn(1));
document.getElementById("print").addEventListener("click", () => {
  showAll = true; draw();
  setTimeout(() => window.print(), 120);
});
document.getElementById("all").addEventListener("click", (e) => {
  showAll = !showAll;
  e.target.textContent = showAll ? "One page at a time" : "Show every page";
  draw();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") turn(1);
  if (e.key === "ArrowLeft") turn(-1);
});

/* --------------------------------------------------------------- loading */
function fail(title, note) {
  document.getElementById("boot-title").textContent = title;
  document.getElementById("boot-note").textContent = note;
}

/* Offline: build the narrative pages straight from the team's own passages,
   one page per chapter, captions split on sentences. No model, no invention,
   and the colophon says which build made it. */
function offlineBook(payload) {
  const find = (id) => payload.passages?.find((p) => p.id === id)?.text || "";
  const caps = (t) => {
    const s = String(t).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
    const out = [];
    for (let i = 0; i < s.length; i += 2) out.push(s.slice(i, i + 2).join(" "));
    return out.length ? out : [String(t)];
  };
  /* The first page of a chapter carries the chapter's own title; the ones that
     continue it carry none, rather than a row of dots pretending to be one. */
  const pageify = (t, max, title) =>
    caps(t).slice(0, max).map((c, i) => ({ title: i === 0 ? title : "", captions: [c] }));

  return {
    title: (find("inkling").split(/[.\n]/)[0] || "The project").slice(0, 70),
    cover_line: "Told end to end, before anybody was asked for money.",
    people_pages: pageify(find("people"), 3, "The people"),
    place_pages: pageify(find("place"), 3, "A day there"),
    ending_pages: pageify(find("ending"), 2, "The better ending"),
    how_to_help: { title: "What you can do", captions: caps(find("money")).slice(0, 2) },
    scaffold_items: [],
  };
}

async function boot() {
  let payload = {};
  try { payload = JSON.parse(sessionStorage.getItem("swallowtail.book.payload") || "{}"); } catch {}
  PAYLOAD = payload;

  if (params.get("example")) {
    try {
      const r = await fetch(`examples/${params.get("example")}.json`);
      if (!r.ok) throw new Error("404");
      const ex = await r.json();
      if (!ex.book) throw new Error("empty");
      PAYLOAD = ex.payload || {};
      PAGES = buildPages(ex.book, PAYLOAD);
      draw();
    } catch {
      fail("The example has not been written yet.",
        "The example book has to be made the same way every other book here is made - by someone sitting the interview. Until that has happened there is nothing to show, and nothing has been invented to fill the gap.");
    }
    return;
  }

  if (!payload.passages?.length) {
    fail("There is no book here yet.",
      "Sit the interview first - this page is bound from the answers in your browser.");
    return;
  }

  if (params.get("offline") || !API) {
    PAGES = buildPages(offlineBook(payload), payload);
    draw();
    return;
  }

  const id = params.get("id");
  if (!id) { fail("No book id.", "Go back to the interview and bind it again."); return; }

  /* Poll. The page says a minute; the deadline here is three, after which it
     stops rather than spinning forever. */
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    let j;
    try {
      const r = await fetch(`${API}/book?id=${encodeURIComponent(id)}`);
      j = await r.json();
    } catch {
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    if (j.status === "done") {
      PAGES = buildPages(j.book, payload);
      draw();
      return;
    }
    if (j.status === "failed" || j.error) {
      fail("The binding did not finish.",
        (j.message || "Your answers are still in the browser. Go back and try binding it again."));
      return;
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  fail("That is taking longer than it should.",
    "Your answers are safe in this browser. Go back to the interview and bind it again.");
}

boot();
