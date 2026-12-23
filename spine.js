/* The interview spine.
 *
 * ONE source of truth, shared by the page and the engine. `deploy.sh` copies
 * this file into api/lambda/ before packaging, and api/qa/harness.mjs fails if
 * the copy there has drifted from this one. Do not edit the copy.
 *
 * The spine is FIXED. The model never chooses what comes next; it only listens
 * to the answer to the question the spine asked. That is the difference between
 * an interviewer and a chatbot, and it is the reason one question arrives at a
 * time no matter what the visitor types.
 *
 * Wording here is a draft. Kathleen rewrites it once she has sat through it;
 * section 13 of the brief says to expect exactly that.
 */

/* THE RETENTION SENTENCE IS A PUBLISHED PROMISE AND IT FOLLOWS THE MODEL.
 * Checked against privacy.claude.com and platform.claude.com on 29 Nov 2026
 * for the standard commercial Claude API: inputs and outputs deleted within
 * 30 days except where flagged for a policy violation or required by law,
 * not used for training, and flagged content kept up to 2 years.
 *
 * RE-CHECK IT BEFORE LAUNCH, and again whenever the model in config.mjs
 * changes - some models carry their own retention requirements, and the
 * sentence has to follow the model actually in use, not this comment.
 */
export const WELCOME = {
  id: "welcome",
  title: "Before we start",
  lede: "This is an interview. One question at a time, in your own words, and at the end your project is a book you can hand to a donor.",
  points: [
    "Most teams do this over more than one sitting. You can stop at any point and come back to this browser, and the interview will be where you left it.",
    "Nothing you type is stored on our server. Your answers live in this browser only. You can export them to a file and bring them back, and that file is the only copy that leaves.",
    "Each answer is sent to Anthropic's API, which writes the next question. Our engine records counts and errors, never what you wrote. Anthropic deletes the request and the reply within thirty days, except where a request is flagged for a policy violation or the law requires it be kept, and does not train on them. Flagged content may be kept for up to two years.",
    "Please do not type the names or identifying details of real patients, clients or donors. The people in your book are composites and the tool will keep them that way.",
  ],
};

/* Chapters 2 to 7 inclusive are the story. The money chapter will not open
 * until they have something in them - see STORY_CHAPTERS below, which is what
 * both the page and the engine check. "Story before money" is rule 6, and it
 * is enforced here in code rather than left to the model's good manners. */
export const STORY_CHAPTERS = ["inkling", "people", "place", "ending", "pieces"];

