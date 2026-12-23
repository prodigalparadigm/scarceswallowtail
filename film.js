/* The player.
 *
 * Ported from mon_frere_film_first_cut: the same scene model, the same
 * drift, the same arrival of the full plate over the empty one, the same
 * controls. What changed is where the scenes come from - there, they were
 * written by hand; here, scenes.js builds them out of the bound book.
 */

import { loadBook, NoBook } from "./load.js";
import { buildBook, bookTitle, offlineBook } from "./bookpages.js";
import { scenesFrom, CLOSING_LINE, shotOf, moveOf, durFor, longEnough } from "./scenes.js";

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

/* One clock. `off` is how far into the scene we are, and while it plays the
   place is read from the time it started. The time bar, the drift and the
   music all follow it, so a place on the bar always looks the same. */
let off = 0, t0 = 0, END = 0, starts = [];
const lengthOf = (i) => SCENES[i]?.dur || DUR;
const into = () => Math.min(lengthOf(at), playing ? performance.now() - t0 : off);
const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

function drawBar() {
  if (at < 0) return;
  const T = Math.min(END, starts[at] + into());
  $("scrub").value = T;
  $("scrub").style.setProperty("--at", `${100 * T / END}%`);
  $("scrub").setAttribute("aria-valuetext", `${mmss(T)}, ${$("shot").options[at]?.text || ""}`);
  $("count").textContent = `${mmss(T)} / ${mmss(END)}`;
}
function barLoop() { if (playing) { drawBar(); requestAnimationFrame(barLoop); } }

/* The scene's own movement, put where the clock is. Transitions are left
   alone: they belong to the change of scene. */
function moveTo(ms) {
  const el = $("stage").querySelectorAll(".scene")[at];
  for (const a of el?.getAnimations?.({ subtree: true }) || []) {
    if (!a.animationName) continue;
    a.currentTime = ms;
    playing ? a.play() : a.pause();
  }
}
function seek(T) {
  let i = SCENES.length - 1;
  while (i && starts[i] > T) i--;
  show(i, Math.max(0, T - starts[i]));
}

/* ---------------------------------------------------------------- score
 *
 * Erik Satie, Gymnopedie No. 1, public domain. It behaves like a score and
 * not like a widget: it NEVER starts by itself, only a Play press starts it,
 * and stepping through by hand stays silent. One pass outlasts the film, so
 * there is no loop; the fade carries the end card.
 *
 * Every volume write is wrapped because iOS ignores them and throws on some
 * versions, and play() returns a promise that rejects when the browser has
 * not seen a gesture yet. A silent film is a disappointment; a thrown error
 * in the middle of the player is a broken one.
 */
const score = $("score");
let fadeTimer = null;

function scoreGo(reset) {
  if (!score) return;
  try {
    clearInterval(fadeTimer);
    if (reset) score.currentTime = 0;
    try { score.volume = 0.45; } catch (e) {}
    const pr = score.play();
    if (pr && pr.catch) pr.catch(() => {});
  } catch (e) {}
}

function scorePause() {
  if (!score) return;
  clearInterval(fadeTimer);
  try { score.pause(); } catch (e) {}
}

function scoreFadeOut() {
  if (!score || score.paused) return;
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    let v = Math.max(0, (score.volume || 0) - 0.015);
    try { score.volume = v; } catch (e) { v = 0; }
    if (v <= 0) { clearInterval(fadeTimer); try { score.pause(); } catch (e) {} }
  }, 140);
}

/* --------------------------------------------------------------- record
 *
 * There is no encoder here and no upload. The page simply gets out of its own
 * way - everything that is not the film is hidden, the film is framed 16:9 on
 * a dark ground, it plays once - and the person captures it with the recorder
 * their own machine already has. That is why this needs no engine and no
 * server, and why it can ship before stage 2 exists.
 */
let recording = false, motionOk = false, recTimer = null, idleTimer = null;

const WORDS = ["", "one", "two", "three", "four", "five",
               "six", "seven", "eight", "nine", "ten"];
/* Seconds land on a multiple of five, so these are all of them. */
const SECONDS = { 5: "five", 10: "ten", 15: "fifteen", 20: "twenty",
                  25: "twenty-five", 30: "thirty", 35: "thirty-five",
                  40: "forty", 45: "forty-five", 50: "fifty", 55: "fifty-five" };

/* A3. The running time, computed from the scene list rather than guessed,
   and rounded to the nearest five seconds so the sentence stays plain and
   still lands within five seconds of the truth. */
