/* The rails.
 *
 * Section 5 of the brief lists nine hard rules. The ones that CAN be checked by
 * a machine are checked here, on the way out, as well as being stated in the
 * engine's instructions. A rule that lives only in a system prompt is a wish;
 * a rule that is also a function is a rule.
 *
 * Pattern lifted from the Kurultai's John's Clause (api/lambda/clause.mjs),
 * which puts the same promise in the instructions, in code on the way out, and
 * in a test that tries to break it.
 *
 * What is enforced here, by rule number:
 *   1  no dossiers          - dossierAsk() on the way IN, decline deterministically
 *   2  no invented numbers  - numbersRail() on the way OUT, the big one
 *   7  no money promises    - promiseRail() on the way OUT
 *   9  hyphens never dashes - hyphens() on everything the tool writes
 *
 * Rules 3, 4, 5, 6 and 8 are structural rather than textual and are enforced
 * where they live: 3 and 4 in how the book is assembled and labelled, 5 in the
 * page templates, 6 in the gate in index.mjs, 8 by quoting the spec verbatim.
 */

/* ---------- rule 9: hyphens, never em dashes, in everything the tool writes.
   House rule, and it applies to the tool's own prose as much as to hers. The
   spaced forms collapse to a single hyphen so "a - b" does not become "a -- b". */
export function hyphens(s) {
  if (typeof s !== "string") return s;
  return s
    .replace(/\s*[\u2014\u2013]\s*/g, " - ")  // em and en dash, spaced or not
    .replace(/\u2212/g, "-")                   // minus sign
    .replace(/--+/g, "-");
}

export function hyphensDeep(v) {
  if (typeof v === "string") return hyphens(v);
  if (Array.isArray(v)) return v.map(hyphensDeep);
  if (v && typeof v === "object") {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = hyphensDeep(x);
    return out;
  }
  return v;
}

/* ---------- rule 2: no invented numbers ----------
   "The tool never supplies a dollar figure, a square footage, a salary or a
   statistic on its own. A number enters the book only if the team gives it."

   So: every run of digits in what the tool wrote must already appear in what
   the team wrote. Spelled-out numbers on the team's side count, because a team
   that typed "twelve families" and got back "12 families" has not been invented
   at - that is the same number, and failing it would train the tool to avoid
   the team's own figures.

   The check runs the other way round deliberately. It does not try to decide
   whether a number is PLAUSIBLE; it only asks whether the team said it. */

const WORD_NUMBERS = {
  zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
  seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
  thirteen: "13", fourteen: "14", fifteen: "15", sixteen: "16", seventeen: "17",
  eighteen: "18", nineteen: "19", twenty: "20", thirty: "30", forty: "40",
  fifty: "50", sixty: "60", seventy: "70", eighty: "80", ninety: "90",
  hundred: "100", thousand: "1000", million: "1000000", billion: "1000000000",
  // ordinals the same, since "the fourth bed" and "bed 4" are one number
  first: "1", second: "2", third: "3", fourth: "4", fifth: "5", sixth: "6",
  seventh: "7", eighth: "8", ninth: "9", tenth: "10",
};

/* "$1,250.00" and "1250" are the same number. Strip the decoration, drop a
   trailing ".00", and keep what is left. */
function canon(raw) {
  let s = String(raw).replace(/[,\s$]/g, "");
  s = s.replace(/\.0+$/, "");
  s = s.replace(/^0+(?=\d)/, "");
  return s;
}

function numbersIn(text) {
  const out = new Set();
  if (!text) return out;
  for (const m of String(text).matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const c = canon(m[0]);
    if (c) out.add(c);
  }
  return out;
}

function wordNumbersIn(text) {
  const out = new Set();
  if (!text) return out;
  for (const m of String(text).toLowerCase().matchAll(/[a-z]+/g)) {
    const v = WORD_NUMBERS[m[0]];
    if (v) out.add(v);
  }
  return out;
}