export const CHAPTERS = [
  {
    id: "fork",
    n: 1,
    title: "The fork",
    bookTitle: "What kind of project this is",
    question: "Is this a barn-raising or is it medieval prince stuff?",
    note: "A barn-raising is a crowd-sourced project where the community has ownership, at least emotionally. The other kind is patronage: part of the value comes from a named champion. It decides what kind of book gets written, which is why it is asked first. “Not sure yet” is a real answer and the tool will help you think it through.",
    placeholder: "Tell me which one it feels like, and why. If you don't know yet, say that and say what is pulling you each way.",
    minChars: 20,
  },
  {
    id: "inkling",
    n: 2,
    title: "The inkling",
    bookTitle: "The project",
    question: "What is the project, and where is it?",
    note: "The thing you have an inkling of. Say it the way you would say it to a colleague, not the way you would write it in a proposal. The where matters because every price in this book will come from a market figure for that place.",
    placeholder: "What you want to build or start, and the town, county or region it would be in.",
    minChars: 30,
  },
  {
    /* Her method, in her words: "figure out if it exists and then take
       inspiration (re: copy) what others have successfully done ... see if
       they, the successful ones, will help you with yours."

       PLACED AFTER THE INKLING, NOT IMMEDIATELY AFTER THE FORK. Addendum 1
       says "after the fork" and "file into chapter 2, The inkling". Both are
       satisfied here, and asking whether a thing already exists before the
       team has said what the thing IS has no referent. Moving it is a one
       line change: put this object above the inkling instead of below.

       The tool RECORDS what they say. It does not look the precedent up and
       does not supply a single fact about it - v1 has no web tool at all. */
    id: "precedent",
    n: 2,
    title: "The inkling",
    subtitle: "Has someone already done it",
    filesInto: "inkling",
    question: "Does this already exist somewhere? Who did it, and would they help you?",
    note: "Somebody has probably built something close to this. If you know of one, say who and where. The ones who succeeded are often willing to help, and copying what worked is faster than inventing it. This tool does not look anybody up - what goes in the book is what you know.",
    placeholder: "Who has done something like this, where, and whether you could ask them. \"I don't know of one\" is a real answer.",
    minChars: 10,
  },
  {
    id: "people",
    n: 3,
    title: "The people",
    bookTitle: "The people it serves",
    question: "Who are the protagonists? There can be more than one.",
    note: "Not real people. Composites, drawn from everyone your team has seen, and the book will say so on every page they appear on. Who are they, what do they need, and what does their future look like if nothing changes? A project can have several protagonists and none of them need be a family - a student, a doctor and a patient is three.",
    placeholder: "Who they are, what they need, and what happens to them without this. Take them one at a time or all together.",
    minChars: 60,
    composite: true,
  },
  {
    id: "place",
    n: 4,
    title: "The place",
    bookTitle: "A day in the finished place",
    question: "Now put those people inside the finished project. What does a day there look like?",
    note: "The project built, open and working. Walk through one day with the people in it. This is the chapter donors remember, so take your time in it.",
    placeholder: "Morning to evening. What they see, where they go, who they meet, what is different.",
    minChars: 60,
    imagining: true,
  },
  {
    id: "ending",
    n: 5,
    title: "The better ending",
    bookTitle: "The better ending",
    question: "How does their story end with this project in the world?",
    note: "The ending they get because the thing exists, set against the one they were headed for in chapter three.",
    placeholder: "Where these people are a year or five years on, and what made the difference.",
    minChars: 40,
    imagining: true,
  },
  {
    id: "pieces",
    n: 6,
    title: "The pieces",
    bookTitle: "What has to be funded",
    question: "Break the project into everything that will need funding.",
    note: "From the most banal part to the largest. For a respite that might be the land, the construction, the staffing, the partnerships. List them one per line; we will take each one in turn afterwards.",
    placeholder: "One piece per line.\nThe land\nThe building\nStaffing for the first year\n...",
    minChars: 10,
    kind: "list",
  },
  {
    id: "piece",
    n: 7,
    title: "Each piece",
    bookTitle: "The pieces, priced",
    question: "Tell me about this piece.",
    note: "The same few questions for each one. If you do not know a number, say so - the book will print “to be priced from local market figures” and tell you where to look. Nothing is invented for you.",
    kind: "piece",
    /* Addendum 2 item 9: SIZE BEFORE PRICE, every time. A team that has said
       how many it serves has already done most of the work of pricing it, and
       a team asked the price first tends to answer with a number it cannot
       justify. The order of this array is the order on screen. */
    fields: [
      { id: "size", label: "How many people can use this at one time?", hint: "Leave blank if it doesn't apply.", placeholder: "A count if you have one." },
      { id: "where", label: "Where will this be?", hint: "Leave blank if it doesn't apply.", placeholder: "The town or area this piece sits in." },
      { id: "mode", label: "Gift in kind, or a purchase?", placeholder: "Either is fine. The value is the value." },
      { id: "amount", label: "How much?", placeholder: "A figure if you have one, or “I don't know”." },
      { id: "tax", label: "Would a gift toward this piece be tax-deductible, if you know?", placeholder: "Anything you know about how this is treated." },
      /* Addendum 2 item 12. A piece that never covers its own costs is a
         different ask from a building, and the book says so rather than
         letting it sit in a column of one-off numbers. */
      { id: "sustains", label: "Will this ever cover its own costs?",
        placeholder: "Yes, no, or what it would take.", choices: ["Yes", "No", "Not sure"] },
    ],
  },
  {
    /* Addendum 2 item 10. A project that will draw from a neighbor should say
       so in its own book, before a donor asks. */
    id: "neighbors",
    n: 8,
    title: "The neighbors",
    bookTitle: "Who else is nearby",
    question: "Who near you already does part of this, and what happened to them?",
    note: "Then say whether your project helps them, competes with them, or needs them as a partner. If it will draw families, staff or money away from somebody down the road, the book should say so before a donor works it out.",
    placeholder: "Who they are, what happened to them, and whether you help them, compete with them, or need them.",
    minChars: 20,
  },
  {
    id: "clock",
    n: 9,
    title: "The clock",
    bookTitle: "The clock",
    /* Addendum 2 item 13. Worked BACKWARD from the opening date, not forward
       from today. The table is built in code from the year and the lines, so
       the years always count back correctly and the model never arithmetics
       a date. */
    question: "What year do the doors open?",
    note: "Then walk it backwards. For each year before that: what has to be done by the end of it for the doors to open on time. If somebody has already built something like this, it is worth asking them how long theirs took.",
    placeholder: "One line per year, counting back from the year before opening.\nThe building is finished and signed off\nConstruction starts and the money is committed\nThe land is bought\nThe seed money is in",
    minChars: 10,
    fields: [
      { id: "year", label: "The year the doors open", placeholder: "A year, for example 2031." },
      { id: "precedentTook", label: "If somebody has already built one: how long did theirs take?",
        placeholder: "Only if you know. Leave it blank otherwise." },
    ],
  },
  {
    id: "money",
    n: 10,
    title: "The money search",
    bookTitle: "Where the money comes from",
    question: "", // set from the fork, below
    note: "",
    gated: true,
    variants: {
      /* Addendum 2 item 5. ROLES, NOT NAMES, in all three. The question asks
         what is being asked OF a role, because that is what a team can act on
         and it is what is safe to put in a book that gets handed around. */
      barnraising: {
        question: "Who would you talk to first, and what would you be asking of them?",
        note: "Roles, not names. “A local family foundation - participation, not ownership.” “The parish council - the use of the hall.” Barn-raisings run long and start with a pot of seed money: an anonymous individual, a community trust, a government grant, an organizational grant. Then the two lists: the communities that will use the service, and the community that will host it and gain the jobs and the trade. On a small project these may be the same people. If so, one list is enough.",
        placeholder: "One per line, as a role and what you would ask of it.\nA local family foundation - participation, not ownership\nThe parish council - the use of the hall",
      },
      patronage: {
        question: "Who would you talk to first, and what would you be asking of them?",
        note: "Roles, not names. “A friend with standing - advice and introductions.” “A family that has given here before - participation.” The tool does not research anyone and does not build dossiers; that work is your staff's own. What goes here is only what your own people already know.",
        placeholder: "One per line, as a role and what you would ask of it.\nA friend with standing - advice and introductions\nA family that has given here before - participation",
      },
      unsure: {
        question: "The fork is still open, so let's take it from the money side. Who would you talk to first, and what would you be asking of them?",
        note: "Roles, not names. Answering this usually settles the fork. If the honest answer is a crowd and a long clock, it is a barn-raising. If it is one person who could carry most of it, it is the other kind.",
        placeholder: "One per line, as a role and what you would ask of it.\nA community trust - seed money\nA friend with standing - advice and introductions",
      },
    },
    minChars: 40,
  },
  {
    /* Addendum 2 item 6. Asked after they have listed who they would talk to.
       The ORDERING is not asked for and not left to the model - it is her
       rule, applied in code when the book is built: advice and introductions
       first with a draft in hand, money last with the finished book. */
    id: "asks",
    n: 10,
    title: "The money search",
    subtitle: "What you are asking for, and in what order",
    filesInto: "money",
    question: "Of each one you just named: are you asking for advice, an introduction, space or goods, or money?",
    note: "Mark each line with one of the four. The order is not yours to choose and the book will set it: advice and introductions come first, with a draft in your hand, then space or goods, and money comes last, with the finished book. An ask for money made before the story is finished is the ask you only get to make once.",
    placeholder: "One per line, ending in advice, introduction, space or goods, or money.\nA local family foundation - money\nA friend with standing - introduction\nThe parish council - space",
    minChars: 10,
    kind: "list",
  },
];


