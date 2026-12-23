/* The book's pages, as pure functions.
 *
 * Split out of book.js so the film can build the same pages without
 * importing the book PAGE - book.js wires up buttons that exist only on
 * book.html, and importing it from film.html threw on the first one. The
 * split is the fix and also the right shape: these functions take a book
 * and a payload and return pages, and touch no DOM.
 */

import { TO_BE_PRICED, WHERE_TO_LOOK, SCAFFOLD_BASE, isPriced, isNonAnswer, clockRows } from "./spine.js";

const PLATE = {
  cover: "assets/hero.webp",
  inkling: "assets/lifecycle.webp",
  precedent: "assets/flyer.webp",
  people: "assets/migration.webp",
  place: "assets/hero.webp",
  ending: "assets/psyche.webp",
  ledger: "assets/box.webp",
  clock: "assets/lifecycle.webp",
  scaffold: "assets/ouroboros.webp",
  neighbors: "assets/flyer.webp",
};

/* Each picture's own shape, so its frame can be the picture's size. */
const SHAPE = {
  "assets/hero.webp": [1672, 941], "assets/lifecycle.webp": [1800, 712],
  "assets/migration.webp": [1024, 1536], "assets/psyche.webp": [1024, 1536],
  "assets/ouroboros.webp": [1254, 1254], "assets/box.webp": [1536, 1024], "assets/flyer.webp": [280, 210],
};

const MARKS = {
  composite: { cls: "mark--composite", text: "composite" },
  imagining: { cls: "mark--imagining", text: "an imagining" },
  estimate: { cls: "mark--estimate", text: "estimate, not a quote" },
};

/* Addendum 3 item 8. A value the team typed gets dropped into the middle of
   one of our sentences, so "Nine years" came out as "Theirs took Nine years."
   Lower the first letter unless it looks like a name or an acronym. */
