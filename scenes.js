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

/* Whole sentences, in the order they were written. */
export function sentences(text) {
  return String(text || "")
    .split(/\n\s*\n/).join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/* ITEM 5's check, as a function so a test can run it. A line counts only if
   the passage contains it exactly. */
export function isVerbatim(line, passage) {
  if (!line) return false;
  const norm = (s) => String(s).replace(/\s+/g, " ").trim();
  return norm(passage).includes(norm(line));
}

/* A slow drift, alternating in and out so two scenes running together never
   move the same way. */
function drift(i) {
  const out = i % 2 === 0;
  const spots = [["38%", "42%"], ["62%", "48%"], ["50%", "35%"], ["45%", "60%"]];
  const [ox, oy] = spots[i % spots.length];
  return out
    ? { from: 1.02, to: 1.10, ox, oy }
    : { from: 1.10, to: 1.02, ox, oy };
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
      lines = lines.filter((l) => isVerbatim(l, passage));
    }

    scenes.push({
      label: page.title || LABEL[page.kind] || "",
      kind: page.kind,
      full: HOUSE_PLATES[page.kind] || HOUSE_PLATES.cover,
      lines,
      marks: page.marks || [],
      /* ITEM 6: the ledger and the clock are still cards, readable, with no
         drift. Their content is a table, and a table that drifts cannot be
         read. */
      still,
      move: still ? null : drift(scenes.length),
    });
  }
  return scenes;
}

/* ITEM 9. The film closes on her line. */
export const CLOSING_LINE =
  "Before you ask people for money, you have to have the complete story.";