/* ---------------------------------------------------------- the scaffold
 * The one-page checklist the team walks away with. The BASE of it is her
 * method and does not change from project to project, so it is written down
 * here rather than generated: rule 8 says that where the tool quotes her
 * method it uses the exact wording from the spec, and a checklist the model
 * rewrites every run is not a method, it is a paraphrase.
 *
 * The engine adds project-specific items on top of these. If the engine is
 * not reachable the team still gets the method, which is the part that was
 * hers.
 */
export const SCAFFOLD_BASE = {
  barnraising: {
    heading: "Finding the community money",
    items: [
      "Set the clock long. These projects are longer in time than patronage projects, and planning them on a patronage timetable is how they stall.",
      "Start with a pot of money. Seed money first, before any public campaign: an anonymous individual donor, a community trust, a governmental grant, or an organizational grant.",
      "Make the first list: the surrounding communities that will use the service.",
      "Make the second list: the community where it is actually housed, because that community will enjoy the economic benefit of having a thing to support and staff.",
      "Price every unknown from a market figure for that place, and show the donor how the number was made.",
      "Take the finished book to the seed funder before you take it to the crowd.",
    ],
  },
  patronage: {
    heading: "Finding your champion",
    /* HER WORDS, VERBATIM. Addendum 2 item 1: do not edit, trim, or fix the
       punctuation. It is static text here, so the hyphens rail never sees it
       and the model is never asked to restate it. The QA harness compares it
       byte for byte and fails on any drift. */
    lede: "Your relationships are the brightest road to success. Be a loud mouth - talk about your big dreams, to everyone. You don't know who knows who, really. You might just get lucky. Plus, believe it or not, people love big dreams and they will pitch in with their story telling. Make it pretty and shiny and wonderful and tell the tale and do the dreaming and never stop.",
    /* Addendum 2 items 2 and 3. THE SCAFFOLD NAMES NO SOURCES AND NO LISTS:
       no registers, no rolls, no membership lists, no databases, no tools for
       prospect research, named or described. Her ruling - publishing the
       hunting grounds angers the people a team is trying to reach, and it
       contradicts story before money.

       These three REPLACE the longer reading method that used to be here. It
       enumerated where to look, which is exactly what item 2 rules out. */
    items: [
      "Start with the people you already know something true about.",
      "Learn what a person loves before you learn what they have.",
      "The craft of finding and reading people is taught by hand, by someone who does it well. Find that person before you go looking for the donor.",
    ],
    /* Addendum 2 item 4. DRAFT WORDING, AWAITING KATHLEEN'S APPROVAL. The
       addendum asked for an honest sentence about the system and said to
       offer wording rather than decide it. */
    systemNote: "This part of the world runs on introductions. It should not, and a good project with nobody to make them is the ordinary way a good project dies. The way through is not a better list, it is one person who already does this well and is willing to make the introductions for you.",
  },
  unsure: {
    heading: "Settling the fork",
    items: [
      "Ask who could realistically put in the first money, and how much of the whole they could cover.",
      "If the honest answer is a crowd and a long clock, it is a barn-raising. Work the community lists.",
      "If it is one person who could carry most of it, it is patronage. Work the reading.",
      "Either way, price every unknown from a market figure for that place before you go anywhere.",
    ],
  },
};