function midSentence(v) {
  const t = String(v || "").trim();
  if (!t) return t;
  if (/^[A-Z]{2,}/.test(t)) return t;                 // ACRONYM
  if (/^[A-Z][a-z]+\s+[A-Z]/.test(t)) return t;       // Looks Like A Name
  if (/^[A-Z](\s|$|')/.test(t)) return t;             // a lone capital: "I do not know yet"
  return t[0].toLowerCase() + t.slice(1);
}

/* "The land, The faculty for the first five years" was a join with a comma
   and a stray capital in the middle of a sentence. */
function joinList(items) {
  const xs = items.map((x, i) => (i === 0 ? String(x) : midSentence(x)));
  if (xs.length <= 1) return xs[0] || "";
  return xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Fixes brief A7. There is a market figure for land, for a building and for
   a wage. There is no market figure for an endowment or a residency
   programme, and printing one invites a team to go looking for a number
   that does not exist. Where there is nowhere to look, the book says "to be
   priced" and stops. */
function whereToLook(name) {
  const n = String(name || "").toLowerCase();
  /* The thing being bought decides, so "insurance for the building" is
     insurance and "tools for the staff" are tools. */
  if (/\b(insurance|insure|liability)/.test(n)) return WHERE_TO_LOOK.insurance;
  if (/\b(permits?|licen[cs]es?|zoning|planning permission)\b/.test(n)) return WHERE_TO_LOOK.permit;
  if (/\b(website|software|app|database|booking system|phone line|internet)\b/.test(n)) return WHERE_TO_LOOK.software;
  if (/\b(vans?|trucks?|bus|buses|vehicles?|trailers?|cars?)\b/.test(n)) return WHERE_TO_LOOK.vehicle;
  if (/\b(print|flyers?|signs?|signage|notebooks?|paper|leaflets?|posters?|stationery|sign.?(out|in) )/.test(n)) return WHERE_TO_LOOK.print;
  if (/\b(tools?|shel(f|ves|ving)|racks?|locks?|equipment|furniture|tables?|chairs?|beds?|lights?|lighting|lumber|materials|hardware|ovens?|stoves?|fridges?|computers?|benches|bins|supplies)\b/.test(n)) return WHERE_TO_LOOK.equipment;
  if (/\b(staff|salar|wage|nurse|hire|payroll|personnel|faculty|teacher|tutor|doctor|clinician|warden|caretaker|coordinator|manager)/.test(n)) return WHERE_TO_LOOK.staffing;
  if (/\b(sheds?|greenhouses?|barns?|garages?|cabins?|polytunnels?)\b/.test(n)) return WHERE_TO_LOOK.shed;
  if (/\b(land|acres?|acreage|sites?|lots?|parcels?|property)\b/.test(n)) return WHERE_TO_LOOK.land;
  if (/\b(build|construct|renovat|fit.?out|architect|hospital|school|clinic|office|ward\b)/.test(n)) return WHERE_TO_LOOK.construction;
  return null;
}

/* ------------------------------------------------------------ the pages
 * TWO DOCUMENTS, and they must not mix.
 *
 * THE BOOK is for the donor. It is the story, what it costs and when, and it
 * ends at the colophon. Nothing in it says who the team is going to ask for
 * what, because handing someone a document that contains the plan for
 * approaching them is the one mistake this whole tool exists to prevent.
 *
 * THE SCAFFOLD is for the team. It lives on its own route, prints on its own,
 * and every page of it is marked "for the team, not the donor".
 *
 * The page order of the book is fixed by Addendum 3 item 1 and ends at the
 * colophon. There is deliberately no closing page addressed to the donor: the
 * addendum allows one but its page list does not include it and says "it ends
 * there", and adding an unasked-for page to a donor-facing document is the
 * worse mistake. To add one, put it back just before the notes page.
 */
export function buildBook(book, payload) {
  const pages = [];
  const P = (o) => pages.push(o);

  /* Fixes brief A5: one picture per CHAPTER OPENING, not one per page.
     Twenty pages of the same three butterflies reads as filler. */
  const opened = new Set();
  const plateFor = (kind) => {
    if (opened.has(kind)) return null;
    opened.add(kind);
    return PLATE[kind] || null;
  };

  const run = (list, kind, kicker, marks) => {
    for (const p of list || []) {
      P({ kind, kicker, title: p.title, body: p.captions,
          plate: plateFor(kind), marks });
    }
  };

  P({
    kind: "cover",
    kicker: "Scarce Swallowtail",
    title: bookTitle(book, payload),
    body: [book.cover_line || ""],
    plate: PLATE.cover,
    marks: [],
  });

  /* Fixes brief A2, the most important on the list: the reader was never
     told what the project is. The book went cover to people. */
  run(book.inkling_pages, "inkling", "The project", []);
  run(book.precedent_pages, "precedent", "Has someone already done it", []);

  run(book.people_pages, "people", "The people it serves", ["composite"]);
  run(book.place_pages, "place", "A day in the finished place", ["composite", "imagining"]);
  run(book.ending_pages, "ending", "The better ending", ["composite", "imagining"]);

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

  P({ kind: "notes", kicker: "About this book", title: "Three marks, and what they mean", marks: [] });
  P({ kind: "colophon", kicker: "Colophon", title: "How this book was made", marks: [] });
  return pages;
}

export function buildScaffold(book, payload) {
  const pages = [];
  const P = (o) => pages.push(o);

  /* The money chapter is already a list of "role - what you would ask of
     them", so a team that answered it has said this once. Falling back to it
     means they are not asked to type the same table twice. */
  const asks = parseAsks(payload.asks || payload.money);
  if (asks.total) {
    P({ kind: "asks", kicker: "For the team, not the donor", title: "Who to talk to, and in what order",
        asks, marks: [] });
  }

  const base = SCAFFOLD_BASE[payload.fork] || SCAFFOLD_BASE.unsure;
  P({
    kind: "scaffold",
    kicker: "For the team, not the donor",
    title: base.heading,
    items: base.items,
    lede: base.lede || "",
    systemNote: base.systemNote || "",
    extra: book.scaffold_items || [],
    toPrice: (payload.pieces || []).filter((p) => !isPriced(p.amount))
      .map((p) => { const w = whereToLook(p.name); return w ? `${p.name} - ${w}` : `${p.name} - to be priced`; }),
    notes: (payload.teamNotes || []).map((x) => `${x.from}: ${x.text}`),
    plate: PLATE.scaffold,
    marks: [],
  });
  return pages;
}

/* Addendum 3 item 2. The cover title was cut by character count and came out
   mid-word. Take the first sentence or clause instead, and never break a
   word. The team can also type their own at binding, which wins. */
export function bookTitle(book, payload) {
  const given = String(payload.title || "").trim();
  if (given) return given;
  return titleFrom(book.title || payload.project || "The project");
}

export function titleFrom(text, max = 72) {
  let t = String(text || "").replace(/\s+/g, " ").trim();
  /* First sentence. */
  const stop = t.search(/[.!?](\s|$)/);
  if (stop > 0) t = t.slice(0, stop);
  if (t.length <= max) return t;
  /* Then the last clause boundary that fits. */
  const clause = t.slice(0, max + 1).lastIndexOf(",");
  if (clause > 20) return t.slice(0, clause);
  /* Then the last whole word. A word is never cut in half. */
  const space = t.slice(0, max + 1).lastIndexOf(" ");
  return (space > 0 ? t.slice(0, space) : t.slice(0, max)).replace(/[,;:\s]+$/, "");
}

/* Addendum 3 item 4. One line per ROLE, not one per typed line. The same
   role turning up twice with different asks was printing twice and reading
   like a contradiction. Roles are merged, their asks collected, and each
   role sits in the section of the EARLIEST thing it is asked for, because
   the whole point of the ordering is what you do first. */
function parseAsks(text) {
  const ORDER = ["advice", "introduction", "goods", "money"];
  const byRole = new Map();

  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/^[\s\-\u2022*\d.)]+/, "").trim().replace(/[.;,]+$/, "");
    if (!line) continue;

    /* Role and ask split on the LAST dash, which is how the placeholder asks
       for it. No dash means the whole line is the role. */
    const cut = Math.max(line.lastIndexOf(" - "), line.lastIndexOf(" \u2013 "));
    const role = (cut > 0 ? line.slice(0, cut) : line).trim();
    const tail = (cut > 0 ? line.slice(cut + 3) : "").toLowerCase();

    /* A line may name more than one: "advice and introductions" is two asks,
       and taking only the first would have silently dropped the other. */
    const found = [];
    if (/advice|advis/.test(tail)) found.push("advice");
    if (/introduc/.test(tail)) found.push("introduction");
    if (/\b(space|goods|in.kind|use of|room|hall|venue|supplies|materials|equipment)\b/.test(tail)) found.push("goods");
    if (/money|funding|gift|cash|particip/.test(tail)) found.push("money");

    const key = role.toLowerCase().replace(/^(the|a|an)\s+/, "");
    if (!byRole.has(key)) byRole.set(key, { role, asks: new Set(), said: [] });
    /* Anything on the line beyond the plain ask is kept in their words.
       It used to be dropped, and a question the team had asked went with it. */
    const rest = tail.replace(/\b(advice|introductions?|space|goods|money|and|or|an?|the)\b|[^a-z]+/g, "");
    if (rest) byRole.get(key).said.push(line.slice(cut + 3).trim());
    for (const f of found) byRole.get(key).asks.add(f);
  }

  const out = { advice: [], introduction: [], goods: [], money: [], unsorted: [], total: byRole.size };
  for (const { role, asks, said } of byRole.values()) {
    const ordered = ORDER.filter((a) => asks.has(a));
    if (!ordered.length) { out.unsorted.push({ role, asks: [], said }); continue; }
    out[ordered[0]].push({ role, asks: ordered, said });
  }
  return out;
}

