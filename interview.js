/* The interview.
 *
 * The spine decides the order. This file moves through it, keeps the state in
 * the visitor's own browser, and talks to the engine one turn at a time.
 *
 * WHERE THEIR WORDS GO, as the page promises: nothing is stored on a server.
 * The whole interview lives in localStorage, wrapped in try/catch because a
 * private window or blocked site data makes it throw, and a thrown storage
 * call must never cost someone their answer. Every turn is posted to the
 * engine and not kept there.
 */

import { CHAPTERS, TOC_CHAPTERS, WELCOME, STORY_CHAPTERS, byId, mergedPassage,
         DOSSIER_DECLINE, dossierAsk, ROLES_ONLY, LIST_REPLY,
         personNames, looksLikeNameList, payloadFrom, pieceKey, isPriced,
         boxAnswers, clockRows, addedWords, readsLikeANote } from "./spine.js";
import { BOUND_KEY, TICKS_KEY, assemble } from "./load.js";
import { splitSentences } from "./bookpages.js";

const API = (window.SWALLOWTAIL_API || "").replace(/\/+$/, "");
const OFFLINE = !API;
const KEY = "swallowtail.interview.v1";
const DONE = "__done";   // the cursor value that means the interview is finished

/* Chapters the book reads line by line. The engine hands a passage back as one
   paragraph, which put every clock step under one year and every ask under
   money, so these file what the team typed, line breaks and all. */
const LINE_CHAPTERS = ["clock", "money", "asks"];
const NAMED_CHAPTERS = ["money", "asks"];   // roles only, never names

/* ------------------------------------------------------------- the state */
const blank = () => ({
  v: 1,
  started: new Date().toISOString(),
  fork: null,
  answers: {},     // chapterId -> { answer, passage }
  pieces: [],      // { id, name, size, where, mode, amount, tax, sustains }
  pieceIdx: 0,
  fields: {},      // chapterId -> { ... } for chapters that carry a sub-form
  cursor: null,    // chapterId we are on, null = welcome
  drafts: {},      // answer key -> { text, failed } typed but not filed
  reviewed: {},    // lines kept as they are at the review before binding
  toScaffold: [],  // { from, text } moved there from the book
});

let S = load() || blank();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && o.v === 1 ? migrate(o) : null;
  } catch { return null; }
}
/* An interview from an earlier version, or from a file, brought up to date. */
function migrate(o) {
  /* Chapter 3 was "family" until addendum 1 renamed it "the people", since
     a project can have several protagonists and none of them need be a
     family. Migrate rather than bump the storage version: an interview in
     progress is the one thing in here that cannot be regenerated. */
  if (o.answers?.family && !o.answers.people) {
    o.answers.people = o.answers.family;
    delete o.answers.family;
  }
  if (o.cursor === "family") o.cursor = "people";
  o = { ...blank(), ...o };
  /* Piece answers used to be filed by place in the list. The place becomes
     the id, and answers whose piece is gone are dropped with it. */
  o.pieces.forEach((p, k) => { p.id ??= String(k); });
  const live = new Set(o.pieces.map((p, k) => pieceKey(p, k)));
  for (const box of [o.answers, o.drafts]) {
    for (const k of Object.keys(box)) if (k.startsWith("piece:") && !live.has(k)) delete box[k];
  }
  return o;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* nothing to do */ }
}

/* --------------------------------------------------------------- the dom */
const $ = (id) => document.getElementById(id);
const views = { welcome: $("welcome"), turn: $("turn"), done: $("done") };
function show(which) {
  for (const [k, el] of Object.entries(views)) el.hidden = k !== which;
}

/* ------------------------------------------------------------ the order
   The piece loop is the only place the spine expands: chapter 7 becomes one
   step per piece the team listed. Everything else is one step per chapter. */
function steps() {
  const out = [];
  for (const c of CHAPTERS) {
    if (c.id === "piece") {
      for (let i = 0; i < S.pieces.length; i++) out.push({ id: "piece", pieceIdx: i });
    } else {
      out.push({ id: c.id });
    }
  }
  return out;
}
function stepIndex() {
  const all = steps();
  if (!S.cursor) return -1;
  const i = all.findIndex((s) =>
    s.id === S.cursor && (s.id !== "piece" || s.pieceIdx === S.pieceIdx));
  return i;
}

/* Where a chapter's sub-form answers live. */
function fieldStore(step) {
  if (step.id === "piece") return S.pieces[step.pieceIdx];
  if (!S.fields[step.id]) S.fields[step.id] = {};
  return S.fields[step.id];
}

function answerKey(step) {
  return step.id === "piece" ? pieceKey(S.pieces[step.pieceIdx], step.pieceIdx) : step.id;
}

function storyDone() {
  return STORY_CHAPTERS.filter((id) => (S.answers[id]?.passage || "").trim()).length;
}

