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

import { loadBook, NoBook, assemble, TICKS_KEY } from "./load.js";
import { buildBook, buildScaffold, offlineBook, pageHtml } from "./bookpages.js";

const params = new URLSearchParams(location.search);
/* book.html and scaffold.html share this module and differ only here. They
   are separate ROUTES so that a print of one can never pick up a page of the
   other. */
const VIEW = document.body.dataset.view === "scaffold" ? "scaffold" : "book";
const build = (b, p) => (VIEW === "scaffold" ? buildScaffold(b, p) : buildBook(b, p));


/* ------------------------------------------------------------- the deck */
let PAGES = [];
let PAYLOAD = {};
let at = 0;
let showAll = false;

function draw() {
  const deck = document.getElementById("deck");
  document.querySelector(".bk__nav").hidden = showAll;      // nothing to turn
  if (showAll) {
    deck.innerHTML = PAGES.map((p) => `<div class="page">${pageHtml(p, PAYLOAD)}</div>`).join("");
    wireTicks(deck);
    return;
  }
  const p = PAGES[at];
  deck.innerHTML = `<div class="page page--turning">${pageHtml(p, PAYLOAD)}</div>`;
  wireTicks(deck);
  document.getElementById("where").textContent = `${at + 1} of ${PAGES.length}`;
  document.getElementById("prev").disabled = at === 0;
  document.getElementById("next").disabled = at === PAGES.length - 1;
}

/* The scaffold's boxes tick, and stay ticked in this browser. Kept by the
   words of the line, under the book's title, so binding again keeps them. */
function wireTicks(deck) {
  const boxes = deck.querySelectorAll("input[data-tick]");
  if (!boxes.length) return;
  const book = PAYLOAD.title || PAYLOAD.project || "";
  let all = {};
  try { all = JSON.parse(localStorage.getItem(TICKS_KEY) || "{}") || {}; } catch {}
  const mine = new Set(all[book] || []);
  for (const b of boxes) {
    b.checked = mine.has(b.dataset.tick);
    b.addEventListener("change", () => {
      b.checked ? mine.add(b.dataset.tick) : mine.delete(b.dataset.tick);
      all[book] = [...mine];
      try { localStorage.setItem(TICKS_KEY, JSON.stringify(all)); } catch {}
    });
  }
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
  document.getElementById("all").textContent = "One page at a time";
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
/* The two routes are the same run, so the link between them carries the same
   query. Without this, clicking through to the scaffold loses the book id and
   the page has nothing to show. */
function linkAcross() {
  const a = document.getElementById(VIEW === "scaffold" ? "to-book" : "to-scaffold");
  if (a) a.href = (VIEW === "scaffold" ? "book.html" : "scaffold.html") + location.search;

  /* Item 1: every bound book plays as a film, and the link carries the same
     query so the film is of THIS book. */
  const f = document.getElementById("to-film-gen");
  if (f) f.href = "film.html" + location.search;
}

function fail(title, note, payload) {
  document.getElementById("boot-title").textContent = title;
  document.getElementById("boot-note").textContent = note;
  document.querySelector(".bk__nav").hidden = true;
  if (!payload) return;
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn"; b.textContent = "Try again"; b.style.alignSelf = "flex-start";
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      const { id } = await assemble(payload);
      location.search = `?id=${encodeURIComponent(id)}`;
    } catch (e) {
      document.getElementById("boot-note").textContent = e.body?.message || "That did not go through. Try again in a minute.";
      b.disabled = false;
    }
  });
  document.getElementById("boot-note").after(b);
}

/* Offline: build the narrative pages straight from the team's own passages,
   one page per chapter, captions split on sentences. No model, no invention,
   and the colophon says which build made it. */

async function boot() {
  linkAcross();
  try {
    const { book, payload } = await loadBook(params, { offlineBook });
    PAYLOAD = payload;
    const f = document.getElementById("to-film-gen");
    if (f && payload.filmPage) f.href = payload.filmPage;
    PAGES = build(book, payload);
    draw();
  } catch (e) {
    if (e instanceof NoBook) fail(e.title, e.note, e.retry);
    else fail("The book could not be opened.", "Go back to the interview and bind it again.");
  }
}

boot();