const tick = (key, html) =>
  `<li><label><input type="checkbox" data-tick="${esc(key)}"><span>${html}</span></label></li>`;

function asksHtml(a) {
  const label = { advice: "advice", introduction: "an introduction", goods: "space or goods", money: "money" };
  const line = (x) => {
    const rest = x.asks.slice(1);
    return `${esc(x.role)}<em style="color:var(--color-text-muted)"> - ${esc(label[x.asks[0]] || "not yet decided")}` +
      (rest.length ? `, then ${esc(rest.map((r) => label[r]).join(" and "))}` : "") + `</em>` +
      (x.said?.length ? `<br><em style="color:var(--color-text-muted);font-size:var(--text-xs)">In your words: ${esc(x.said.join("; "))}</em>` : "");
  };
  const block = (heading, when, items) => items.length
    ? `<h3>${esc(heading)}</h3><p style="color:var(--color-text-muted);font-size:var(--text-xs);margin-top:var(--space-1)">${esc(when)}</p>
       <ul>${items.map((i) => tick(i.role, line(i))).join("")}</ul>`
    : "";
  return `<div class="scaffold">
    ${block("Ask for advice", "First, with a draft in your hand.", a.advice)}
    ${block("Ask for an introduction", "Also first. An introduction costs the person nothing and is worth more than a list.", a.introduction)}
    ${block("Ask for space or goods", "Next. A gift in kind counts the same as cash.", a.goods)}
    ${block("Ask for money", "Last, with the finished book.", a.money)}
    ${block("Not yet decided", "Say which of the four each of these is before you go.", a.unsorted)}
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

export function ledgerTable(pieces) {
  return ledgerHtml(pieces);
}

function ledgerHtml(pieces) {
  const rows = pieces.map((p) => {
    const known = isPriced(p.amount);
    const no = /^no$/i.test(String(p.sustains || "").trim());
    return `<tr>
      <td data-label="Piece">${esc(p.name)}${p.where ? `<br><em style="color:var(--color-text-muted);font-size:var(--text-xs)">${esc(p.where)}</em>` : ""}</td>
      <td data-label="How many at once">${esc(p.size || "")}</td>
      <td data-label="In kind or purchase">${esc(p.mode || "")}</td>
      <td data-label="Covers its costs">${no ? '<span class="tbp">never pays for itself</span>' : esc(p.sustains || "")}</td>
      <td class="num" data-label="How much">${known
        ? esc(p.amount)
        : (() => { const w = whereToLook(p.name);
            return `<span class="tbp">${w ? esc(TO_BE_PRICED) : "to be priced"}</span>` +
                   (w ? `<br><em style="font-size:var(--text-xs)">${esc(w)}</em>` : ""); })()}</td>
    </tr>`;
  }).join("");

  const unpriced = pieces.filter((p) => !isPriced(p.amount)).length;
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
    ${unpriced ? `${unpriced} of these ${unpriced === 1 ? "is" : "are"} not priced yet, and the book says so rather than guess. Where a row names somewhere to look, that is where a real figure can be found.` : ""}
  </p>
  ${forever.length ? `<p class="page__panel-note" style="max-width:none;margin-top:var(--space-3)">
    <strong>${esc(joinList(forever.map((p) => p.name)))}</strong>
    ${forever.length === 1 ? "never covers its own costs" : "never cover their own costs"}.
    That is a different ask from a building: it needs funding that does not end, and a donor should be told so here rather than discover it in year three.
  </p>` : ""}`;
}