function runningTime(scenes) {
  const ms = (scenes || []).reduce((a, s) => a + (s.dur || DUR), 0);
  const total = Math.round(ms / 5000) * 5;
  const m = Math.floor(total / 60), sec = total % 60;
  const mw = WORDS[m] || String(m);
  const sw = SECONDS[sec] || String(sec);
  if (!m) return `about ${sw} seconds`;
  const mins = `about ${mw} minute${m === 1 ? "" : "s"}`;
  return sec ? `${mins} and ${sw} seconds` : mins;
}

const RECORDERS =
  "On a Mac, press Shift, Command and 5, and choose to record the whole " +
  "screen. On Windows 11, press the Windows key, Shift and R, drag a box " +
  "around the whole film, and press Start. On a phone, use Screen Recording " +
  "from the control panel. Start the recording, then come back here and " +
  "press Begin.";

function recShow(help, big, acts) {
  $("rec-help").textContent = help || "";
  $("rec-big").textContent = big || "";
  $("rec-acts").hidden = !acts;
  $("rec").hidden = false;
}
function recHide() { $("rec").hidden = true; $("rec-big").textContent = ""; }

/* The pointer leaves the picture alone after two seconds (A2). */
function nudgePointer() {
  if (!recording) return;
  document.documentElement.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (recording) document.documentElement.classList.add("idle");
  }, 2000);
}

function askToRecord() {
  pause();
  /* A5. With reduced motion set, the film would be still - and a still film
     is not what they are trying to record. So say what will happen and ask,
     and move nothing until the yes. */
  if (reduce && !motionOk) {
    recShow("You have asked your system for reduced motion. The film only " +
            "works as a film if it moves, so recording it will play it with " +
            "its motion. Nothing will move unless you say yes.",
            "", true);
    $("rec-begin").textContent = "Yes, play it with motion";
    return;
  }
  recShow(`This film runs ${runningTime(SCENES)}. ${RECORDERS}`, "", true);
  $("rec-begin").textContent = "Begin";
}

/* The film and nothing else, straight away. The same clean frame recording
   uses, without the countdown. Any key, or a tap, brings the rest back. */
function filmOnly() {
  pause();
  recording = true;
  document.documentElement.classList.add("recording");
  document.activeElement?.blur();
  nudgePointer();
  if (at >= SCENES.length - 1) show(0);
  play();
}

function beginRecord() {
  if (reduce && !motionOk) {   /* the yes from A5, now given */
    motionOk = true;
    document.documentElement.classList.add("motion-ok");
    recShow(`This film runs ${runningTime(SCENES)}. ${RECORDERS}`, "", true);
    $("rec-begin").textContent = "Begin";
    return;
  }
  recording = true;
  document.documentElement.classList.add("recording");
  /* If the browser refuses full screen, carry on in the window. */
  try {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  } catch (e) {}

  show(0);
  recShow("Start your screen recording now.", "", false);
  nudgePointer();

  let n = 3;
  recTimer = setTimeout(function countdown() {
    recShow("", String(n), false);
    if (n-- > 0) { recTimer = setTimeout(countdown, 1000); return; }
    recHide();
    at = -1;                    /* so play() opens on the first scene */
    show(0);
    play();
  }, 5000);
}

function endRecord() {
  clearTimeout(recTimer); clearTimeout(idleTimer);
  recording = false; motionOk = false;
  document.documentElement.classList.remove("recording", "idle", "motion-ok");
  recHide();
  pause();
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
}

/* A6. One scene, once, and stop. The cheap sample: a team sees how a plate
   moves without sitting through the whole film. */
function playOne() {
  pause();
  const i = at < 0 ? 0 : at;
  const node = [...$("stage").querySelectorAll(".scene")][i];
  if (node) { node.classList.remove("on"); void node.offsetWidth; }
  playing = true;
  $("play").textContent = "Pause";
  t0 = performance.now();
  show(i);
  scoreGo(false);
  barLoop();
  clearTimeout(timer);
  timer = setTimeout(() => { pause(); }, SCENES[i]?.dur || DUR);
}

/* ---------------------------------------------------------------- build */

/* A scene may draw ROUTES over its plate: one stroke per path, drawn in
 * order, which is how the map shows that every hospital is a trek. The key
 * is `routes` and NOT `lines`, because `lines` is already this scene's
 * captions and the two would silently overwrite each other.
 *
 * Only a scene that ships them gets them. Nothing is invented: a generated
 * film has no routes, because nobody has drawn its map.
 */