/* ---------------------------------------------------------- the question */
function questionFor(step) {
  const c = byId(step.id);
  if (step.id === "money") {
    const v = c.variants[S.fork || "unsure"] || c.variants.unsure;
    return { ...c, ...v };
  }
  if (step.id === "piece") {
    const p = S.pieces[step.pieceIdx];
    return { ...c, question: `Tell me about: ${p.name}`, placeholder: "Anything else about this piece, in your own words." };
  }
  return c;
}

function render() {
  renderToc();
  /* "__done" is the end of the interview, not an unknown chapter. Without this
     a visitor who finished, closed the tab and came back was shown the welcome
     screen and a Start button, which reads as though their work was gone. */
  if (S.cursor === DONE) { show("done"); renderDone(); return; }
  const i = stepIndex();
  if (i < 0) { show("welcome"); return; }
  const all = steps();
  if (i >= all.length) { show("done"); renderDone(); return; }

  const step = all[i];
  const q = questionFor(step);
  show("turn");

  $("t-chapter").textContent =
    step.id === "piece"
      ? `Chapter ${q.n} - piece ${step.pieceIdx + 1} of ${S.pieces.length}`
      : `Chapter ${q.n} - ${q.title}${q.subtitle ? ": " + q.subtitle : ""}`;
  $("t-question").textContent = q.question;
  $("t-note").textContent = q.note || "";

  /* the fork's three buttons */
  const fork = $("t-fork");
  fork.hidden = step.id !== "fork";
  if (step.id === "fork") {
    for (const b of fork.querySelectorAll("button")) {
      b.setAttribute("aria-pressed", String(S.fork === b.dataset.fork));
      b.classList.toggle("btn--light", S.fork === b.dataset.fork);
    }
  }

  /* The sub-form. Any chapter may carry one; a piece keeps its answers in
     S.pieces[i] and every other chapter in S.fields[chapterId]. */
  const fieldsEl = $("t-fields");
  const spec = q.fields || [];
  fieldsEl.hidden = spec.length === 0;
  if (spec.length) {
    const store = fieldStore(step);
    fieldsEl.innerHTML = spec.map((f) => `
      <div class="iv__passage">
        <label for="pf-${f.id}">${esc(f.label)}</label>${f.hint ? `<p class="iv__hint">${esc(f.hint)}</p>` : ""}
        ${f.choices
          ? `<div class="iv__foot" role="group" aria-label="${esc(f.label)}">${f.choices.map((c) =>
              `<button class="btn btn--small ${store[f.id] === c ? "btn--light" : "btn--quiet"}" type="button"
                 data-pc="${f.id}" data-pv="${esc(c)}" aria-pressed="${store[f.id] === c}">${esc(c)}</button>`).join("")}</div>`
          : `<textarea id="pf-${f.id}" rows="1" data-pf="${f.id}"
               placeholder="${esc(f.placeholder)}" style="min-height:48px;font-family:var(--font-body)">${esc(store[f.id] || "")}</textarea>`}
      </div>`).join("");
    for (const t of fieldsEl.querySelectorAll("[data-pf]")) {
      t.addEventListener("input", () => { fieldStore(step)[t.dataset.pf] = t.value; save(); if (t.dataset.pf === "year") drawYears(step); });
    }
    for (const b of fieldsEl.querySelectorAll("[data-pc]")) {
      b.addEventListener("click", () => { fieldStore(step)[b.dataset.pc] = b.dataset.pv; save(); render(); });
    }
  }

  const prev = S.answers[answerKey(step)];
  const input = $("t-input");
  input.placeholder = q.placeholder || "";
  /* What they were typing when the page went away comes back first. */
  const draft = S.drafts[answerKey(step)];
  input.value = draft?.text ?? prev?.answer ?? "";
  $("t-count").textContent = "";
  $("t-status").textContent = "";
  drawYears(step);

  $("t-passage").closest(".iv__passage").hidden = false;
  $("t-passage-label").textContent = prev?.drafted
    ? "Here is a draft. Change anything that is wrong, right in the box."
    : "Filed for the book - edit it until it is right";
  if (prev?.passage) {
    $("t-reflection").textContent = prev.reflection || "";
    $("t-passage").value = prev.passage;
    $("t-reflect").hidden = false;
    flag(prev.notice, prev.railFallback);
  } else {
    $("t-reflect").hidden = true;
  }
  renderExtras(step);
  if (draft?.failed) sayFailed("Your last answer did not go through. It is still in the box.");
  input.focus();
}

/* The clock, a box for each year, once there is a year to count back from.
   Counting backwards down a blank box was the hard part. What is typed here is
   written into the answer as "2030 - the roof is on", which is how the book
   has always read it, so an older answer opens in these boxes too. */
