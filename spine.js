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

export const WELCOME = {
  id: "welcome",
  title: "Before we start",
  lede: "This is an interview. One question at a time, in your own words, and at the end your project is a book you can hand to a donor.",
  points: [
    "Most teams do this over more than one sitting. You can stop at any point and come back to this browser, and the interview will be where you left it.",
    "Nothing you type is stored on our server. Your answers live in this browser only. You can export them to a file and bring them back, and that file is the only copy that leaves.",
    "Each answer is sent to Anthropic's API, which writes the next question. Our engine records counts and errors, never what you wrote. Anthropic deletes the request and the reply within thirty days and does not train on them; if their automated safety systems flag something, they may keep it for up to two years.",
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
    question: "Now put that family inside the finished project. What does a day there look like?",
    note: "The project built, open and working. Walk through one day with the family in it. This is the chapter donors remember, so take your time in it.",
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
    placeholder: "Where this family is a year or five years on, and what made the difference.",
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
    fields: [
      { id: "mode", label: "Gift in kind, or a purchase?", placeholder: "Either is fine. The value is the value." },
      { id: "amount", label: "How much?", placeholder: "A figure if you have one, or “I don't know”." },
      { id: "where", label: "Where?", placeholder: "The town or area this piece sits in." },
      { id: "tax", label: "Tax status?", placeholder: "Anything you know about how this is treated." },
      { id: "size", label: "How large? Meaning how many people served at one time.", placeholder: "A count if you have one." },
    ],
  },
  {
    id: "clock",
    n: 8,
    title: "The clock",
    bookTitle: "The clock",
    question: "When does this need to exist?",
    note: "A date, a season, or the thing that sets the deadline. If the timing is driven by something outside your control, say what that is.",
    placeholder: "When, and what makes it then.",
    minChars: 10,
  },
  {
    id: "money",
    n: 9,
    title: "The money search",
    bookTitle: "Where the money comes from",
    question: "", // set from the fork, below
    note: "",
    gated: true,
    variants: {
      barnraising: {
        question: "Who is the community here, and who would put in the first money?",
        note: "Barn-raisings run long, so they start with a pot of seed money: an anonymous individual, a community trust, a government grant, an organizational grant. Then two lists. The communities that will use the service, and the community that will host it and gain the jobs and the trade.",
        placeholder: "The seed money you can imagine, then who uses it and who hosts it.",
      },
      patronage: {
        question: "What has your team already noticed about the person who might champion this?",
        note: "The tool does not research anyone and does not build dossiers. That reading is your staff's own work, and the scaffold page will teach you the method. What goes here is only what your own people have already seen with their own eyes.",
        placeholder: "What your team has observed first-hand. No names - write “the prospect” or an initial.",
      },
      unsure: {
        question: "The fork is still open, so let's take it from the money side. Where would the first money realistically come from?",
        note: "Answering this usually settles the fork. If the honest answer is a crowd and a long clock, it is a barn-raising. If it is one person who could do most of it, it is the other kind.",
        placeholder: "Who could put in the first money, and roughly how much of the whole they could cover.",
      },
    },
    minChars: 40,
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
    heading: "Reading the champion",
    items: [
      "Match the project to the donor. The donor can be anywhere in the world.",
      "Learn their loves, their joys, their past, their dreams, and what makes them get up in the morning.",
      "Learn where their stumbles have been, and how they want their world to look when they move on to the next.",
      "Ask whether they are legacy people, whether they have families, and who they are.",
      "Read everything you can about the person. Then find their network. Then find them, and do a lot of talking.",
      "Watch the giving record, the organizations they belong to, the pictures, who they get photographed with, and their throwaway comments in public. Read their books.",
      "Write down what YOUR OWN PEOPLE have noticed first-hand. This is the staff's work and it is not automated here.",
    ],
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

export const byId = (id) => CHAPTERS.find((c) => c.id === id);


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
  other: "published market figures for that place",
};