function routesSvg(s) {
  const r = s.routes;
  if (!r || !Array.isArray(r.paths) || !r.paths.length) return "";
  const paths = r.paths
    .map((d) => `<path pathLength="1" d="${esc(d)}"/>`).join("");
  return `<svg class="routes" viewBox="${esc(r.viewBox || "0 0 1800 1200")}"` +
    ` preserveAspectRatio="xMidYMid slice" aria-hidden="true">${paths}</svg>`;
}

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
  /* --x0/--x1 default to 0% and --dur to the flat eleven seconds, so a scene
     that carries no shot grammar writes exactly the transform it wrote
     before today (addendum 5, check 6). --dur was never set at all until
     now, which meant the drift always ran eleven seconds however long its
     scene actually was; once B5 lets durations vary, that desyncs. */
  const style = `--s0:${m.from ?? 1};--s1:${m.to ?? 1.08};` +
    `--ox:${m.ox || "50%"};--oy:${m.oy || "50%"};` +
    `--x0:${m.x0 ?? 0}%;--x1:${m.x1 ?? 0}%;` +
    `--dur:${((s.dur || DUR) / 1000)}s`;
  /* An empty plate shows first and the full one arrives over it. With no
     empty plate the scene is "solo" and the full one is simply there. */
  const solo = s.empty ? "" : " solo";
  return `<section class="scene${solo}" style="${esc(style)}">
    <div class="kb">
      ${s.empty ? `<img class="s" src="${esc(s.empty)}" alt="">` : ""}
      <img class="p" src="${esc(s.full)}" alt="${esc(s.alt || s.label || "")}">
      ${routesSvg(s)}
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

  starts = []; END = 0;
  for (let i = 0; i < SCENES.length; i++) { starts.push(END); END += lengthOf(i); }
  $("scrub").max = END;
  const twins = {};
  $("shot").innerHTML = SCENES.map((s, i) => {
    let name = s.label || (s.kind === "title" ? "Title card" : s.kind === "close" ? "Closing card" : "Scene");
    twins[name] = (twins[name] || 0) + 1;
    if (twins[name] > 1) name += ` (${twins[name]})`;
    return `<option value="${i}">${i + 1}. ${esc(name)}</option>`;
  }).join("");
}

/* ----------------------------------------------------------------- play */
function show(i, ms = 0) {
  at = Math.max(0, Math.min(SCENES.length - 1, i));
  const nodes = [...$("stage").querySelectorAll(".scene")];
  nodes.forEach((n, k) => n.classList.toggle("on", k === at));
  [...$("dots").children].forEach((b, k) =>
    b.setAttribute("aria-current", String(k === at)));

  const s = SCENES[at];
  $("eyebrow").textContent = s.label || "";
  $("shot").value = at;
  off = ms;
  t0 = performance.now() - ms;
  moveTo(ms);
  drawBar();

  /* The second line arrives a few seconds after the first. */
  clearTimeout(lineTimer);
  /* The floor again, here at the last moment: an example ships its own
     captions and never goes through scenesFrom, so this is the only place
     that can stop a two-word fragment reaching the screen. */
  const [a, b] = (s.lines || []).filter(longEnough);
  const l1 = $("l1"), l2 = $("l2");
  l1.textContent = a || ""; l2.textContent = b || "";
  l1.classList.remove("on"); l2.classList.remove("on");
  if (a) requestAnimationFrame(() => l1.classList.add("on"));
  if (b) {
    if (reduce || !playing || ms > 3200) l2.classList.add("on");
    else lineTimer = setTimeout(() => l2.classList.add("on"), 3200 - ms);
  }

  $("marks").innerHTML = (s.marks || []).map((k) => {
    const m = MARKS[k];
    return m ? `<span class="mark ${m[0]}">${esc(m[1])}</span>` : "";
  }).join("");

  /* The fade begins as the end card ARRIVES, not after it has sat there.
     Only while playing: stepping onto the last card by hand is silent
     anyway, because stepping pauses. */
  if (playing && at === SCENES.length - 1) scoreFadeOut();
}

function step(d) { pause(); show(at + d); }

function tick() {
  if (at >= SCENES.length - 1) { pause(); return; }
  show(at + 1);
  timer = setTimeout(tick, SCENES[at]?.dur || DUR);
}

function play() {
  /* Item 8: it does not start by itself, and with reduced motion set the
     person steps through by hand - UNLESS they have said yes to motion for
     a recording (A5). That yes is the only thing that sets motionOk, and it
     is cleared when record mode ends. */
  if (reduce && !motionOk) { step(1); return; }
  playing = true;
  $("play").textContent = "Pause";
  /* A press at the end is "play again", so the score restarts from the top.
     A press in the middle resumes it where it left off. */
  const restart = at >= SCENES.length - 1;
  scoreGo(restart);
  if (restart) show(0);
  /* The score picks up where the bar is, so the same scene has the same bars. */
  else try { score.currentTime = (starts[at] + off) / 1000; } catch (e) {}
  t0 = performance.now() - off;
  moveTo(off);
  barLoop();
  timer = setTimeout(tick, lengthOf(at) - off);
}

function pause() {
  off = at < 0 ? 0 : into();
  playing = false;
  if (at >= 0) { moveTo(off); drawBar(); }
  $("play").textContent = "Play";
  clearTimeout(timer);
  /* This also covers the end of a run: tick() calls pause() when it reaches
     the last scene, so the score is stopped there without a second hook. */
  scorePause();
}

$("play").addEventListener("click", () => (playing ? pause() : play()));
$("back").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("one").addEventListener("click", playOne);
$("record").addEventListener("click", askToRecord);
$("take").addEventListener("click", () => { if (reduce) return; filmOnly(); });
$("shot").addEventListener("change", (e) => { pause(); show(+e.target.value); });
let wasPlaying = false;
$("scrub").addEventListener("input", (e) => {
  if (playing) { wasPlaying = true; pause(); }
  seek(+e.target.value);
});
$("scrub").addEventListener("change", () => { if (wasPlaying) play(); wasPlaying = false; });
/* A phone has no keys, so a tap is what brings the controls back. */
document.addEventListener("pointerdown", (e) => {
  if (recording && e.pointerType !== "mouse" && $("rec").hidden) endRecord();
});
$("rec-begin").addEventListener("click", beginRecord);
$("rec-cancel").addEventListener("click", endRecord);
document.addEventListener("mousemove", nudgePointer);
document.addEventListener("keydown", (e) => {
  /* e.target is not always an element - a key dispatched at the document
     has no matches() - and a throw HERE would strand someone inside a
     recording with every control hidden and no way back. */
  if (e.target && e.target.matches && e.target.matches("input, textarea")) return;
  /* While recording, ANY key gives the controls back and nothing else
     happens - a stray space bar should not pause a take halfway. */
  if (recording) { e.preventDefault(); endRecord(); return; }
  if (e.key === "Escape" && !$("rec").hidden) { endRecord(); return; }
  /* On a button, space presses that button; on the menu it opens it. */
  const on = e.target?.closest?.("button, a, select, input");
  if (on && on.id !== "scrub") return;
  if (on && e.key !== " ") return;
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

  /* A film drawn for its own book has its own page. Old links land here
     first, so they are sent on. */
  if (payload.filmPage) { location.replace(payload.filmPage); return; }

  /* This is the DONOR'S book. The team's scaffold is built by a different
     function that this file neither imports nor calls, which is how item 2
     is kept: there is no money page in the input at all. */
  const pages = buildBook(book, payload);
  const body = scenesFrom(pages, payload);

  if (!body.length) {
    fail("There is not enough of the story yet.", "Fill in a few more chapters and bind it again.");
    return;
  }

  SCENES = [
    { kind: "title", label: "", lines: [], marks: [],
      eyebrow: payload.film ? "An example book" : "A book from Scarce Swallowtail",
      heading: bookTitle(book, payload),
      body: book.cover_line || "", dur: 6500 },
    ...body,
    { kind: "close", label: "", lines: [], marks: [],
      body: "The people in it are composites, and the finished place is an imagining.",
      dur: 9000 },
  ];

  /* Addendum 5, part B. Whatever the list came from - the engine, an
     example's own file, or scenesFrom - resolve it here, so one rule covers
     all three. A scene that names NONE of framing, camera or focus is left
     exactly as it arrived; one that names any of them has its move derived,
     with a malformed field falling back to the house plan rather than
     throwing (check 7). */
  const pics = SCENES.filter((s) => !s.still && !s.kind?.match(/^(title|close)$/));
  pics.forEach((s, i) => {
    if (!s.framing && !s.camera && !s.focus) return;
    const shot = shotOf(s, i, pics.length - 1);
    s.framing = shot.framing; s.camera = shot.camera;
    s.move = moveOf(shot);
  });
  /* B5: a scene lasts as long as its words need. An explicit dur still wins,
     which is how the title and closing cards keep their own timing. */
  for (const s of SCENES) s.dur = durFor(s);

  $("film-which").textContent = payload.film ? "The little film, for the example" : "The little film";
  if (reduce) $("foot").textContent =
    "Reduced motion is on, so nothing drifts and nothing plays by itself. Use Next and Back, or the arrow keys.";

  if (reduce) $("take").hidden = true;

  render();
  show(0);
})();