function drawYears(step) {
  const box = $("t-years"), input = $("t-input");
  const open = step.id === "clock" && +(String(fieldStore(step)?.year || "").match(/\d{4}/)?.[0] || 0);
  const has = new Map();
  if (open) for (const r of clockRows(open, input.value)) {
    if (!r.open) has.set(r.year, has.has(r.year) ? `${has.get(r.year)}; ${r.text}` : r.text);
  }
  const years = new Set(has.keys());
  for (let y = open - 1; open && y >= Math.max(new Date().getFullYear(), open - 10); y--) years.add(y);
  box.hidden = !years.size;
  input.hidden = !!years.size;
  box.innerHTML = [...years].sort((a, b) => b - a).map((y) => `<div class="iv__passage">
    <label for="yr-${y}">By the end of ${y}, what has to be done?</label>
    <textarea id="yr-${y}" data-year="${y}" rows="1" style="min-height:48px;font-family:var(--font-body)">${esc(has.get(y) || "")}</textarea></div>`).join("");
  for (const t of box.querySelectorAll("textarea")) t.addEventListener("input", () => {
    input.value = [...box.querySelectorAll("textarea")].filter((x) => x.value.trim())
      .map((x) => `${x.dataset.year} - ${x.value.trim().replace(/\s*\n\s*/g, "; ")}`).join("\n");
    input.dispatchEvent(new Event("input"));
  });
}

/* The parts of a reply that need something back: words the tool added to a
   draft, and a follow-up with a box of its own. */
function renderExtras(step) {
  const key = answerKey(step), a = S.answers[key];
  const added = waiting(a);
  $("t-added").hidden = !added.length;
  $("t-added-list").innerHTML = added.map((x, i) => {
    const marked = esc(x.sentence).replace(/[A-Za-z][A-Za-z'-]*/g, (w) => x.words.includes(w.toLowerCase()) ? `<mark>${w}</mark>` : w);
    return `<li><p>${marked}</p><div class="iv__foot">
      <button class="btn btn--small btn--quiet" type="button" data-keep="${i}">Keep it, it is true</button>
      <button class="btn btn--small btn--quiet" type="button" data-cut="${i}">Cut it</button></div></li>`;
  }).join("");
  for (const b of $("t-added-list").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      const x = added[+(b.dataset.keep ?? b.dataset.cut)];
      a.added = a.added.filter((y) => y !== x);
      if (b.dataset.cut !== undefined) {
        a.passage = a.passage.replace(x.sentence, "").replace(/[ \t]{2,}/g, " ").trim();
        $("t-passage").value = a.passage;
      }
      save(); renderToc(); renderExtras(step);
    });
  }

  /* One line per answer is how these chapters are read, so a reply typed in a
     box of its own would become a line of the list. They keep the list. */
  /* A draft is corrected in its own box, so it needs no second one asking. */
  const boxed = a?.followup && !a.drafted && !LINE_CHAPTERS.includes(step.id) && step.id !== "pieces";
  $("t-more").hidden = !boxed;
  if (boxed) { $("t-more-q").textContent = a.followup; $("t-more-in").value = ""; }

  $("t-next").disabled = !!S.drafts[key]?.failed || added.length > 0;
  $("t-retry").hidden = !S.drafts[key]?.failed;
  $("t-send").hidden = !!S.drafts[key]?.failed;
}
/* Added sentences still in the passage and not yet decided on. */
function waiting(a) {
  return (a?.added || []).filter((x) => (a.passage || "").includes(x.sentence));
}
function sayFailed(message) {
  const st = $("t-status");
  st.dataset.state = "error";
  st.textContent = `${message} Press Try again, or Skip this one to leave it for later.`;
}

function renderDone() {
  /* Addendum 3 item 5. These are two different counts and calling both of
     them "chapters" put "14 chapters filed" above a list of ten. A chapter
     can hold more than one passage: the precedent files into the inkling, the
     asks file into the money search, and a piece files one each. */
  const n = Object.values(S.answers).filter((a) => (a.passage || "").trim()).length;
  const priced = S.pieces.filter((p) => isPriced(p.amount)).length;
  const chapters = TOC_CHAPTERS.filter((c) => c.id === "piece"
    ? S.pieces.some((p, k) => S.answers[pieceKey(p, k)]?.passage?.trim())
    : mergedPassage(S.answers, c.id).trim()).length;

  prefillTitle();
  $("done-note").textContent =
    `${n} ${n === 1 ? "passage" : "passages"} filed across ${chapters} ${chapters === 1 ? "chapter" : "chapters"}, ` +
    `${S.pieces.length} ${S.pieces.length === 1 ? "piece" : "pieces"}, ${priced} of them priced. ` +
    "Binding reads the whole thing once and lays it out as a flip book with your team's scaffold behind it. " +
    (OFFLINE
      ? "The engine is not wired up, so the book will be built from your own words exactly as you wrote them."
      : "It takes under a minute.");
}

