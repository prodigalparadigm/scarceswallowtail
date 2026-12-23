/* The scene list: a book turned into a film.
 *
 * Stage 1, item 3. The film is built from PLAIN DATA shaped like this, so a
 * later stage only has to change the list:
 *
 *   { label, full, empty?, lines[], marks[], move{from,to,ox,oy}, still? }
 *
 * Two rules do most of the work here.
 *
 * ITEM 2: the film is made from the DONOR'S BOOK and never the scaffold.
 * Nothing from the money chapter or the team page can reach it. That is not
 * a promise about care, it is a property of the input: this module is handed
 * the book's pages, and the book has no money page in it at all.
 *
 * ITEM 5: a caption is the team's own sentence, whole, or it is not shown.
 * The lines are taken from that page's own passage in order, and then
 * CHECKED against the passage before they are returned. A line that is not
 * found verbatim is dropped. Nothing here shortens a sentence, joins two, or
 * writes one.
 */

import { splitSentences, ledgerCards, clockCards } from "./bookpages.js";

/* The house engravings, one per chapter, chosen by chapter and never at
   random. A book with no drawn plates still plays and still looks
   deliberate. */
export const HOUSE_PLATES = {
  cover: "assets/hero.webp",
  people: "assets/migration.webp",
  place: "assets/hero.webp",
  ending: "assets/psyche.webp",
  neighbors: "assets/flyer.webp",
  ledger: "assets/box.webp",
  clock: "assets/lifecycle.webp",
};

/* Which chapter's passage a page's captions may be drawn from. A page kind
   that is not here gets no captions, which is how the ledger and the clock
   end up as still cards of their own content. */
const PAGE_SOURCE = {
  people: "people",
  place: "place",
  ending: "ending",
  neighbors: "neighbors",
};

const LABEL = {
  people: "The people",
  place: "A day there",
  ending: "The better ending",
  neighbors: "The neighbors",
  ledger: "What it takes",
  clock: "The clock",
};

/* Whole sentences, in the order they were written.
 *
 * This used to split on any stop followed by a space, which cut a caption in
 * the middle of "Dr. Perkins". bookpages.js already had the careful splitter
 * - it handles abbreviations, single initials and stops inside quotations -
 * and the fix is to USE it rather than grow a second one here that drifts
 * away from it. The film and the book now break sentences the same way,
 * because they break them with the same function. */
export function sentences(text) {
  return splitSentences(String(text || "").split(/\n\s*\n/).join(" "));
}

/* A caption has to be a line, not a fragment. Two words under a picture
   reads as a mistake, so anything shorter than three is dropped rather than
   shown. Enforced where captions are chosen AND again where they are put on
   screen, because an example ships its own and never passes through here. */
export const CAPTION_MIN_WORDS = 3;
export function longEnough(line) {
  return String(line || "").trim().split(/\s+/).filter(Boolean).length >= CAPTION_MIN_WORDS;
}

/* ITEM 5's check, as a function so a test can run it. A line counts only if
   the passage contains it exactly. */
export function isVerbatim(line, passage) {
  if (!line) return false;
  const norm = (s) => String(s).replace(/\s+/g, " ").trim();
  return norm(passage).includes(norm(line));
}

/* A slow drift, alternating in and out so two scenes running together never
   move the same way. Kept because a scene list that carries no shot grammar
   must still play exactly as it did (addendum 5, check 6). */
function drift(i) {
  const out = i % 2 === 0;
  const spots = [["38%", "42%"], ["62%", "48%"], ["50%", "35%"], ["45%", "60%"]];
  const [ox, oy] = spots[i % spots.length];
  return out
    ? { from: 1.02, to: 1.10, ox, oy }
    : { from: 1.10, to: 1.02, ox, oy };
}

/* ------------------------------------------------- addendum 5, part B
 * SHOT GRAMMAR. A shot says how close we are, how the camera moves, and
 * where the eye should rest. All three are optional everywhere: a scene
 * without them is played by the old drift, which is what keeps every scene
 * list written before today playing exactly as it did.
 */
export const FRAMINGS = ["wide", "medium", "close"];
export const CAMERAS = ["push", "pull", "pan-left", "pan-right", "hold"];

/* Plates are stored around 1800 pixels wide, so 1.34 is the ceiling. Past it
   the picture is being enlarged past what was drawn. */
export const SCALE = {
  wide:   [1.00, 1.06],
  medium: [1.10, 1.18],
  close:  [1.24, 1.34],
};
export const PAN_PERCENT = 4;

/* B3. A book with no drawn plates still gets a plan, by rule and without an
   engine call. DETERMINISTIC on purpose: the same book must always play the
   same film, so nothing here is random.

     - the first picture opens close and pulls back
     - the last picture before the closing card is wide and holds
     - in between, a four-move cycle, which can never put the same camera
       move on two scenes in a row and never lands on hold

   `i` counts PICTURE scenes only; a still card does not move at all. */
const CYCLE = ["push", "pan-left", "pull", "pan-right"];
export function housePlan(i, last) {
  if (i === 0) return { framing: "close", camera: "pull" };
  if (last > 0 && i === last) return { framing: "wide", camera: "hold" };
  return { framing: i % 2 ? "medium" : "wide", camera: CYCLE[(i - 1) % CYCLE.length] };
}

/* B6's guard, which stage 1 needs too: a shot that arrives malformed must
   fall back rather than throw. Checked FIELD BY FIELD, so one bad value
   does not throw away two good ones. */