/* Addendum 2 item 13. The years are counted back HERE, from the opening
   year the team gave, so the arithmetic is never the model's and never
   wrong. A line without a year to sit against is still shown, under the
   table, rather than silently dropped. */
export function clockTable(payload) {
  return clockHtml(payload);
}

function clockHtml(payload) {
  const lines = String(payload.clock || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

  /* A row may name its own year - "2031 - the dean is hired" - and otherwise
     it is the year before the row above it. Projects do not have something
     happen in every single year, and forcing a consecutive count would have
     printed years nobody claimed. */
  const read = clockRows(payload.clockYear, payload.clock);
  if (!read.length) {
    return `<div class="page__body">${lines.map((x) => `<p>${esc(x)}</p>`).join("") ||
      "<p>No date was given.</p>"}</div>`;
  }

  const rows = read.map((r) => `<tr><td class="num">${r.year}</td><td>${r.open ? `<strong>${esc(r.text)}</strong>` : esc(r.text)}</td></tr>`);

  return `<table class="ledger">
      <thead><tr><th style="text-align:right">By the end of</th><th>This has to be true</th></tr></thead>
      <tbody>${rows.join("")}</tbody>
    </table>
    ${!isNonAnswer(payload.clockPrecedent) ? `<p class="page__panel-note" style="max-width:none;margin-top:var(--space-4)">
      Somebody has already built one. How long theirs took: ${esc(midSentence(payload.clockPrecedent))}</p>` : ""}`;
}

const notesHtml = (payload) => `
  <div class="page__body">
    <p><span class="mark mark--composite">composite</span> The people in this book are not real people. Each is made from what the team knows about many people like them, and no real person is identifiable in any of them.</p>
    <p><span class="mark mark--imagining">an imagining</span> The pages that describe the finished place describe something that does not exist yet. They are written as an imagining, not as a report.</p>
    <p><span class="mark mark--estimate">estimate, not a quote</span> Nothing in the ledger is a quote. Every figure came from the team, and every gap says so plainly rather than being filled in.</p>
    ${payload.filmPage ? `<p>The panes of the little film carry the first two marks where they apply. They are drawn by the site's own engraving engine, designed with Claude Opus 5.6. They are not sourced images, and nobody in them is a real person.</p>` : ""}
  </div>`;

function colophonHtml(payload) {
  const d = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `<div class="page__body">
    <p>Interviewed and bound by Scarce Swallowtail on ${esc(d)}. The fork chosen at the start was
      ${payload.fork === "patronage" ? "patronage: part of the value comes from a named champion"
        : payload.fork === "barnraising" ? "a barn-raising: the community owns it, at least emotionally"
        : "still open"}.</p>
    <p>${payload.boundBy === "engine"
      ? "The story in this book came from the team that sat the interview. The tool shaped their answers into pages, and wrote the page titles and the line on the cover."
      : "The story in this book is in the words of the team that sat the interview. The tool laid it out in pages."} No figure appears that they did not give.
      Nothing was looked up, and no person was researched or profiled.</p>
    <p style="color:var(--color-text-muted);font-size:var(--text-sm)">${payload.filmPage
      ? `No pictures are drawn in the book itself. Its panels are frames and its plates are the site's own engravings. The little film is drawn: every pane is cut, line by line, by the site's own procedural engraving engine, designed with Claude Opus 5.6. None is a sourced image. They are concept sketches, here to get people dreaming and not to replace an artist.`
      : `The pictures are the site's own engravings. None was drawn for this project.`}</p>
  </div>`;
}

export function pageHtml(p, payload) {
  const head = `<p class="page__kicker">${esc(p.kicker)}</p>` +
    (p.title ? `<h2 class="page__title">${esc(p.title)}</h2>` : "");

  if (p.kind === "ledger") return head + ledgerHtml(p.pieces) + marksHtml(p.marks);
  if (p.kind === "clock") return head + clockHtml(payload) + marksHtml(p.marks);
  if (p.kind === "asks") return head + asksHtml(p.asks) + marksHtml(p.marks);
  if (p.kind === "notes") return head + notesHtml(payload);
  if (p.kind === "colophon") return head + colophonHtml(payload);
  if (p.kind === "scaffold") {
    const list = (xs) => `<ul>${xs.map((i) => tick(i, esc(i))).join("")}</ul>`;
    return head +
      /* Her words, verbatim, first on the page. Not a checklist item, not
         paraphrased, not punctuated into house style. */
      (p.lede ? `<blockquote class="scaffold__lede">${esc(p.lede)}</blockquote>` : "") +
      `<div class="scaffold">${list(p.items)}` +
      (p.extra?.length ? `<h3>For this project in particular</h3>${list(p.extra)}` : "") +
      (p.toPrice?.length ? `<h3>Still to price, and where to look</h3>${list(p.toPrice)}` : "") +
      (p.notes?.length ? `<h3>To settle, moved here from the book</h3>${list(p.notes)}` : "") +
      `</div>` +
      (p.systemNote ? `<p class="scaffold__system">${esc(p.systemNote)}</p>` : "") +
      marksHtml(p.marks);
  }

  let body = (p.body || []).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join("");

  /* Fixes brief A6. The team answers "help, compete, or need as a partner"
     in the same box as the rest, and it was running on as the paragraph's
     last sentence. It is a verdict, so it is set as one. */
  if (p.kind === "neighbors") {
    body = body.replace(
      /<p>([^<]*?)(Help, compete,? or need as a partner:?\s*)([^<]*)<\/p>/i,
      (m, before, label, verdict) =>
        (before.trim() ? `<p>${before.trim()}</p>` : "") +
        `<p class="verdict"><span>Help, compete, or need as a partner</span>${esc(verdict.trim().replace(/\.$/, ""))}</p>`);
  }
  const panel = p.plate
    ? `<div class="page__panel" style="--w:${SHAPE[p.plate][0]};--h:${SHAPE[p.plate][1]}"><img src="${p.plate}" alt=""></div>`
    : "";

  return head + `<div class="page__body">${body}</div>` + panel + marksHtml(p.marks);
}

/* Sentences, for a binder that must not cut one in half.
 *
 * Fixes brief A1. The old splitter broke on any period followed by a space,
 * so a page ended "Hi I'm Dr." and the next began "Perkins, and this is Dr.
 * Guest". A period after an abbreviation or an initial is not the end of a
 * sentence, and a period inside a quotation does not end one either until
 * the quotation closes.
 */
/* Mt and No joined the list on 4 Dec 2026, at her word. Case matters: "No"
   is the one that means number, so "he said no." still ends a sentence. */
/* Fifteen more titles joined on 4 Dec 2026, at her word: the clergy, the
   services and the elected. Case still matters for every one of them - that
   is what keeps "No" meaning number rather than refusal, and it is why a
   plain lowercase word ending a sentence is unaffected by any of this. */
const ABBREV = new RegExp("\\b(" + [
  "Dr", "Mr", "Mrs", "Ms", "Messrs", "St", "Mt", "No", "Prof", "Rev", "Sr", "Jr",
  "Fr", "Bro", "Msgr",                                     /* clergy */
  "Capt", "Lt", "Sgt", "Col", "Gen", "Cmdr",               /* services */
  "Gov", "Sen", "Rep", "Hon", "Supt", "Pres",              /* office */
  "vs", "etc", "e\\.g", "i\\.e",
  "[A-Z]",                                                 /* a single initial */
].join("|") + ")$");

export function splitSentences(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  const CLOSERS = "”\"')]";
  const out = [];
  let start = 0, quote = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "“") { quote++; continue; }
    if (c === "”") { quote = Math.max(0, quote - 1); continue; }
    if (c === '"') { quote = quote ? 0 : 1; continue; }
    if (!".!?".includes(c)) continue;

    /* A closing quote or bracket rides along with the stop: `..." That` ends
       a sentence even though the stop itself sat inside the quotation. */
    let j = i + 1, closed = false;
    while (j < t.length && CLOSERS.includes(t[j])) {
      if (t[j] === "”" || t[j] === '"') closed = true;
      j++;
    }
    if (quote && !closed) continue;                    // still inside a quotation
    if (j < t.length && t[j] !== " ") continue;        // "3.5", "e.g.x"
    if (ABBREV.test(t.slice(start, i))) continue;      // Dr. Mr. J.
    /* A stop followed by a LOWERCASE word did not end a sentence, whatever
       the word before it was. This is what carries the abbreviations nobody
       listed: "40 min. away" stays one sentence without "min" having to be
       known. Text here is whitespace-normalised, so the next word begins
       one character past the space. */
    if (j < t.length && /^[a-z]/.test(t.slice(j + 1, j + 2))) continue;
    if (closed) quote = 0;
    out.push(t.slice(start, j).trim());
    start = j;
  }
  const tail = t.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