function renderToc() {
  const ol = $("toc");
  const i = stepIndex();
  const all = steps();
  const cur = i >= 0 && i < all.length ? all[i] : null;
  const gated = storyDone() < 3;

  ol.innerHTML = TOC_CHAPTERS.map((c) => {
    const isPiece = c.id === "piece";
    const text = isPiece
      ? S.pieces.map((p) => p.name).filter(Boolean).join(", ")
      : mergedPassage(S.answers, c.id);
    const filed = isPiece
      ? S.pieces.length > 0 && S.pieces.every((p, k) => S.answers[pieceKey(p, k)]?.passage)
      : !!text.trim();
    let state = filed ? "done" : "todo";
    if (cur && cur.id === c.id) state = "now";
    if (c.id === "money" && gated && state !== "now") state = "locked";
    return `<li data-state="${state}">
      <button type="button" data-goto="${c.id}" ${state === "locked" ? "disabled" : ""}>
        <span class="toc__n">${c.n}</span>
        <span>${esc(c.title)}${text.trim() ? `<span class="toc__text">${esc(clip(text, 110))}</span>` : ""}</span>
      </button></li>`;
  }).join("");

  for (const b of ol.querySelectorAll("[data-goto]")) {
    b.addEventListener("click", () => {
      S.cursor = b.dataset.goto;
      if (S.cursor === "piece") S.pieceIdx = 0;
      save(); render();
    });
  }

  const n = Object.values(S.answers).filter((a) => (a.passage || "").trim()).length;
  $("side-sub").textContent = n ? `${n} filed. Every passage is editable.` : "Nothing filed yet.";
  $("gate-note").textContent = gated
    ? "The money chapter opens once the project, the people and the place have something in them. Before you ask people for money, you have to have the complete story."
    : "";
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clip = (s, n) => (s.length > n ? s.slice(0, n).trimEnd() + "..." : s);

function flag(notice, fallback) {
  const el = $("t-flag");
  const msgs = {
    real_person_generalised: "<strong>Made into a composite.</strong> What you wrote described someone real closely enough to identify them, so it has been generalised. Every page they appear on carries a composite mark.",
    composite_drafted: "<strong>A draft, not a decision.</strong> You answered in patterns, which is how people who have seen a lot of this answer. So here is one person made out of what you said. Any word you did not use is marked below, to keep or cut. Correct it until it is true - what is in the box is what goes in the book.",
    number_not_known: `<strong>No number invented.</strong> The book will print "to be priced from local market figures" here, and the scaffold will tell you where that figure is found for your place.`,
    asked_for_dossier: `<strong>Not this tool's job.</strong> ${DOSSIER_DECLINE}`,
    brought_a_list: "<strong>Nothing is ranked here.</strong> A list of people is not a plan, and this tool will not score one, add to one, or tell you who on it is worth your time. Start with the ones you already know something true about.",
    name_not_kept: "<strong>Nothing was filed for this one.</strong> Write it as a role and what you are asking of it - \"a family that has given here before - participation\" - and it will go in the book.",
    jumped_to_money: "<strong>Story first.</strong> The money chapter is still ahead. It reads very differently once the rest of the book stands up.",
  };
  /* A notice that means NOTHING WAS FILED always wins over the generic
     fallback line, which says "filed as written" and would be a plain lie on
     a turn where nothing was filed at all. */
  const m = msgs[notice] || (fallback
    ? `<strong>Your own words, filed as written.</strong> The tool's draft put in something you had not given, so it was thrown away rather than let anything into the book that did not come from you.`
    : null);
  el.hidden = !m;
  el.innerHTML = m || "";
}

/* ----------------------------------------------------------- the engine */
async function post(route, body) {
  const r = await fetch(`${API}/${route}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  let j = {};
  try { j = await r.json(); } catch { /* an empty body is still an answer */ }
  if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), { body: j, status: r.status });
  return j;
}

async function sendTurn(step, answer) {
  const q = questionFor(step);

  /* Addendum 2 item 7. A list of people brought in wholesale gets ONE reply
     and no model call. The tool does not rank it, enrich it, or comment on
     it, so there is nothing for a model to be asked. */
  if ((step.id === "money" || step.id === "asks") && looksLikeNameList(answer)) {
    return {
      reflection: LIST_REPLY,
      passage: "",
      followup: null,
      draft_composite: null,
      also_file: [],
      notice: "brought_a_list",
    };
  }

  /* Rule 1 runs here as well as in the engine. Offline there IS no engine, so
     without this the one request the tool must always refuse would be filed
     like any other answer. */
  if (dossierAsk(answer)) {
    return {
      reflection: DOSSIER_DECLINE,
      passage: "",
      followup: q.question,
      draft_composite: null,
      also_file: [],
      notice: "asked_for_dossier",
    };
  }

  /* Addendum 2 item 5. A name in the money chapter files NOTHING, engine or
     no engine, and is never sent anywhere. Left to the model it was quietly
     generalised, filed, and the typed name saved alongside. */
  if (NAMED_CHAPTERS.includes(step.id) && personNames(answer).length) {
    return {
      reflection: ROLES_ONLY,
      passage: "",
      followup: q.question,
      draft_composite: null,
      also_file: [],
      notice: "name_not_kept",
    };
  }

  /* Offline: file their words verbatim. No reflection is better than a faked
     one, and the page says which it is. */
  if (OFFLINE) {
    await new Promise((r) => setTimeout(r, 180));
    return {
      reflection: "The engine is not wired up on this build, so your answer has been filed exactly as you wrote it.",
      passage: answer.trim(),
      followup: null,
      draft_composite: null,
      also_file: [],
      notice: "none",
    };
  }

  const soFar = TOC_CHAPTERS
    .filter((c) => c.id !== step.id && c.id !== "piece" && mergedPassage(S.answers, c.id))
    .map((c) => ({ id: c.id, title: c.bookTitle || c.title, text: mergedPassage(S.answers, c.id) }));

  return post("turn", {
    chapter: step.id,
    question: q.question,
    answer,
    boxes: boxAnswers(step.id, fieldStore(step), answer),
    soFar,
    fork: S.fork,
  });
}

/* ------------------------------------------------------------- the wiring */
$("welcome-points").innerHTML =
  `<p>${esc(WELCOME.lede)}</p><ul style="margin-top:var(--space-4);padding-left:1.1rem;display:flex;flex-direction:column;gap:var(--space-2)">` +
  WELCOME.points.map((p) => `<li>${esc(p)}</li>`).join("") + "</ul>";

$("begin").addEventListener("click", () => {
  S.cursor = CHAPTERS[0].id;
  save(); render();
});

$("resume").addEventListener("click", () => { render(); });

for (const b of $("t-fork").querySelectorAll("button")) {
  b.addEventListener("click", () => {
    S.fork = b.dataset.fork;
    save(); render();
  });
}

$("t-form").addEventListener("submit", (e) => { e.preventDefault(); takeAnswer(); });
$("t-retry").addEventListener("click", () => takeAnswer());

/* Typed but not sent. Kept as they type, so a reload or a closed tab costs
   nothing. A refused answer stays marked as refused until it goes through or
   they put the filed one back. */
$("t-input").addEventListener("input", () => {
  const step = steps()[stepIndex()];
  if (!step) return;
  const key = answerKey(step), text = $("t-input").value;
  /* A name typed into the money chapter is not kept anywhere, not even here. */
  const named = NAMED_CHAPTERS.includes(step.id) && personNames(text).length;
  if (named || text === (S.answers[key]?.answer || "")) delete S.drafts[key];
  else S.drafts[key] = { text, failed: !!S.drafts[key]?.failed };
  save();
  if ($("t-next").disabled) renderExtras(step);
});

$("t-more-send").addEventListener("click", () => {
  const step = steps()[stepIndex()], more = $("t-more-in").value.trim();
  if (!step || !more) { $("t-more-in").focus(); return; }
  $("t-input").value = `${(S.answers[answerKey(step)]?.answer || "").trim()}\n\n${more}`;
  takeAnswer();
});
$("t-more-skip").addEventListener("click", () => {
  const step = steps()[stepIndex()];
  if (!step) return;
  const a = S.answers[answerKey(step)];
  if (a) a.followup = "";
  save(); renderExtras(step); $("t-next").focus();
});

/* Chapter 6 again: taking a piece out of the list takes its answers with it,
   so it is said by name before it happens. */
function newPieces(answer) {
  const names = answer.split(/\r?\n|;/).map((t) => t.replace(/^[\s\-\u2022*\d.)]+/, "").trim()).filter(Boolean).slice(0, 20);
  const plain = (t) => t.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
  const left = [...S.pieces];
  return {
    list: names.map((name) => {
      const k = left.findIndex((p) => plain(p.name) === plain(name));
      return k < 0 ? { id: Math.random().toString(36).slice(2, 10), name } : { ...left.splice(k, 1)[0], name };
    }),
    gone: left.filter((p) => S.answers[pieceKey(p)]?.passage?.trim()
      || ["size", "where", "mode", "amount", "tax", "sustains"].some((f) => (p[f] || "").trim())),
  };
}

let busy = false;
async function takeAnswer() {
  if (busy) return;
  const all = steps();
  const step = all[stepIndex()];
  if (!step) return;
  const q = questionFor(step);
  const answer = $("t-input").value.trim();
  const status = $("t-status");

  if (step.id === "fork" && !S.fork) {
    status.dataset.state = "error";
    status.textContent = "Choose one of the three above first. Not sure yet is a real answer.";
    return;
  }
  if (answer.length < (q.minChars || 1)) {
    status.dataset.state = "error";
    status.textContent = `A little more than that. About ${q.minChars || 1} characters is the minimum here.`;
    return;
  }

  if (step.id === "pieces") {
    const { gone } = newPieces(answer);
    if (gone.length && !(await ask("Take these pieces out?",
      `They are not in your new list, and what you answered about them goes too: ${gone.map((p) => p.name).join(", ")}.`,
      "Take them out", "Keep my old list"))) return;
  }

  busy = true;
  const key = answerKey(step);
  $("t-send").disabled = $("t-retry").disabled = $("t-more-send").disabled = true;
  status.dataset.state = "";
  status.textContent = OFFLINE ? "Filing..." : "Listening...";

  try {
    const turn = await sendTurn(step, answer);

    /* Chapter 6 turns the list into the pieces loop. Done here rather than in
       the engine because it is bookkeeping, not judgement. */
    if (step.id === "pieces") {
      S.pieces = newPieces(answer).list;
      const live = new Set(S.pieces.map((p) => pieceKey(p)));
      for (const box of [S.answers, S.drafts]) {
        for (const k of Object.keys(box)) if (k.startsWith("piece:") && !live.has(k)) delete box[k];
      }
    }

    /* A declined turn files NOTHING. The tool just said it does not do that,
       so writing the request into the book as a passage would be the tool
       doing it anyway, one layer down. The question stays on the table and
       whatever was filed before is left alone. */
    /* Three kinds of turn file nothing: a declined dossier, a list of people
       brought in wholesale, and a money answer that carried a name. In each
       case the tool has just said it does not do that, and writing the answer
       into the book anyway would be doing it one layer down. */
    const declined = ["asked_for_dossier", "brought_a_list", "name_not_kept"]
      .includes(turn.notice);

    /* A draft composite IS the passage. The model wrote one person out of the
       pattern they described and asked what it got wrong; whatever they leave
       in the box is what the book says. So the draft goes straight into the
       editable passage, and the label changes to say what it is. */
    const drafted = !declined && !!turn.draft_composite;
    const filed = drafted ? turn.draft_composite
      : LINE_CHAPTERS.includes(step.id) ? answer
      : (turn.passage || answer);

    delete S.drafts[key];
    if (!declined) {
      const said = [answer, ...Object.entries(S.answers).flatMap(([k, a]) => k === key ? [] : [a.answer, a.passage]),
        ...boxAnswers(step.id, fieldStore(step), answer).map((x) => x.value)].join("\n");
      S.answers[key] = {
        answer,
        passage: filed,
        reflection: turn.reflection || "",
        notice: turn.notice || "none",
        drafted,
        added: drafted ? addedWords(filed, said) : [],
        followup: turn.followup || "",
        railFallback: !!turn.railFallback,
      };

      /* Addendum 1 item 4: an answer may belong to a chapter still ahead.
         File it there, say so, and do not ask for it again. Only forward, and
         never over something they have already written. */
      const spilled = [];
      for (const x of turn.also_file || []) {
        const t = (x?.passage || "").trim();
        if (!t || !byId(x.chapter)) continue;
        if (S.answers[x.chapter]?.passage?.trim()) continue;  // theirs wins
        S.answers[x.chapter] = {
          answer: "",
          passage: t,
          reflection: "",
          notice: "none",
          spill: true,
        };
        spilled.push(byId(x.chapter).bookTitle || byId(x.chapter).title);
      }
      S.lastSpill = spilled;
      save();
    }

    $("t-reflection").textContent = turn.reflection || "";
    $("t-passage").value = declined ? (S.answers[answerKey(step)]?.passage || "") : filed;
    $("t-passage").closest(".iv__passage").hidden = declined;
    $("t-passage-label").textContent = drafted
      ? "Here is a draft. Change anything that is wrong, right in the box."
      : "Filed for the book - edit it until it is right";
    $("t-reflect").hidden = false;
    flag(turn.notice, turn.railFallback);

    save();
    renderExtras(step);
    if (declined) $("t-more").hidden = true;

    const bits = [];
    if (turn.followup && $("t-more").hidden && !drafted) bits.push(drafted ? turn.followup : `One more: ${turn.followup}`);
    if (S.lastSpill?.length) bits.push(`Filed under ${S.lastSpill.join(" and ")} as well.`);
    status.textContent = bits.join("  ");
    renderToc();
    if (declined) $("t-input").select(); else $("t-passage").focus();
  } catch (err) {
    S.drafts[key] = { text: answer, failed: true };
    save();
    renderExtras(step);
    sayFailed(err.body?.message || "That did not go through. Your answer is still in the box.");
  } finally {
    busy = false;
    $("t-send").disabled = $("t-retry").disabled = $("t-more-send").disabled = false;
  }
}

$("t-passage").addEventListener("input", () => {
  const step = steps()[stepIndex()];
  if (!step) return;
  const a = S.answers[answerKey(step)];
  if (a) { a.passage = $("t-passage").value; save(); renderToc(); if (a.added?.length) renderExtras(step); }
});

$("t-next").addEventListener("click", () => {
  const all = steps();
  let i = stepIndex();

  /* "and not ask for it again". A chapter an earlier answer already filled is
     stepped over. It is still in the panel and still editable from there, so
     nothing is hidden - it just is not put to them twice. */
  let next = all[++i];
  const skipped = [];
  while (next && next.id !== "piece" && S.answers[next.id]?.spill
         && S.answers[next.id]?.passage?.trim()) {
    skipped.push(byId(next.id).bookTitle || byId(next.id).title);
    next = all[++i];
  }

  if (!next) { S.cursor = DONE; save(); show("done"); renderDone(); renderToc(); return; }
  S.cursor = next.id;
  S.pieceIdx = next.pieceIdx || 0;
  save(); render();
  if (skipped.length) {
    const st = $("t-status");
    st.dataset.state = "";
    st.textContent = `Skipped ${skipped.join(" and ")} - you answered that already. It is in the panel if you want to change it.`;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
});

$("t-redo").addEventListener("click", () => {
  $("t-reflect").hidden = true;
  $("t-input").focus();
});

$("t-skip").addEventListener("click", () => {
  const all = steps();
  const next = all[stepIndex() + 1];
  if (!next) { S.cursor = DONE; save(); show("done"); renderDone(); return; }
  S.cursor = next.id; S.pieceIdx = next.pieceIdx || 0;
  save(); render();
});

$("back-edit").addEventListener("click", () => {
  S.cursor = CHAPTERS[0].id; save(); render();
});

/* Addendum 3 item 2. The cover title was cut mid-word by a character count.
   It is now derived from the first sentence of the inkling and shown here so
   the team can replace it with whatever they actually call the thing. */
function titleFrom(text, max = 72) {
  let t = String(text || "").replace(/\s+/g, " ").trim();
  const stop = t.search(/[.!?](\s|$)/);
  if (stop > 0) t = t.slice(0, stop);
  if (t.length <= max) return t;
  const clause = t.slice(0, max + 1).lastIndexOf(",");
  if (clause > 20) return t.slice(0, clause);
  const space = t.slice(0, max + 1).lastIndexOf(" ");
  return (space > 0 ? t.slice(0, space) : t.slice(0, max)).replace(/[,;:\s]+$/, "");
}

function prefillTitle() {
  const el = $("bk-title");
  if (!el) return;
  el.value = S.title || titleFrom(mergedPassage(S.answers, "inkling"));
}

$("bk-title")?.addEventListener("input", () => { S.title = $("bk-title").value; save(); });

/* ------------------------------------------------------------- binding */
/* What the book would print that reads like a note to themselves. Looked for
   only where the book looks: the money chapter never reaches it. */
const REVIEWED = ["inkling", "precedent", "people", "place", "ending", "neighbors", "clock"];
const STORY = ["people", "place", "ending"];
function notesInBook() {
  const out = [];
  for (const id of REVIEWED) {
    const a = S.answers[id];
    const parts = String(a?.passage || "").split(/\r?\n/).flatMap((l) => id === "clock" ? [l.trim()] : splitSentences(l));
    const mine = waiting(a).map((x) => x.sentence);
    for (const text of parts) {
      if (!readsLikeANote(text, STORY.includes(id)) && !mine.includes(text)) continue;
      const c = byId(id);
      out.push({ from: c.subtitle || c.bookTitle || c.title, text,
        put: (t) => { a.passage = a.passage.replace(text, () => t).replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim(); } });
    }
  }
  const labels = Object.fromEntries(byId("piece").fields.map((f) => [f.id, f.label]));
  for (const p of S.pieces) {
    for (const f of ["size", "where", "mode", "amount"]) {
      const text = (p[f] || "").trim();
      /* An amount that is not a price prints "to be priced" already. */
      if (!readsLikeANote(text) || (f === "amount" && !isPriced(text))) continue;
      out.push({ from: `${p.name} - ${labels[f]}`, text, put: (t) => { p[f] = t; } });
    }
  }
  return out.filter((x) => !S.reviewed[`${x.from}|${x.text}`]);
}

function renderReview() {
  const items = notesInBook();
  $("review").hidden = !items.length;
  $("review-n").textContent = `${items.length} ${items.length === 1 ? "line reads" : "lines read"} like a note to yourselves`;
  $("review-list").innerHTML = items.map((x, i) => `<li>
    <p class="review__from">${esc(x.from)}</p>
    <textarea id="rv-${i}" rows="1" aria-label="${esc(x.from)}">${esc(x.text)}</textarea>
    <div class="iv__foot">
      <button class="btn btn--small btn--quiet" type="button" data-do="keep" data-i="${i}">Keep it in the book</button>
      <button class="btn btn--small btn--quiet" type="button" data-do="move" data-i="${i}">Move it to the scaffold</button>
    </div></li>`).join("");
  for (const t of $("review-list").querySelectorAll("textarea")) {
    t.addEventListener("input", () => {
      t.closest("li").querySelector('[data-do="keep"]').textContent = "Save this wording";
    });
  }
  for (const b of $("review-list").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      const x = items[+b.dataset.i], now = $(`rv-${b.dataset.i}`).value.trim();
      if (b.dataset.do === "move") { S.toScaffold.push({ from: x.from, text: now || x.text }); x.put(""); }
      else { if (now !== x.text) x.put(now); S.reviewed[`${x.from}|${now}`] = true; }
      save(); renderReview(); renderToc();
      if ($("review").hidden) { $("done-status").textContent = "That is all of them. The book is ready to bind."; $("bind").focus(); }
    });
  }
  return items.length;
}

$("bind").addEventListener("click", () => {
  if (renderReview()) { $("done-status").textContent = ""; $("review").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  bindNow();
});
$("bind-anyway").addEventListener("click", () => bindNow());

async function bindNow() {
  const status = $("done-status");
  const passages = TOC_CHAPTERS
    .filter((c) => c.id !== "piece" && mergedPassage(S.answers, c.id).trim())
    .map((c) => ({ id: c.id, title: c.bookTitle || c.title, text: mergedPassage(S.answers, c.id) }));

  if (passages.length < 3) {
    status.dataset.state = "error";
    status.textContent = "There is not enough of the story yet. Fill in the project, the people and the place at least.";
    return;
  }

  const payload = payloadFrom(S, $("bk-title")?.value || S.title || "");

  try { sessionStorage.setItem("swallowtail.book.payload", JSON.stringify(payload)); } catch {}

  if (OFFLINE) {
    status.textContent = "Binding from your own words...";
    location.href = "book.html?offline=1";
    return;
  }

  $("bind").disabled = $("bind-anyway").disabled = true;
  status.dataset.state = "";
  status.textContent = "Reading the whole thing...";
  try {
    const { id } = await assemble(payload);
    location.href = `book.html?id=${encodeURIComponent(id)}`;
  } catch (err) {
    status.dataset.state = "error";
    status.textContent = err.body?.message || "The binding did not start. Try again shortly.";
    $("bind").disabled = $("bind-anyway").disabled = false;
  }
}

/* ------------------------------------------------- export, import, erase */
function exportFile() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `scarce-swallowtail-interview-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  for (const id of ["tools-status", "ask-status"]) $(id).textContent = `Saved to your downloads as ${a.download}`;
}
$("export").addEventListener("click", exportFile);

$("import").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const o = JSON.parse(await f.text());
    if (!o || o.v !== 1 || typeof o.answers !== "object") throw new Error("shape");
    S = migrate(o);
    save(); render();
  } catch {
    alert("That file is not a Scarce Swallowtail interview.");
  } finally {
    e.target.value = "";
  }
});