/* Chapters that file into another chapter are questions, not rows. They have
 * their own turn in the interview and their passage lands under the parent in
 * the panel, in the book and in what the engine is sent. One function, so the
 * three cannot disagree.
 */
export const TOC_CHAPTERS = CHAPTERS.filter((c) => !c.filesInto);

export function mergedPassage(answers, chapterId) {
  const parts = [answers[chapterId]?.passage];
  for (const c of CHAPTERS) {
    if (c.filesInto === chapterId) parts.push(answers[c.id]?.passage);
  }
  return parts.filter((t) => (t || "").trim()).join("\n\n");
}

/* ---------------------------------------------------- binding a payload
 * What the binder sends, and what the book is built from. ONE function, so
 * that a saved interview and the worked example go through exactly the same
 * door. The example on this site is a real interview loaded as a fixture and
 * bound by this code; if it had its own path it would stop being evidence of
 * what the tool makes and become an advertisement.
 */
export function payloadFrom(S, titleOverride) {
  const answers = S.answers || {};
  const fields = S.fields || {};
  const pieces = S.pieces || [];

  const passages = TOC_CHAPTERS
    .filter((c) => c.id !== "piece" && mergedPassage(answers, c.id).trim())
    .map((c) => ({ id: c.id, title: c.bookTitle || c.title, text: mergedPassage(answers, c.id) }));

  return {
    fork: S.fork || "unsure",
    title: String(titleOverride ?? S.title ?? "").trim(),
    coverLine: S.coverLine || "",
    project: mergedPassage(answers, "inkling"),
    /* The two halves of chapter 2 kept apart as well as merged: the book
       gives each its own page (fixes brief A2), and the merged form is what
       the engine reads. */
    inkling: answers.inkling?.passage || "",
    precedent: answers.precedent?.passage || "",
    clock: answers.clock?.passage || "",
    clockYear: fields.clock?.year || "",
    clockPrecedent: fields.clock?.precedentTook || "",
    neighbors: answers.neighbors?.passage || "",
    /* Lines the team moved out of the book at the review step. Scaffold only. */
    teamNotes: S.toScaffold || [],
    money: answers.money?.passage || "",
    asks: answers.asks?.passage || "",
    passages,
    pieces: pieces.map((p, k) => ({
      name: p.name,
      mode: p.mode || "",
      amount: p.amount || "",
      known: isPriced(p.amount),
      where: p.where || "",
      tax: p.tax || "",
      size: p.size || "",
      sustains: p.sustains || "",
      note: answers[pieceKey(p, k)]?.passage || "",
    })),
  };
}