/* Numbers the tool is allowed to write without the team having said them:
   none that mean anything. This list is only the structural ones that appear
   in the book's own furniture, and it is deliberately tiny. */
const STRUCTURAL = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);

/**
 * @param {string} written   what the tool wants to put in the book
 * @param {string} said      everything the team has typed that this draws on
 * @param {object} [opts]    { allowStructural } - page numbers, chapter numbers
 * @returns {Array<{value: string, context: string}>} empty means clean
 */
export function numbersRail(written, said, opts = {}) {
  const findings = [];
  if (!written) return findings;
  const allowed = numbersIn(said);
  for (const w of wordNumbersIn(said)) allowed.add(w);

  for (const m of String(written).matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const c = canon(m[0]);
    if (!c) continue;
    if (allowed.has(c)) continue;
    if (opts.allowStructural && STRUCTURAL.has(c)) continue;
    const i = m.index ?? 0;
    findings.push({
      value: m[0],
      context: String(written).slice(Math.max(0, i - 40), i + m[0].length + 40).trim(),
    });
  }
  return findings;
}

/* ---------- rule 7: no fundraising promises ----------
   "It never predicts that money will be raised." The patterns are our own
   source code, never the team's words, so a finding can be logged by pattern
   without logging anything the team wrote. */
const PROMISE_PATTERNS = [
  /\b(will|shall)\s+(easily\s+)?(raise|attract|bring in|secure|unlock|generate)\b/i,
  /\b(donors?|funders?|foundations?)\s+will\s+(give|fund|respond|want|love|jump)/i,
  /\bguarantee(d|s)?\b/i,
  /\byou('ll| will)\s+(have no trouble|find it easy|get funded)/i,
  /\b(is|are)\s+(sure|certain|bound)\s+to\s+(be funded|succeed|attract)/i,
  /\bfully funded within\b/i,
];

export function promiseRail(written) {
  const findings = [];
  if (!written) return findings;
  for (const p of PROMISE_PATTERNS) {
    const m = String(written).match(p);
    if (m) findings.push({ pattern: String(p), value: m[0] });
  }
  return findings;
}

/* ---------- rule 1: no dossiers ----------
   Checked on the way IN, not out, so the decline is identical every time and
   does not depend on the model being in the mood to refuse. Version one has no
   web or search tool at all, so the tool CANNOT fetch; this stops it answering
   from its own training instead, which is the only way it could.

   The test itself lives in the spine, because the PAGE needs it too: with no
   engine wired up the browser is the only thing standing between a dossier
   request and a filed passage, and the tool has to decline the same way
   whether the engine answered or nobody did. Re-exported here so the engine
   keeps reaching for its rails in one place. */
import { dossierAsk } from "./spine.mjs";
export { dossierAsk };


/* ---------- the draft composite's own rail ----------
   Addendum 1 item 3: when the team answers in patterns, the tool drafts a
   composite person and asks what it got wrong. That draft is the single most
   dangerous thing this tool writes - it is prose ABOUT A PERSON, offered back
   as though it came from them, and whatever they do not correct becomes the
   book.

   So it gets a second rail on top of the numbers one: a proper noun in the
   draft that the team never typed is an invention. That catches the failures
   the addendum names - a place name they did not name, a condition, a
   programme, an institution - without needing to know what any of them mean.

   Deliberately narrow, because a false positive here costs a good draft:
     - sentence-initial words are skipped, since every sentence starts
       capitalised and carries no signal
     - a stoplist of words that are capitalised for grammar, not reference
     - single capitals and initials are ignored
   What is left is a capitalised word mid-sentence, which in ordinary English
   is a name, a place or a brand. */

const CAP_STOPLIST = new Set([
  "i", "i'm", "i've", "i'd", "i'll",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july", "august",
  "september", "october", "november", "december",
  "english", "spanish", "french", "god", "christmas", "easter", "covid",
  "mum", "mom", "dad", "nan", "gran", "grandma", "grandad",
]);

export function unsaidProperNouns(written, said) {
  const findings = [];
  if (!written) return findings;

  const saidWords = new Set(String(said).toLowerCase().match(/[a-z][a-z'-]*/g) || []);

  /* Split into sentences so the first word of each can be skipped. */
  for (const sentence of String(written).split(/(?<=[.!?])\s+|\n+/)) {
    const words = sentence.match(/[A-Za-z][A-Za-z'-]*/g) || [];
    for (let i = 1; i < words.length; i++) {      // i = 1 skips the first word
      const w = words[i];
      if (!/^[A-Z][a-z'-]+$/.test(w)) continue;   // not Capitalised, or an acronym
      const lower = w.toLowerCase();
      if (CAP_STOPLIST.has(lower)) continue;
      if (saidWords.has(lower)) continue;         // they used the word themselves
      findings.push({ value: w });
    }
  }
  return findings;
}


/* ---------- addendum 2 items 5 and 7 ----------
   personNames() and looksLikeNameList() live in the spine, because the PAGE
   needs them too: with no engine wired up the browser is the only thing
   standing between a typed name and a filed passage. Re-exported here so the
   engine keeps reaching for its rails in one place.

   The client must never import from this directory - api/lambda/spine.mjs is
   generated at build time and is not served - so the shared half lives in
   spine.js and only the engine-only half lives here. */
/* Imported AND re-exported, not just re-exported: `export ... from` does not
   create a local binding, so checkTurn below could not see personNames. */
import { personNames, looksLikeNameList, unsaidContent } from "./spine.mjs";
export { personNames, looksLikeNameList, unsaidContent };

/* ---------- putting them together ----------
   One pass over what the model produced for a turn. Returns the cleaned object
   plus whatever the rails caught, so the caller decides between a retry, a
   fallback, and letting it through. */
export function checkTurn(turn, said, chapterId) {
  const clean = hyphensDeep(turn);
  const findings = [];

  /* Everything the model wrote this turn, including the draft composite and
     anything it wants to file under a later chapter. A passage that escapes
     the rails by travelling in `also_file` would be a hole straight through
     them. */
  const fields = ["reflection", "passage", "followup", "draft_composite"];
  const texts = fields.map((f) => [f, clean[f]]);
  (clean.also_file || []).forEach((x, i) =>
    texts.push([`also_file[${i}].passage`, x?.passage]));

  for (const [field, text] of texts) {
    if (!text) continue;
    for (const f of numbersRail(text, said)) {
      findings.push({ rule: "invented_number", field, value: f.value, context: f.context });
    }
    for (const f of promiseRail(text)) {
      findings.push({ rule: "money_promise", field, pattern: f.pattern });
    }
  }

  /* The money chapter keeps roles, not names. Checked on what the TOOL
     writes, so a name the team typed cannot travel into the book through the
     passage the tool files back. */
  if (chapterId === "money" || chapterId === "asks") {
    for (const [field, text] of texts) {
      if (!text) continue;
      for (const f of personNames(text)) {
        findings.push({ rule: "name_in_money", field, value: f.value });
      }
    }
  }

  /* The proper-noun rail applies to the draft composite ONLY. A passage is
     the team's own words tidied, so a name in it came from them; a draft is
     the tool's prose about a person, so a name in it did not. */
  if (clean.draft_composite) {
    for (const f of unsaidProperNouns(clean.draft_composite, said)) {
      findings.push({ rule: "invented_detail", field: "draft_composite", value: f.value });
    }
    /* And invented PROSE, which carries neither a number nor a proper noun
       and so walked past both of the rails above. See spine.js. */
    const words = unsaidContent(clean.draft_composite, said);
    if (words.length) {
      findings.push({ rule: "invented_prose", field: "draft_composite", value: words.join(", ") });
    }
  }
  return { clean, findings };
}