/* About as much as a page holds before it has to run on. Measured against
   the card, not guessed: the page is a 5:7 card at readable type. */
const PAGE_CHARS = 520;

/* Fixes brief A3 and A4: one page per PASSAGE, not per two sentences, and a
 * person gets their own page with their own heading.
 *
 * A passage may name its own pages with a "## Heading" line. Where it does,
 * each heading is a page. Where it does not, the whole passage is one page,
 * and only runs on to a second when it is genuinely too long for the card -
 * and then it carries the same heading with "continued".
 */
export function pageify(text, title) {
  const raw = String(text || "").trim();
  if (!raw) return [];

  const sections = [];
  let cur = { heading: title, paras: [] };
  for (const block of raw.split(/\n\s*\n/)) {
    const b = block.trim();
    if (!b) continue;
    const h = b.match(/^##\s+(.+)$/m);
    if (h && /^##\s/.test(b)) {
      if (cur.paras.length) sections.push(cur);
      cur = { heading: h[1].trim(), paras: [] };
      const rest = b.replace(/^##\s+.+$/m, "").trim();
      if (rest) cur.paras.push(rest);
      continue;
    }
    cur.paras.push(b);
  }
  if (cur.paras.length) sections.push(cur);

  const pages = [];
  for (const sec of sections) {
    let run = [], len = 0, first = true;
    const flush = () => {
      if (!run.length) return;
      pages.push({
        title: first ? (sec.heading || "") : `${sec.heading || ""} continued`.trim(),
        captions: run.slice(),
      });
      first = false; run = []; len = 0;
    };
    for (const para of sec.paras) {
      if (len && len + para.length > PAGE_CHARS) flush();
      run.push(para); len += para.length;
    }
    flush();
  }
  return pages;
}

export function offlineBook(payload) {
  const find = (id) => payload.passages?.find((p) => p.id === id)?.text || "";
  return {
    title: payload.title || titleFrom(find("inkling") || "The project"),
    cover_line: payload.coverLine || "Told end to end, before anybody was asked for money.",
    inkling_pages: pageify(payload.inkling || find("inkling"), "The project"),
    precedent_pages: pageify(payload.precedent || "", "Has someone already done it"),
    people_pages: pageify(find("people"), "The people"),
    place_pages: pageify(find("place"), "A day there"),
    ending_pages: pageify(find("ending"), "The better ending"),
    scaffold_items: [],
  };
}

/* The film's own version of the two tables: one thing at a time, large enough
   to read across a room. A long list shares cards rather than running on. */
const share = (xs, most) => {
  const per = Math.max(1, Math.ceil(xs.length / most));
  return Array.from({ length: Math.ceil(xs.length / per) }, (_, i) => xs.slice(i * per, (i + 1) * per));
};
export function ledgerCards(pieces) {
  return share(pieces || [], 8).map((group) => `<div class="fcard">${group.map((p) =>
    `<p class="fcard__name">${esc(p.name)}</p><p class="fcard__say">${isPriced(p.amount) ? esc(p.amount) : "to be priced"}</p>`).join("")}</div>`);
}
export function clockCards(payload) {
  const rows = clockRows(payload.clockYear, payload.clock);
  const lines = String(payload.clock || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const all = rows.length ? rows.map((r) => [r.year, r.text]) : lines.map((x) => ["", x]);
  return share(all, 6).map((group) => `<div class="fcard">${group.map(([y, t]) =>
    (y ? `<p class="fcard__name">${y}</p>` : "") + `<p class="fcard__say">${esc(t)}</p>`).join("")}</div>`);
}