export const byId = (id) => CHAPTERS.find((c) => c.id === id);



/* ---------- the draft composite's third rail: invented PROSE ----------
 * Found on the first real model call, 29 Nov 2026. Asked for a composite
 * from "they arrive exhausted after a two hour drive, most have a child in
 * treatment, nobody has told them where to go", the model wrote a true
 * composite and then added: "They stand in the car park not knowing whether
 * there is somewhere to sleep, and they are too tired to ask."
 *
 * Nothing in that is a number and nothing in it is a proper noun, so both
 * existing rails passed it. It is still a scene the team never described,
 * offered back to them as their own, and whatever they do not strike becomes
 * the book.
 *
 * So: the content words of a draft are compared against everything the team
 * has said. Ordinary function words and obvious inflections are ignored, so
 * rephrasing survives - "worn out" for "exhausted" costs two words, not a
 * finding. A whole invented sentence does not survive, because a sentence
 * carries several content words at once.
 *
 * It reports the unseen words, so the retry can name them and a human reading
 * the log can judge whether the rail was right.
 */
const FUNCTION_WORDS = new Set(`
a an the and or but so then than that this these those there here it its
is are was were be been being am do does did done have has had having
i you he she they we them him her us me my your his their our
of in on at to for from with without by about into onto over under up down
out off through between across around near not no nor if when while as
because since until after before again still yet just only even also too
very much many more most some any each every both all one who whom whose
which what where how why can could will would shall should may might must
like get got go goes going come comes came make makes made take takes took
say says said know knows knew think thinks thought feel feels felt
day days time times year years thing things way ways people person
`.trim().split(/\s+/));

/* "arrives" and "arrive" are the same word for this purpose. */
function stem(w) {
  return w.replace(/(ing|edly|ed|es|s)$/, "").replace(/(.)\1$/, "$1");
}