export function focusOk(f) {
  return !!f && typeof f.x === "number" && typeof f.y === "number" &&
    f.x >= 0 && f.x <= 100 && f.y >= 0 && f.y <= 100 &&
    Number.isFinite(f.x) && Number.isFinite(f.y);
}
export function shotOf(scene, i, last) {
  const plan = housePlan(i, last);
  const s = scene || {};
  return {
    framing: FRAMINGS.includes(s.framing) ? s.framing : plan.framing,
    camera: CAMERAS.includes(s.camera) ? s.camera : plan.camera,
    focus: focusOk(s.focus) ? s.focus : null,
  };
}

/* B2. The move the player writes, derived from the shot. A pan holds one
   scale and slides the picture across by about four percent of its width;
   the scale it holds is the far end of the range, so there is overscan to
   slide into and no empty edge appears. */
export function moveOf(shot) {
  const [lo, hi] = SCALE[shot.framing] || SCALE.medium;
  const ox = shot.focus ? `${shot.focus.x}%` : "50%";
  const oy = shot.focus ? `${shot.focus.y}%` : "50%";
  const half = PAN_PERCENT / 2;
  if (shot.camera === "push") return { from: lo, to: hi, ox, oy, x0: 0, x1: 0 };
  if (shot.camera === "pull") return { from: hi, to: lo, ox, oy, x0: 0, x1: 0 };
  if (shot.camera === "hold") return { from: lo, to: lo, ox, oy, x0: 0, x1: 0 };
  /* A camera panning right makes the picture travel left. */
  const d = shot.camera === "pan-right" ? -1 : 1;
  return { from: hi, to: hi, ox, oy, x0: -half * d, x1: half * d };
}

/* B5. A scene lasts as long as its words need: a long second sentence was
   being cut off by a flat eleven seconds. Four seconds, plus a third of a
   second a word, held between eight and sixteen. A still card holds longer
   because it carries a table to be read rather than a sentence. */
export const STILL_MS = 15000;
export function durFor(scene) {
  if (scene && scene.dur) return scene.dur;
  if (scene && scene.still) return STILL_MS;
  const words = (scene?.lines || []).filter(longEnough)
    .join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(8000, Math.min(16000, Math.round(4000 + 350 * words)));
}

/**
 * @param pages   what buildBook() returned - the DONOR'S book, never the scaffold
 * @param payload the bound payload, for the passages and the still cards
 * @returns {Array} the scene list
 */
export function scenesFrom(pages, payload) {
  /* An example may ship its own plates and its own scene list. Nothing else
     does, and a team's own book never has one. */
  if (payload.film?.length) return payload.film;

  const passageOf = (id) =>
    payload.passages?.find((p) => p.id === id)?.text || "";

  /* A cursor per chapter, so two pages of the same chapter take different
     sentences instead of repeating the first two. */
  const taken = {};
  const scenes = [];

  for (const [i, page] of (pages || []).entries()) {
    /* The about-the-book pages are furniture; the title and closing cards
       below carry what they say. */
    if (["cover", "notes", "colophon"].includes(page.kind)) continue;

    const still = page.kind === "ledger" || page.kind === "clock";
    const srcId = PAGE_SOURCE[page.kind];
    const passage = srcId ? passageOf(srcId) : "";

    let lines = [];
    if (passage) {
      const all = sentences(passage);
      const from = taken[srcId] || 0;
      lines = all.slice(from, from + 2);
      taken[srcId] = from + lines.length;
      /* ITEM 5. Checked, not trusted. */
      lines = lines.filter((l) => isVerbatim(l, passage)).filter(longEnough);
    }

    /* A whole table does not fit in a picture frame: its headings broke
       mid-word and its last rows were cut off. The film shows the same rows a
       few words at a time, and each card is a scene. */
    if (still) {
      const cards = page.kind === "ledger" ? ledgerCards(payload.pieces) : clockCards(payload);
      for (const html of cards.length ? cards : [""]) {
        const n = html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
        scenes.push({ label: page.title || LABEL[page.kind] || "", kind: page.kind, lines: [],
          marks: page.marks || [], still, move: null, html,
          dur: html ? Math.max(4500, Math.min(STILL_MS, 2500 + 350 * n)) : undefined });
      }
      continue;
    }

    scenes.push({
      label: page.title || LABEL[page.kind] || "",
      kind: page.kind,
      full: HOUSE_PLATES[page.kind] || HOUSE_PLATES.cover,
      lines,
      marks: page.marks || [],
      /* ITEM 6: the ledger and the clock are still cards, above, because words
         that drift cannot be read. Everything else moves. */
      still,
      move: drift(scenes.length),
    });
  }

  /* B3. Now that the whole list is known, give every PICTURE scene its place
     in the plan - the first and the last are fixed points, so neither can be
     chosen until we know where the end is. Still cards are skipped entirely
     because they do not move. The derived move replaces the plain drift. */
  const pics = scenes.filter((x) => !x.still);
  pics.forEach((sc, i) => {
    const shot = shotOf(sc, i, pics.length - 1);
    sc.framing = shot.framing;
    sc.camera = shot.camera;
    sc.move = moveOf(shot);
  });

  /* B5. A scene lasts as long as its words need. */
  for (const sc of scenes) sc.dur = durFor(sc);

  return scenes;
}

/* ITEM 9. The film closes on her line. */
export const CLOSING_LINE =
  "Before you ask people for money, you have to have the complete story.";
