/* The player.
 *
 * Ported from mon_frere_film_first_cut: the same scene model, the same
 * drift, the same arrival of the full plate over the empty one, the same
 * controls. What changed is where the scenes come from - there, they were
 * written by hand; here, scenes.js builds them out of the bound book.
 */

import { loadBook, NoBook } from "./load.js";
import { buildBook, offlineBook, ledgerTable, clockTable } from "./bookpages.js";
import { scenesFrom, CLOSING_LINE } from "./scenes.js";

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const reduce = window.matchMedia
  && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MARKS = {
  composite: ["mark--composite", "composite"],
  imagining: ["mark--imagining", "an imagining"],
  estimate: ["mark--estimate", "estimate, not a quote"],
};

const DUR = 11000;
let SCENES = [], at = -1, playing = false, timer = null, lineTimer = null;

/* ---------------------------------------------------------------- build */
function sceneHtml(s) {
  if (s.kind === "title") {
    return `<section class="scene card">
      <p class="eyebrow">${esc(s.eyebrow || "")}</p>
      <h1>${esc(s.heading || "")}</h1>
      <p>${esc(s.body || "")}</p></section>`;
  }
  if (s.kind === "close") {
    return `<section class="scene card">
      <p class="q">${esc(CLOSING_LINE)}</p>
      <p>${esc(s.body || "")}</p></section>`;
  }
  if (s.still) {
    return `<section class="scene still">
      <h2>${esc(s.label)}</h2>${s.html || ""}</section>`;
  }
  const m = s.move || {};
  const style = `--s0:${m.from ?? 1};--s1:${m.to ?? 1.08};--ox:${m.ox || "50%"};--oy:${m.oy || "50%"}`;
  /* An empty plate shows first and the full one arrives over it. With no
     empty plate the scene is "solo" and the full one is simply there. */
  const solo = s.empty ? "" : " solo";
  return `<section class="scene${solo}" style="${esc(style)}">
    <div class="kb">
      ${s.empty ? `<img class="s" src="${esc(s.empty)}" alt="">` : ""}
      <img class="p" src="${esc(s.full)}" alt="${esc(s.alt || s.label || "")}">
    </div></section>`;
}

function render() {
  $("stage").innerHTML = SCENES.map(sceneHtml).join("");
  const dots = $("dots");
  dots.innerHTML = "";
  SCENES.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Scene ${i + 1} of ${SCENES.length}: ${s.label || "card"}`);
    b.addEventListener("click", () => { pause(); show(i); });
    dots.appendChild(b);
  });
  $("cap").hidden = false;
}

/* ----------------------------------------------------------------- play */
function show(i) {
  at = Math.max(0, Math.min(SCENES.length - 1, i));
  const nodes = [...$("stage").querySelectorAll(".scene")];
  nodes.forEach((n, k) => n.classList.toggle("on", k === at));
  [...$("dots").children].forEach((b, k) =>
    b.setAttribute("aria-current", String(k === at)));

  const s = SCENES[at];
  $("eyebrow").textContent = s.label || "";
  $("count").textContent = `${at + 1} / ${SCENES.length}`;

  /* The second line arrives a few seconds after the first. */
  clearTimeout(lineTimer);
  const [a, b] = s.lines || [];
  const l1 = $("l1"), l2 = $("l2");
  l1.textContent = a || ""; l2.textContent = b || "";
  l1.classList.remove("on"); l2.classList.remove("on");
  if (a) requestAnimationFrame(() => l1.classList.add("on"));
  if (b) {
    if (reduce) l2.classList.add("on");
    else lineTimer = setTimeout(() => l2.classList.add("on"), 3200);
  }

  $("marks").innerHTML = (s.marks || []).map((k) => {
    const m = MARKS[k];
    return m ? `<span class="mark ${m[0]}">${esc(m[1])}</span>` : "";
  }).join("");
}

function step(d) { pause(); show(at + d); }

function tick() {
  if (at >= SCENES.length - 1) { pause(); return; }
  show(at + 1);
  timer = setTimeout(tick, SCENES[at]?.dur || DUR);
}

function play() {
  /* Item 8: it does not start by itself, and with reduced motion set the
     person steps through by hand. */
  if (reduce) { step(1); return; }
  playing = true;
  $("play").textContent = "Pause";
  if (at >= SCENES.length - 1) show(0);
  timer = setTimeout(tick, SCENES[at]?.dur || DUR);
}

function pause() {
  playing = false;
  $("play").textContent = "Play";
  clearTimeout(timer);
}

$("play").addEventListener("click", () => (playing ? pause() : play()));
$("back").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea")) return;
  if (e.key === " ") { e.preventDefault(); playing ? pause() : play(); }
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});

/* ---------------------------------------------------------------- start */
function fail(title, note) {
  $("stage").innerHTML = `<p class="film__boot"><strong>${esc(title)}</strong><br>${esc(note)}</p>`;
  $("cap").hidden = true;
}

(async function boot() {
  const across = $("to-book");
  if (across) across.href = "book.html" + location.search;

  let book, payload;
  try {
    ({ book, payload } = await loadBook(params, { offlineBook }));
  } catch (e) {
    fail(e instanceof NoBook ? e.title : "The film could not be made.",
      e instanceof NoBook ? e.note : "Go back to the book and try again.");
    return;
  }

  /* This is the DONOR'S book. The team's scaffold is built by a different
     function that this file neither imports nor calls, which is how item 2
     is kept: there is no money page in the input at all. */
  const pages = buildBook(book, payload);
  const body = scenesFrom(pages, payload);

  if (!body.length) {
    fail("There is not enough of the story yet.", "Fill in a few more chapters and bind it again.");
    return;
  }

  /* The still cards carry the book's own tables, rendered by the book's own
     code so the film and the page cannot disagree. */
  for (const s of body) {
    if (s.kind === "ledger") s.html = ledgerTable(payload.pieces || []);
    if (s.kind === "clock") s.html = clockTable(payload);
  }

  SCENES = [
    { kind: "title", label: "", lines: [], marks: [],
      eyebrow: payload.film ? "An example book" : "A book from Scarce Swallowtail",
      heading: book.title || payload.title || "The project",
      body: book.cover_line || "", dur: 6500 },
    ...body,
    { kind: "close", label: "", lines: [], marks: [],
      body: "The people in it are composites, and the finished place is an imagining.",
      dur: 9000 },
  ];

  $("film-which").textContent = payload.film ? "The little film, for the example" : "The little film";
  if (reduce) $("foot").textContent =
    "Reduced motion is on, so nothing drifts and nothing plays by itself. Use Next and Back, or the arrow keys.";

  render();
  show(0);
})();