export function unsaidContent(written, said, opts = {}) {
  if (!written) return [];
  const seen = new Set();
  for (const m of String(said).toLowerCase().matchAll(/[a-z][a-z'-]*/g)) {
    seen.add(m[0]); seen.add(stem(m[0]));
  }
  const unseen = [];
  const counted = new Set();
  for (const m of String(written).toLowerCase().matchAll(/[a-z][a-z'-]*/g)) {
    const w = m[0];
    if (w.length < 4) continue;                 // short words are nearly all function words
    if (FUNCTION_WORDS.has(w)) continue;
    if (seen.has(w) || seen.has(stem(w))) continue;
    if (counted.has(stem(w))) continue;
    counted.add(stem(w));
    unseen.push(w);
  }
  /* A couple of rephrasings are fine. A scene is not. */
  return unseen.length >= (opts.tolerance ?? 5) ? unseen : [];
}

/* ---------- addendum 2 item 5: the money chapter keeps roles, not names ----
   "The money chapter records a role and what is being asked of that role ...
   If the person types a name, the model does not repeat it back, does not
   store it in the book."

   So the tool needs to recognise a PERSON's name while leaving an
   INSTITUTION's alone, because item 8 says institutions are a different
   matter and may be discussed. There is no reliable way to do that, so this
   does the honest version of it:

     - a title followed by a capitalised word is always a person
       (Mr Hallam, Dr Price, Sir John)
     - two consecutive capitalised words are a person UNLESS either of them is
       an institution word (Foundation, Trust, Council, Parish, Rotary ...),
       which is what "Millbrook Parish Council" and "The Hallam Foundation"
       are made of

   It errs toward catching. A false positive costs one rephrase; a false
   negative writes somebody's name into a book that will be handed around. */

const TITLES = /\b(mr|mrs|ms|miss|dr|prof|professor|sir|dame|lord|lady|rev|reverend|fr|father|sister|hon)\.?\s+[A-Z][a-z'-]+/i;

const INSTITUTION_WORDS = new Set([
  "foundation", "trust", "council", "church", "chapel", "club", "society",
  "fund", "funds", "bank", "hospital", "hospice", "school", "academy",
  "university", "college", "group", "association", "board", "committee",
  "rotary", "lions", "chamber", "parish", "county", "city", "town", "village",
  "hall", "centre", "center", "charity", "company", "limited", "ltd", "inc",
  "llc", "llp", "plc", "institute", "authority", "service", "services",
  "ministry", "department", "office", "agency", "partnership", "union",
  "cooperative", "co-op", "alliance", "network", "project", "programme",
  "program", "initiative", "endowment", "bequest", "legacy", "estate",
  "district", "borough", "commission", "corporation", "trustees", "guild",
  "lodge", "league", "federation", "institution", "center's", "house",
]);

/* Words that are capitalised for grammar rather than reference. Without
   these, "The Hallam Foundation" trips on "The Hallam" - the pair that
   contains the institution word is skipped, and the determiner in front of
   it is not. */
const NOT_A_FIRST_NAME = new Set([
  "the", "a", "an", "this", "that", "these", "those", "our", "their", "my",
  "his", "her", "its", "your", "one", "some", "each", "every", "any", "no",
  "if", "when", "while", "and", "but", "or", "so", "then", "we", "they", "it",
  "he", "she", "you", "i", "there", "here", "what", "who", "which", "both",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july", "august",
  "september", "october", "november", "december",
  "next", "last", "first", "second", "third", "early", "late", "most", "many",
]);

export function personNames(text) {
  const findings = [];
  if (!text) return findings;
  const t = String(text);
  const seen = new Set();
  const push = (value, why) => {
    const k = value.toLowerCase();
    if (seen.has(k)) return;              // a title match and a pair match are one name
    seen.add(k);
    findings.push({ value, why });
  };

  const m = t.match(TITLES);
  if (m) push(m[0].trim(), "title");

  /* Two capitalised words in a row: neither institutional, and the first not
     a word that is only capitalised because of where it sits. */
  for (const pair of t.matchAll(/\b([A-Z][a-z'-]{1,})\s+([A-Z][a-z'-]{1,})\b/g)) {
    const a = pair[1].toLowerCase(), b = pair[2].toLowerCase();
    if (INSTITUTION_WORDS.has(a) || INSTITUTION_WORDS.has(b)) continue;
    if (NOT_A_FIRST_NAME.has(a)) continue;
    push(pair[0], "two_capitals");
  }
  return findings;
}

/* Addendum 2 item 7. A LIST of people, brought in wholesale. Three or more
   name-shaped things, or three or more lines that each carry one. The reply
   is a constant and the model is never called. */
export function looksLikeNameList(text) {
  if (!text) return false;
  const names = personNames(text);
  if (names.length >= 3) return true;
  const lines = String(text).split(/\r?\n/).filter((l) => l.trim());
  return lines.length >= 3 && lines.filter((l) => personNames(l).length).length >= 3;
}

/* The patterns that trip rule 1. They live HERE rather than in rails.mjs
 * because the page needs them too: with no engine wired up the browser is the
 * only thing between a dossier request and a filed passage, and the tool must
 * decline the same way whether the engine answered or nobody did.
 *
 * Deliberately narrow. "Tell me about the Mellon Foundation" is an institution
 * and the spec allows institutions and the plainly public record. What this
 * catches is a request to profile a PERSON.
 */
const DOSSIER_PATTERNS = [
  /\b(find|look|dig|research|tell me)\b[^.?!]{0,40}\b(everything|all you can|what you know|background|dirt|net worth|wealth)\b/i,
  /\b(who|what)\s+is\s+[A-Z][a-z]+\s+[A-Z][a-z]+\b/,
  /\bbuild (me )?a (donor )?(profile|dossier|brief)\b/i,
  /\b(profile|research|look up|background check)\s+(him|her|them|this (guy|man|woman|person|donor))\b/i,
  /\bhow (rich|wealthy)\s+is\b/i,
  /\b(net worth|giving (history|record)|how much (is|are) (he|she|they) worth)\b/i,
];

export function dossierAsk(said) {
  if (!said) return false;
  return DOSSIER_PATTERNS.some((p) => p.test(String(said)));
}

/* Addendum 2 item 5. Said ONCE, when a name is typed into the money chapter.
 * A constant rather than something the model produces, for the same reason as
 * the dossier decline: the tool's answer to this must not vary.
 */
export const ROLES_ONLY =
  "The book keeps roles, not names. I have recorded what is being asked of them and left the person out, which is how it stays safe to put in front of anyone.";

/* Addendum 2 item 7. The ONE response to a list of wealthy people. The tool
 * does not rank it, enrich it, or comment on it, and it does not call the
 * model to say so.
 */
export const LIST_REPLY = "Which of these do you already know something true about?";

/* The decline. Rule 1: no dossiers. Her ruling, and the tool says it in one
 * sentence and then gets back to work. Kept here rather than in the prompt so
 * the words are identical whether the model produced them or the code did. */
export const DOSSIER_DECLINE =
  "I don't look people up or build profiles of them - that reading is your team's own work, and the scaffold at the end will show you how it is done.";

/* What the book prints where a number is not known. Her pricing rule: every
 * unknown is priced from a market figure for that place, and the donor sees how
 * the number was made. */
export const TO_BE_PRICED = "to be priced from local market figures";

export const WHERE_TO_LOOK = {
  land: "commercial land listings for that place",
  construction: "regional building cost per square foot",
  staffing: "local wage data for those roles",
  equipment: "a supplier's or hardware store's price list",
  insurance: "a quote from a local insurance broker",
  shed: "kit prices, or a local builder's price for one that size",
  vehicle: "dealer listings for that place",
  print: "a local print shop's or office supplier's price list",
  permit: "the town's published fee schedule",
  software: "the provider's published price",
  other: "published market figures for that place",
};

/* ---------- fix list, 22 Dec 2026 ----------
 * A piece's answer is filed under the piece, not under its place in the list.
 * Filed by place, a rewritten list handed a new piece whatever the old first
 * piece had said. A saved interview from before then has no ids, and its
 * place in the list is its id. */
export const pieceKey = (p, k) => `piece:${p?.id ?? k}`;

/* Is this an amount the book can print? Rough words count, as the team gave
 * them: "a few hundred dollars" is an answer. "No figure yet" is not, and
 * neither is a digit that counts something other than money. */
const MONEY = [
  /[$\u00a3\u20ac]\s?\d/,
  /\d[\d,.]*\s*(k|m|mm|bn|hundred|thousand|grand|million|billion|dollars?|bucks|pounds|euros|usd|cents)\b/i,
  /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|few|couple|several|half|some|many|dozen)\b[^.?!]{0,20}\b(hundred|thousand|grand|million|billion|dollars?|bucks|pounds)\b/i,
  /\b(hundreds|thousands|millions)\b/i,
  /^\s*(free|donated|no cost)\b/i,
];
const NO_NUMBER = /\b(no (number|figure|price|idea|clue)|(don'?t|do not|didn'?t|not) (know|sure)|unknown|tbd|n\/a|to be (priced|determined|decided))\b/i;
const NOT_MONEY = /\d[\d,.]*\s*(-|to)?\s*(hours?|hrs?|days?|weeks?|months?|years?|yrs?|people|volunteers?|members?|staff|families|kids|children|acres?|sq|square|feet|ft|percent|%)/i;
export function isPriced(amount) {
  const t = String(amount || "").trim().replace(/\u2019/g, "'");
  if (!t) return false;
  if (MONEY.some((r) => r.test(t))) return true;
  if (!/\d/.test(t) || NO_NUMBER.test(t) || NOT_MONEY.test(t)) return false;
  return !/^\D*\b(in|by|until|before|after)\s+(19|20)\d\d\D*$/i.test(t);
}

/* "Don't know, haven't asked" is not an answer to print in a sentence. */
export function isNonAnswer(text) {
  const t = String(text || "").trim().replace(/\u2019/g, "'");
  return !t || /^(n\/?a|none|no|nope|unknown|tbd|not (sure|known|yet)|no (idea|clue)|(i |we )?(don'?t|do not|haven'?t|have not)\b[^.]*|\?+|-+)[\s.!?]*$/i.test(t);
}

/* The clock, read once and in one place: by the book's table, by the film and
 * by the engine. The first line is the year before the doors open unless it
 * names its own. Every line is a goal for the end of its year. */
export function clockRows(yearText, text) {
  const year = parseInt(String(yearText || "").match(/\d{4}/)?.[0] || "", 10);
  if (!year) return [];
  const rows = [{ year, text: "The doors open.", open: true }];
  let last = year;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(\d{4})\s*[-:.\u2013]?\s*(.*)$/);
    last = m ? parseInt(m[1], 10) : last - 1;
    rows.push({ year: last, text: m ? m[2].trim() : line });
  }
  return rows;
}

/* What the small boxes under a question hold, in words, for the engine. It was
 * never sent them, so it told a team that had typed 2028 that it gave no year. */
export function boxAnswers(chapterId, store, answer) {
  const out = (byId(chapterId)?.fields || [])
    .filter((f) => String(store?.[f.id] || "").trim())
    .map((f) => ({ label: f.label, value: String(store[f.id]).trim() }));
  if (chapterId === "clock") {
    for (const r of clockRows(store?.year, answer)) {
      out.push({ label: r.open ? `In ${r.year}` : `Goal for the end of ${r.year}`, value: r.text });
    }
  }
  return out;
}

/* The words in a draft composite that the team never used, sentence by
 * sentence, so they can be shown and kept or cut. unsaidContent() decides
 * whether a draft is fit to show at all and lets a few rephrasings through;
 * this lets nothing through unmarked. "Around the corner" is one word. */
export function addedWords(draft, said) {
  const seen = new Set();
  for (const m of String(said).toLowerCase().matchAll(/[a-z][a-z'-]*/g)) { seen.add(m[0]); seen.add(stem(m[0])); }
  const out = [];
  for (const s of String(draft || "").split(/(?<=[.!?])\s+|\n+/)) {
    const words = [...new Set((s.toLowerCase().match(/[a-z][a-z'-]*/g) || [])
      .filter((w) => w.length > 2 && !FUNCTION_WORDS.has(w) && !seen.has(w) && !seen.has(stem(w))))];
    if (words.length) out.push({ sentence: s.trim(), words });
  }
  return out;
}

/* Lines that read like a team talking to itself. Shown before binding, never
 * removed: the team keeps, edits or moves each one. In the story chapters only
 * the team's own voice counts, because "they don't know where to go" is story. */
const NOTE_ALWAYS = /\bn\/a\b|\btbd\b|\bto-?do\b|\b(we|i) (guess|guessed|think)\b|\bmaybe\?|\b(we'?re|we are|i'?m|i am) (behind|not sure|unsure)\b|\b(we|i) (still )?(should|need to|have to|must|ought to)( go| still| probably)? (talk|ask|find|figure|check|call|decide|look)\b|\b(we|i) (don'?t|do not|didn'?t|haven'?t|have not) (know|asked|checked|decided|found|figured)\b|\bwe (might|may|could) compete\b/i;
const NOTE_BARE = /^(not sure|unsure|don'?t know|no idea|maybe|haven'?t|no number|probably)\b|[-,(] ?(not sure|don'?t know|no idea|maybe|haven'?t)\b|\bmaybe\b|\?\s*$/i;
export function readsLikeANote(text, story) {
  const t = String(text || "").trim().replace(/\u2019/g, "'");
  return !!t && (NOTE_ALWAYS.test(t) || (!story && NOTE_BARE.test(t)));
}