$("wipe").addEventListener("click", () => {
  /* Named before it happens, and it is only ever this browser. */
  const n = Object.values(S.answers).filter((a) => (a.passage || "").trim()).length;
  if (!confirm(
    `This erases the whole interview from this browser: ${n} filed ${n === 1 ? "chapter" : "chapters"}` +
    `${S.pieces.length ? ` and ${S.pieces.length} pieces` : ""}. It cannot be undone, and there is no copy anywhere else. ` +
    `Export to a file first if you might want it back.`
  )) return;
  clearAll();
  render();
});

/* Everything this browser holds about a project: the answers, and the bound
   book and ticked scaffold made from them. */
function clearAll() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(BOUND_KEY); localStorage.removeItem(TICKS_KEY); } catch {}
  try { sessionStorage.removeItem("swallowtail.book.payload"); } catch {}
  S = blank();
  for (const id of ["bk-title", "t-input", "t-more-in"]) $(id).value = "";
  for (const id of ["tools-status", "done-status", "t-status"]) $(id).textContent = "";
  $("review").hidden = true;
  save();
}

/* A question with two answers, in the page's own hand. */
function ask(title, text, yes, no, withExport) {
  const d = $("ask");
  $("ask-title").textContent = title; $("ask-text").textContent = text;
  $("ask-yes").textContent = yes; $("ask-no").textContent = no;
  $("ask-export").hidden = !withExport; $("ask-status").textContent = "";
  d.returnValue = "";
  d.showModal();
  return new Promise((r) => d.addEventListener("close", () => r(d.returnValue === "yes"), { once: true }));
}
$("ask-export").addEventListener("click", exportFile);

for (const id of ["fresh", "fresh-done"]) $(id).addEventListener("click", async () => {
  if (!(await ask("Start a new project?",
    "This clears the project in this browser: every answer, the pieces, the title and the bound book. Export it to a file first if you might want it back.",
    "Clear it and start", "Cancel", true))) return;
  clearAll();
  S.cursor = CHAPTERS[0].id;
  save(); render();
  window.scrollTo({ top: 0 });
});

/* ------------------------------------------------------------- start up */
$("engine-state").textContent = OFFLINE ? "engine not wired up - your words, filed as written" : "";
if (S.cursor) $("resume").hidden = false;
render();
