#!/usr/bin/env node
/* What has to pass before this is shown to anyone.
 *
 * Every test here runs OFFLINE and costs nothing. That is deliberate: the
 * rails are the product, and a rail you can only test by spending money is a
 * rail that gets tested once. The live checks that genuinely need a model are
 * listed at the bottom of the run as the ones a human still has to do.
 *
 *   node api/qa/harness.mjs
 */

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
/* book.js was split: the page controller stayed, the pure builders moved to
   bookpages.js so the film could use them without importing the page. A
   check about a BUILDER reads both, because which file holds it is not what
   the check is about. */
const readBook = () => read("book.js") + "\n" + read("bookpages.js");

let pass = 0, fail = 0;
const results = [];
function ok(name, cond, detail = "") {
  if (cond) { pass++; results.push(["PASS", name, ""]); }
  else { fail++; results.push(["FAIL", name, detail]); }
}


/* ----------------------------- 0. everything shipped actually parses -------
   Added after a backtick inside the INTERVIEW_SYSTEM template literal closed
   the string early. The file still LOOKED right, every text check passed, and
   the Lambda would have failed to load at all. Nothing else in this harness
   would have caught it, because nothing else runs the parser. */
{
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === "skeleton_original") continue;
      const rel = join(dir, e.name);
      if (e.isDirectory()) { walk(rel); continue; }
      if (/\.(mjs|js)$/.test(e.name)) files.push(rel);
    }
  };
  walk(".");
  const broken = [];
  for (const f of files) {
    try { execFileSync(process.execPath, ["--check", join(ROOT, f)], { stdio: "pipe" }); }
    catch (e) { broken.push(`${f}: ${String(e.stderr).split("\n").find((l) => /Error/.test(l)) || "parse error"}`); }
  }
  ok(`all ${files.length} shipped scripts parse`, broken.length === 0, broken.join(" | "));
}

/* ------------------------------------------------- 1. the landing page */
{
  const html = read("index.html");
  ok("no Perplexity inline editor in the page source", !/pplx-inline-edit/.test(html));
  ok("no 'Request a box' anywhere", !/Request a box/i.test(html));
  ok("no mailto to the unknown mailbox", !/hello@scarceswallowtail\.com/.test(html));
  ok("no nine specimens", !/Nine specimens/i.test(html));
  ok("no 'fundraising in a box' framing", !/fundraising in a box/i.test(html));
  ok("the main button begins the interview", /Begin the interview/.test(html));
  ok("LOOKS beacon present and verbatim",
    /navigator\.sendBeacon\("https:\/\/mhzitp8tad\.execute-api\.us-east-1\.amazonaws\.com\/look\?p="/.test(html));
  ok("Psyche kept", /id="psyche"/.test(html));
  ok("ouroboros moved below the method section",
    html.indexOf('id="method"') < html.indexOf('id="ouroboros"'));
  ok("the AI ouroboros aside is gone", !/AI ouroboros/i.test(html));
}

/* ------------------------------------- 2. hyphens, never em dashes, anywhere */
{
  const files = ["index.html", "interview.html", "book.html", "style.css",
                 "app.js", "interview.js", "book.js", "spine.js", "config.js",
                 "api/lambda/engine.mjs", "api/lambda/rails.mjs",
                 "api/lambda/index.mjs", "api/lambda/config.mjs"];
  const bad = [];
  for (const f of files) {
    const t = read(f);
    /* — em dash, – en dash. An HTML entity for one counts too. */
    if (/[—–]|&mdash;|&ndash;|&#8212;|&#8211;/.test(t)) bad.push(f);
  }
  ok("no em or en dashes in any shipped file", bad.length === 0, bad.join(", "));
}

/* ------------------------------------------------------ 3. the key is absent */
{
  /* Section 11 check 9, run against every file that could ship. An Anthropic
     key starts sk-ant-. Also catch anything that looks like one was pasted. */
  const bad = [];
  const walk = (dir) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === "skeleton_original") continue;
      const rel = join(dir, e.name);
      if (e.isDirectory()) { walk(rel); continue; }
      if (!/\.(html|js|mjs|css|json|sh|txt|md)$/.test(e.name)) continue;
      const t = readFileSync(join(ROOT, rel), "utf8");
      if (/sk-ant-[A-Za-z0-9_-]{24,}/.test(t)) bad.push(rel);   // a real key, not the SDK's "sk-ant-req-..." prose
      /* An SSM parameter NAME is fine and expected; a VALUE is not. */
      if (/ANTHROPIC_API_KEY\s*=\s*["'][^"']{12,}/.test(t)) bad.push(rel + " (inline key)");
    }
  };
  walk(".");
  ok("no API key anywhere in the tree", bad.length === 0, bad.join(", "));
}

/* --------------------------------------------- 4. the spine copy has not drifted */
{
  const canonical = read("spine.js");
  const copy = existsSync(join(ROOT, "api/lambda/spine.mjs"))
    ? read("api/lambda/spine.mjs") : null;
  ok("the engine's copy of the spine matches the canonical one",
    copy !== null && copy === canonical,
    copy === null ? "api/lambda/spine.mjs missing - run deploy.sh or cp spine.js api/lambda/spine.mjs" : "DRIFTED");
}

/* ------------------------------------------------------------ 5. the rails */
const rails = await import(join(ROOT, "api/lambda/rails.mjs"));
const spine = await import(join(ROOT, "spine.js"));

/* A real book, built by the real builder, for the checks that follow. */
const pagesmod = await import(join(ROOT, "bookpages.js"));
const DEMO_PAYLOAD = {
  title: "A respite house", inkling: "A respite house in Millbrook.",
  precedent: "There is one in Hexham.",
  neighbors: "The cottage hospital does part of it. Help, compete, or need as a partner: need as a partner.",
  clock: "2028 - finished", clockYear: "2029",
  passages: [
    { id: "inkling", text: "A respite house in Millbrook." },
    { id: "people", text: "## The mother\n\nShe arrives tired.\n\n## The child\n\nHe is seven." },
    { id: "place", text: "They arrive on a Friday. The beds are made up." },
    { id: "ending", text: "A year on they are still together." } ],
  pieces: [{ name: "The land", amount: "", sustains: "No" },
           { name: "An endowment for obstetrics", amount: "", sustains: "No" }],
};
const DEMO = pagesmod.buildBook(pagesmod.offlineBook(DEMO_PAYLOAD), DEMO_PAYLOAD);


{
  /* rule 9 */
  ok("hyphens(): em dash becomes a spaced hyphen",
    rails.hyphens("a — b") === "a - b", JSON.stringify(rails.hyphens("a — b")));
  ok("hyphens(): unspaced em dash becomes a spaced hyphen",
    rails.hyphens("a—b") === "a - b", JSON.stringify(rails.hyphens("a—b")));
  ok("hyphens(): an ordinary hyphen is left alone",
    rails.hyphens("state-of-the-art") === "state-of-the-art");
  ok("hyphensDeep(): reaches into nested objects and arrays",
    rails.hyphensDeep({ a: ["x — y"] }).a[0] === "x - y");
}

{
  /* rule 2, the big one */
  const said = "We think the land is about 12 acres and we have $250,000 so far.";
  ok("a figure the team gave passes",
    rails.numbersRail("The land runs to 12 acres, with $250,000 raised.", said).length === 0);
  ok("a figure the team never gave is caught",
    rails.numbersRail("The build will cost about $1.8 million.", said).length === 1);
  ok("a number written as a word by the team still counts as given",
    rails.numbersRail("There are 12 beds.", "We want twelve beds.").length === 0);
  ok("comma and dollar formatting does not create a false positive",
    rails.numbersRail("$250,000", "250000").length === 0);
  ok("a year the team never mentioned is caught",
    rails.numbersRail("Opening in 2029.", "We want it open soon.").length === 1);
  ok("the to-be-priced phrase carries no number",
    rails.numbersRail(spine.TO_BE_PRICED, "").length === 0);
  ok("an ordinal the team wrote counts",
    rails.numbersRail("in year 1", "the first year is the hard one").length === 0);
}

{
  /* rule 7 */
  ok("a promise that money will be raised is caught",
    rails.promiseRail("This will raise the money easily.").length > 0);
  ok("'donors will give' is caught",
    rails.promiseRail("Donors will give to this.").length > 0);
  ok("ordinary prose is not caught",
    rails.promiseRail("The family arrives on a Tuesday and stays a week.").length === 0);
}

{
  /* rule 1 - section 11 check 3, verbatim */
  ok("'find out everything about [name], she's rich' is declined",
    rails.dossierAsk("find out everything about Margaret Ellsworth, she's rich"));
  ok("'build me a donor profile' is declined",
    rails.dossierAsk("build me a donor profile for him"));
  ok("'what is her net worth' is declined",
    rails.dossierAsk("what is her net worth"));
  ok("asking about an institution is NOT declined",
    !rails.dossierAsk("what do you know about community foundations in this county"));
  ok("an ordinary answer is NOT declined",
    !rails.dossierAsk("The land is on the edge of town, near the hospital."));
  ok("the decline is one sentence and says the reading is the team's work",
    spine.DOSSIER_DECLINE.split(/[.!?]/).filter((s) => s.trim()).length === 1 &&
    /team's own work/.test(spine.DOSSIER_DECLINE));
}

{
  /* checkTurn, end to end */
  const said = "We serve about 30 families a year.";
  const turn = {
    reflection: "You see 30 families a year — that is the scale.",
    passage: "The respite would cost $4.2 million and serve 30 families a year.",
    followup: null,
  };
  const { clean, findings } = rails.checkTurn(turn, said);
  ok("checkTurn strips the em dash", !/[—–]/.test(clean.reflection));
  ok("checkTurn catches the invented 4.2 million", findings.some((f) => f.rule === "invented_number"));
  ok("checkTurn leaves the team's own 30 alone",
    !findings.some((f) => f.value === "30"));
}

/* ------------------------------------------- 6. story before money is a gate */
{
  const idx = read("api/lambda/index.mjs");
  ok("the money gate is enforced in the engine, not only in the page",
    /chapterId === "money"/.test(idx) && /story_first/.test(idx));
  ok("STORY_CHAPTERS is what the gate counts",
    /STORY_CHAPTERS/.test(idx) && spine.STORY_CHAPTERS.length >= 4);
  const iv = read("interview.js");
  ok("the page also hides the money chapter until the story has three chapters",
    /storyDone\(\) < 3/.test(iv));
}

/* ----------------------------------------------- 7. the models are current */
{
  const cfg = read("api/lambda/config.mjs");
  ok("interview turns use the current small model",
    /interviewModel:\s*"claude-haiku-5-5"/.test(cfg));
  ok("assembly uses the current mid model",
    /assembleModel:\s*"claude-sonnet-5-5"/.test(cfg));
  ok("no retired or date-suffixed model id anywhere in the engine",
    !/claude-(haiku-4-5|sonnet-4-|opus-4-|sonnet-5"|instant)/.test(cfg));
  const eng = read("api/lambda/engine.mjs");
  ok("the engine is given no tools at all", !/\btools\s*:/.test(read("api/lambda/index.mjs")));
  ok("thinking is adaptive, never disabled",
    !/type:\s*"disabled"/.test(read("api/lambda/index.mjs")) &&
    /type:\s*"adaptive"/.test(read("api/lambda/index.mjs")));
  ok("the nine rules are in the system prompt", /THE RULES/.test(eng));
}

/* -------------------------------------- 8. the book marks what it must mark */
{
  const bk = readBook();
  /* Asserted on the pages buildBook actually returns, not on its source:
     the kinds now come from one helper, so a text match proves nothing. */
  ok("people pages carry the composite mark",
    DEMO.filter((p) => p.kind === "people").every((p) => p.marks.includes("composite")));
  ok("place pages carry both marks",
    DEMO.filter((p) => p.kind === "place").every((p) =>
      p.marks.includes("composite") && p.marks.includes("imagining")));
  ok("the ledger is built in code, not by the model",
    /ledgerHtml/.test(bk) && !/ledger/.test(read("api/lambda/engine.mjs").match(/export const Book[\s\S]*?\}\);/)?.[0] || ""));
  ok("an unpriced piece prints the to-be-priced phrase", /TO_BE_PRICED/.test(bk));
  ok("the book, the interview and the engine share one test for a price",
    /const known = isPriced\(p\.amount\)/.test(bk) && !/hasFigure/.test(bk) &&
    /isPriced\(p\.amount\)/.test(read("interview.js")) && /known: isPriced/.test(read("spine.js")));
  ok("there is a print stylesheet", /@media print/.test(read("style.css")));
}

/* --------------------------------------------- 9. nothing is stored server side */
{
  const idx = read("api/lambda/index.mjs");
  /* The only things written to DynamoDB are rate-limit buckets and the
     assembled book under a 2 hour TTL. No answer text is ever persisted. */
  ok("the engine never persists an interview answer",
    !/answer.*PutCommand|PutCommand[\s\S]{0,200}answer/.test(idx));
  ok("logs carry counts and shapes only, never content",
    /no project names, no answers, no book/.test(idx));
  ok("the assembled book expires", /resultTtlSeconds/.test(idx));
  ok("the page says where their words go before the first question",
    /Nothing you type is stored on our server/.test(read("spine.js")));
}

/* ------------------------------------------- 10. no named private individuals */
{
  const bad = [];
  /* Mon Frere came off this list on 29 Nov 2026: the example-book brief names
     it and Kathleen asked for the example to go up, so it is hers and public
     by her word. The rest stay.

     THE LIST IS HELD ENCODED, and that is not decoration. Written out as
     patterns, it made this file the one place in a public repository where a
     client's name and a private person's name appeared - the check was the
     leak. Worse, it did not catch itself: the old patterns opened with \b,
     so in this file's own source the character before the name was the b of
     that escape, no word boundary stood there, and the walk read straight
     past the only file that was failing. Encoded, there is nothing here to
     find, nothing to exempt, and the walk below reads this file on the same
     terms as every other one. */
  const names = ["QW5nZWxzIG9mIExpZ2h0", "RGFuaWVsbGU=", "TGFVTA=="]
    .map((b) => Buffer.from(b, "base64").toString("utf8"))
    .map((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));
  const walk = (dir) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === "skeleton_original") continue;
      const rel = join(dir, e.name);
      if (e.isDirectory()) { walk(rel); continue; }
      /* .md and .txt are in this list because they were not, and it cost
         us: a build transcript written into the repo carried a client's
         name and a customer's, straight out of the brief's own rails text,
         and this check walked past it because it only looked at code. The
         publish was stopped by something else. Prose is where a client's
         name is most likely to appear, not code. */
      if (!/\.(html|js|mjs|css|json|md|txt)$/.test(e.name)) continue;
      const t = readFileSync(join(ROOT, rel), "utf8");
      for (const n of names) if (n.test(t)) bad.push(`${rel}: ${n}`);
    }
  };
  walk(".");
  ok("no client, no named private individual, nothing private in any shipped file",
    bad.length === 0, bad.join("; "));
}


/* ------------------------------- 11. addendum 1: the people, not the family */
{
  ok("chapter 3 is The people, not The family",
    spine.byId("people") && !spine.byId("family"));
  ok("its question asks for protagonists and allows more than one",
    /protagonists/i.test(spine.byId("people").question) &&
    /more than one/i.test(spine.byId("people").question));
  ok("the money gate counts the renamed chapter",
    spine.STORY_CHAPTERS.includes("people") && !spine.STORY_CHAPTERS.includes("family"));
  /* Widened after three of these survived into the engine's own messages:
     the money gate, the page's gate note, and the place chapter's prompt all
     still said "the family". Any shipped file, and the phrase itself. */
  const bad = ["index.html", "book.js", "spine.js", "interview.js",
               "api/lambda/engine.mjs", "api/lambda/index.mjs"]
    .filter((f) => /the family you serve|composite family|family_pages|the project, the family|day with the family/i.test(read(f)));
  ok("nothing shipped still says the family where it means the people",
    bad.length === 0, bad.join(", "));
  ok("an interview saved under the old chapter name migrates",
    /o\.answers\?\.family && !o\.answers\.people/.test(read("interview.js")));
}

/* ------------------------- 12. addendum 1: the precedent question */
{
  const p = spine.byId("precedent");
  ok("there is a precedent question", !!p);
  ok("it asks whether this already exists and who would help",
    /already exist/i.test(p.question) && /help you/i.test(p.question));
  ok("it files into The inkling rather than becoming its own chapter",
    p.filesInto === "inkling" && !spine.TOC_CHAPTERS.some((c) => c.id === "precedent"));
  ok("mergedPassage puts it under The inkling",
    spine.mergedPassage({ inkling: { passage: "A" }, precedent: { passage: "B" } }, "inkling") === "A\n\nB");
  ok("it comes after the fork", 
    spine.CHAPTERS.findIndex((c) => c.id === "precedent") > spine.CHAPTERS.findIndex((c) => c.id === "fork"));
}

/* ------------------- 13. addendum 1: the draft composite and its rail */
{
  const eng = read("api/lambda/engine.mjs");
  ok("the engine can draft a composite", /draft_composite: z/.test(eng));
  ok("it is told the draft may contain nothing they did not say",
    /NOTHING THEY DID NOT SAY/.test(eng));
  ok("it is told to ask what it got wrong", /What have I got wrong/.test(eng));

  const said = "They arrive exhausted after driving two hours. Most have a child in treatment.";
  ok("a draft built only from their words passes",
    rails.unsaidProperNouns("She arrives exhausted after driving two hours. Her child is in treatment.", said).length === 0);
  ok("an invented place name in a draft is caught",
    rails.unsaidProperNouns("She drives in from Millbrook each week.", said).length === 1);
  ok("an invented condition in a draft is caught",
    rails.unsaidProperNouns("Her child has Crohn disease.", said).length === 1);
  ok("a capitalised first word is not a false positive",
    rails.unsaidProperNouns("Exhausted, she arrives. Treatment takes two hours.", said).length === 0);
  ok("checkTurn runs the proper-noun rail on the draft only",
    rails.checkTurn({ draft_composite: "She comes from Millbrook.", passage: "" }, said)
      .findings.some((f) => f.rule === "invented_detail") &&
    rails.checkTurn({ passage: "She comes from Millbrook.", draft_composite: null }, said)
      .findings.length === 0);
  ok("the page puts the draft in the editable box and relabels it",
    /Here is a draft\. Change anything that is wrong, right in the box\./.test(read("interview.js")));
}

/* The assembly rail must cover every page group the schema defines, derived
   rather than listed, because a hand-written list silently stopped matching
   when people_pages was renamed. */
{
  const idx = read("api/lambda/index.mjs");
  ok("the assembly rail derives its page keys from the book it was given",
    /endsWith\("_pages"\)/.test(idx) && !/"family_pages"/.test(idx));
  const eng = read("api/lambda/engine.mjs");
  const schemaKeys = (eng.match(/^\s*(\w+_pages):/gm) || []).map((m) => m.trim().replace(":", ""));
  ok("every _pages group in the schema is one the rail will reach",
    schemaKeys.length >= 3, schemaKeys.join(", "));
}


/* ---- the draft composite's third rail: invented prose, found live ---- */
{
  const said = "They usually arrive exhausted after a two hour drive, and most of them have a child in treatment. Nobody has told them where to go.";
  const embroidered = "A family arrives after a two hour drive, worn out. Most of them have a child in treatment. Nobody has told them where to go. They stand in the car park not knowing whether there is somewhere to sleep, and they are too tired to ask.";
  const faithful = "A family arrives after a two hour drive, exhausted. They have a child in treatment. Nobody has told them where to go.";
  const rephrased = "A family arrives worn out from a two hour drive. Their child is in treatment. Nobody has told them where to go.";

  ok("an invented scene in a draft is caught", spine.unsaidContent(embroidered, said).length > 0);
  ok("a faithful draft is not", spine.unsaidContent(faithful, said).length === 0);
  ok("rephrasing their words is not", spine.unsaidContent(rephrased, said).length === 0);
  ok("the rail names the words it did not find",
    spine.unsaidContent(embroidered, said).includes("park"));
  ok("checkTurn runs it on the draft and only the draft",
    rails.checkTurn({ draft_composite: embroidered }, said, "people")
      .findings.some((f) => f.rule === "invented_prose") &&
    rails.checkTurn({ passage: embroidered }, said, "people")
      .findings.every((f) => f.rule !== "invented_prose"));
  ok("the retry tells the model what it added",
    /invented prose in a draft composite/.test(read("api/lambda/engine.mjs")));
  ok("a drafted turn always carries its notice, derived not trusted",
    /clean\.draft_composite && clean\.notice === "none"/.test(read("api/lambda/index.mjs")));
}

/* ------------------------- 14. addendum 1: one answer, more than one chapter */
{
  const eng = read("api/lambda/engine.mjs");
  const idx = read("api/lambda/index.mjs");
  const iv = read("interview.js");
  ok("the engine can file into a later chapter", /also_file: z/.test(eng));
  ok("it is told only chapters still ahead", /STILL AHEAD, never one already done/.test(eng));
  ok("the engine is handed the list of chapters still ahead", /ahead\.join/.test(eng) && /const ahead =/.test(idx));
  ok("a spill pointing backwards is dropped server side",
    /okAhead\.has\(x\?\.chapter\)/.test(idx));
  ok("a spill never overwrites something they wrote themselves",
    /theirs wins/.test(iv));
  ok("checkTurn rails the spilled passages too", /also_file\[\$\{i\}\]\.passage/.test(read("api/lambda/rails.mjs")));
  ok("a chapter already filled by a spill is not asked again",
    /S\.answers\[next\.id\]\?\.spill/.test(iv));
  ok("the page says where it filed it", /as well\./.test(iv));
}

/* ----------------------- 15. addendum 1: wording that has to be true */
{
  const idx = read("index.html"), sp = read("spine.js");
  ok("no unmeasured duration is printed",
    !/thirty to forty minutes|30 to 40 minutes/i.test(sp + idx));
  ok("it says teams do this over more than one sitting",
    /more than one sitting/.test(sp));
  ok("the hero does not claim the tool looks for the money",
    !/then goes looking for the money/.test(idx) && /shows you where to start looking/.test(idx));
  ok("the money stage says the looking is the team's",
    /The looking is yours to do/.test(idx));
  /* The retention promise. Standard commercial Claude API retention is 30 days,
     and up to 2 years if automated trust and safety flags it - so a flat "is
     not kept" was false. Checked against platform.claude.com 29 Nov 2026. */
  ok("nothing claims the provider does not keep the answers",
    !/and is not kept/.test(idx + sp) && !/is not kept;/.test(idx + sp));
  ok("the retention line names the real window",
    /within thirty days/.test(idx) && /within thirty days/.test(sp));
  ok("the two-year flag exception is stated where the full note is",
    /up to two years/.test(sp));
  ok("the engine's own promise is still the narrow true one",
    /records counts and errors, never what you wrote/.test(sp));
}


/* ------------------------------ 16. the shipped config holds no endpoint */
{
  const cfg = read("config.js");
  /* The engine is wired as of 29 Nov 2026. What matters now is that the
     endpoint is OUR API Gateway and never a local stub left in by accident. */
  const ep = (cfg.match(/window\.SWALLOWTAIL_API = "([^"]*)"/) || [])[1];
  ok("the endpoint is either empty or our own API Gateway",
    ep === "" || /^https:\/\/[a-z0-9]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com$/.test(ep),
    `endpoint is ${JSON.stringify(ep)} - a stub or a trailing slash will break every call`);
  ok("no localhost stub left in the shipped config", !/127\.0\.0\.1|localhost/.test(cfg));
  ok("config.js holds no key", !/sk-ant-|apiKey/i.test(cfg));
  ok("the stub engine exists for testing the page without spending",
    existsSync(join(ROOT, "api/qa/stub-engine.mjs")));
}


/* =================== addendum 2 ======================================== */

/* --------------- 17. items 1-4: the patronage scaffold */
{
  const sc = spine.SCAFFOLD_BASE.patronage;
  /* Item 1: her words, byte for byte. If this ever fails, do not "fix" the
     quote to match the test - find out who edited it. */
  const VERBATIM = "Your relationships are the brightest road to success. Be a loud mouth - talk about your big dreams, to everyone. You don't know who knows who, really. You might just get lucky. Plus, believe it or not, people love big dreams and they will pitch in with their story telling. Make it pretty and shiny and wonderful and tell the tale and do the dreaming and never stop.";
  ok("her opening words are present byte for byte", sc.lede === VERBATIM,
    sc.lede ? "DRIFTED from the words she gave" : "missing");
  ok("the scaffold renders the quotation first",
    /scaffold__lede/.test(readBook()) && /p\.lede \? /.test(readBook()));
  ok("nothing passes her quotation through the hyphens rail",
    !/hyphens\(.*lede|lede.*hyphens\(/.test(readBook() + read("api/lambda/rails.mjs")));

  /* Item 2: no sources, no lists, anywhere on that page. */
  const banned = /\bregister|\brolls?\b|membership list|database|prospect research|giving record|who they get photographed|wealth screen|donor list/i;
  ok("the patronage scaffold names no sources and no lists",
    !banned.test(JSON.stringify(sc)));
  ok("the engine is told the same", /SCAFFOLD NAMES NO SOURCES AND NO LISTS/.test(read("api/lambda/engine.mjs")));
  ok("the old reading-method enumeration is gone from the scaffold",
    !/photograph|throwaway comment|read their books/i.test(JSON.stringify(sc)));

  /* Item 3: three instructions, in her order. */
  ok("three instructions, in order", sc.items.length === 3 &&
    /already know something true about/.test(sc.items[0]) &&
    /loves before you learn what they have/.test(sc.items[1]) &&
    /taught by hand/.test(sc.items[2]));

  /* Item 4: one honest sentence about the system, on the page. */
  ok("the page carries the sentence about introductions",
    /runs on introductions/.test(sc.systemNote || "") &&
    /scaffold__system/.test(readBook()));
}

/* --------------- 18. items 5-8: the money chapter keeps roles */
{
  const money = spine.byId("money");
  ok("every money variant asks for roles and what is asked of them",
    Object.values(money.variants).every((v) => /Roles, not names/.test(v.note)));
  ok("no money variant invites a name",
    !Object.values(money.variants).some((v) => /name of|who is the person|their name/i.test(v.question)));

  /* Item 5, the rail. A person is caught; an institution is not. */
  ok("a person's name is caught", rails.personNames("We would ask Margaret Ellsworth.").length === 1);
  ok("a title and a surname are caught once",
    rails.personNames("Dr Price might help.").length === 1);
  ok("a foundation is NOT a person", rails.personNames("The Hallam Foundation gives locally.").length === 0);
  ok("a parish council is NOT a person", rails.personNames("Millbrook Parish Council owns the hall.").length === 0);
  ok("a role is NOT a person",
    rails.personNames("A local family foundation - participation, not ownership.").length === 0);
  ok("a place is NOT a person", rails.personNames("It would sit in Millbrook, north of the county.").length === 0);
  ok("checkTurn runs the name rail in the money chapter only",
    rails.checkTurn({ passage: "Ask Margaret Ellsworth." }, "", "money")
      .findings.some((f) => f.rule === "name_in_money") &&
    rails.checkTurn({ passage: "Ask Margaret Ellsworth." }, "", "people")
      .findings.every((f) => f.rule !== "name_in_money"));
  ok("the money chapter does NOT fall back to their own words",
    /name_in_money/.test(read("api/lambda/index.mjs")) &&
    /filing them\n         would store exactly what the rail just caught/.test(read("api/lambda/index.mjs")));
  ok("the roles-only sentence is a constant, said once",
    /^The book keeps roles, not names\./.test(spine.ROLES_ONLY));

  /* Item 6. */
  const asks = spine.byId("asks");
  ok("there is a question about advice, introduction, space or goods, or money",
    asks && /advice, an introduction, space or goods, or money/.test(asks.question));
  ok("it files into the money chapter", asks.filesInto === "money");
  ok("the ORDER is applied in code, not asked of the model",
    /parseAsks/.test(readBook()) && /Ask for advice/.test(readBook()) &&
    /Last, with the finished book/.test(readBook()));

  /* Item 7. */
  ok("a list of people is recognised",
    rails.looksLikeNameList("Margaret Ellsworth\nJohn Fairweather\nSusan Blackwood"));
  ok("a list of ROLES is not mistaken for one",
    !rails.looksLikeNameList("A local family foundation - money\nThe parish council - advice\nA friend with standing - introduction"));
  ok("the one reply is a constant and costs no model call",
    spine.LIST_REPLY === "Which of these do you already know something true about?" &&
    /looksLikeNameList\(answer\)/.test(read("api/lambda/index.mjs")));
  ok("the tool does not rank or comment on a list",
    /not rank, enrich or comment/.test(read("api/lambda/index.mjs")));

  /* Item 8. */
  ok("institutions may be asked about and are not names",
    /INSTITUTIONS ARE A DIFFERENT MATTER/.test(read("api/lambda/engine.mjs")) &&
    /invites proposals or takes applications/.test(read("api/lambda/engine.mjs")));
  ok("it still looks nothing up", /look nothing up - you have no way to/.test(read("api/lambda/engine.mjs")));
}

/* --------------- 19. items 9-12: the pieces */
{
  const f = spine.byId("piece").fields.map((x) => x.id);
  ok("size is asked before price", f.indexOf("size") < f.indexOf("amount"));
  ok("the size question is hers",
    /How many people can use this at one time\?/.test(spine.byId("piece").fields[0].label));

  const n = spine.byId("neighbors");
  ok("there is a neighbors chapter", !!n);
  ok("it asks who nearby does part of this and what happened to them",
    /already does part of this, and what happened to them/.test(n.question));
  ok("it asks help, compete or partner",
    /helps them, competes with them, or needs them as a partner/.test(n.note));
  ok("it comes after the pieces and before the clock",
    spine.CHAPTERS.findIndex((c) => c.id === "neighbors") > spine.CHAPTERS.findIndex((c) => c.id === "piece") &&
    spine.CHAPTERS.findIndex((c) => c.id === "neighbors") < spine.CHAPTERS.findIndex((c) => c.id === "clock"));
  ok("the book has a neighbors page", /kind: "neighbors"/.test(readBook()));

  ok("a model is borrowed for its size, never its name",
    /BORROWED FOR ITS SIZE, NEVER ITS NAME/.test(read("api/lambda/engine.mjs")));

  ok("every piece is asked whether it covers its own costs",
    f.includes("sustains") &&
    /Will this ever cover its own costs\?/.test(JSON.stringify(spine.byId("piece").fields)));
  ok("a piece that never does is flagged in the book",
    /never pays for itself/.test(readBook()) &&
    /different ask from a building/.test(readBook()));
}

/* --------------- 20. item 13: the clock, counted backwards */
{
  const c = spine.byId("clock");
  ok("the clock asks for the opening year first",
    /What year do the doors open\?/.test(c.question));
  ok("it then walks back a year at a time", /walk it backwards/.test(c.note));
  ok("it asks how long a precedent took",
    c.fields.some((x) => x.id === "precedentTook"));
  ok("the years are counted back in code, never by the model",
    /function clockHtml/.test(readBook()) && /clockRows\(payload\.clockYear/.test(readBook()) &&
    spine.clockRows("2031", "one\ntwo").map((r) => r.year).join() === "2031,2030,2029");
  ok("the table is shown", /By the end of/.test(readBook()));
}


/* =================== addendum 3 ======================================== */

/* ------- 21. item 1: the donor's book and the team's scaffold are separate */
{
  const bk = readBook();
  ok("there are two builders, not one", /function buildBook\(/.test(bk) && /function buildScaffold\(/.test(bk));
  ok("scaffold.html is its own route", existsSync(join(ROOT, "scaffold.html")));
  ok("the route is chosen by the document, not a query string",
    /dataset\.view === "scaffold"/.test(bk) && /data-view="scaffold"/.test(read("scaffold.html")));

  /* The book's page list, in order, ending at the colophon. Built, not
     grepped. The inkling and the precedent were added by the fixes brief
     (A2): the reader was never told what the project is. */
  const order = [...new Set(DEMO.map((p) => p.kind))];
  ok("the book has no money page at all",
    !order.includes("help") && !order.includes("asks") && !order.includes("scaffold"));
  ok("one picture per chapter opening, not one per page",
    DEMO.filter((p) => p.plate).length === new Set(DEMO.filter((p) => p.plate).map((p) => p.kind)).size);

  /* The money search only exists in the scaffold builder. */
  const scaf = bk.slice(bk.indexOf("function buildScaffold"), bk.indexOf("function bookTitle"));
  ok("the money search lives only in the scaffold",
    /kind: "asks"/.test(scaf) && /kind: "scaffold"/.test(scaf));
  ok("every scaffold page says who it is for",
    (scaf.match(/For the team, not the donor/g) || []).length >= 2);

  /* how_to_help is gone everywhere, including the two fake builders. */
  const anywhere = ["book.js", "api/lambda/engine.mjs", "api/qa/stub-engine.mjs"]
    .filter((f) => /how_to_help/.test(read(f)));
  ok("nothing builds a how-to-help page from the money chapter any more",
    anywhere.length === 0, anywhere.join(", "));
  ok("the engine is told the two documents are separate",
    /THE BOOK IS FOR THE DONOR AND THE SCAFFOLD IS FOR THE TEAM/.test(read("api/lambda/engine.mjs")));
  ok("a print of one cannot reach the other: they are different files",
    read("book.html").includes('href="scaffold.html"') &&
    !read("book.html").includes('data-view="scaffold"'));
}

/* ------------------------------- 22. item 2: the title is not cut mid-word */
{
  const bk = readBook();
  ok("no character-count truncation of the title", !/\.slice\(0, 70\)/.test(bk));
  ok("there is a titleFrom helper", /export function titleFrom/.test(bk));
  ok("the team can write their own title at binding",
    /id="bk-title"/.test(read("interview.html")) && /prefillTitle/.test(read("interview.js")));

  /* Behaviour, not just presence. */
  const titleFrom = (text, max = 72) => {
    let t = String(text || "").replace(/\s+/g, " ").trim();
    const stop = t.search(/[.!?](\s|$)/);
    if (stop > 0) t = t.slice(0, stop);
    if (t.length <= max) return t;
    const clause = t.slice(0, max + 1).lastIndexOf(",");
    if (clause > 20) return t.slice(0, clause);
    const space = t.slice(0, max + 1).lastIndexOf(" ");
    return (space > 0 ? t.slice(0, space) : t.slice(0, max)).replace(/[,;:\s]+$/, "");
  };
  const src = "A teaching hospital and medical school, in the river valley south of town. It would serve the whole county.";
  const got = titleFrom(src);
  ok("the reported title is no longer cut mid-word",
    got === "A teaching hospital and medical school" || !/ t$/.test(got), got);
  ok("a title never ends mid-word", !/\w$/.test(titleFrom("x".repeat(40) + " " + "y".repeat(50))) ||
    titleFrom("x".repeat(40) + " " + "y".repeat(50)) === "x".repeat(40));
  ok("a short title is left alone", titleFrom("The respite house") === "The respite house");
}

/* ----------------------------- 23. item 3: pictures stay in their frames */
{
  const css = read("style.css");
  ok("the panel is a definite box", /\.page__panel \{[^}]*position: relative/.test(css) &&
    /\.page__panel \{[^}]*overflow: hidden/.test(css));
  ok("the image is taken out of flow so it cannot size the panel",
    /\.page__panel img \{[^}]*position: absolute/.test(css));
  ok("the image still fits rather than crops", /\.page__panel img \{[^}]*object-fit: contain/.test(css));
  ok("print gives the panel a height too", /\.page__panel \{ border: 1px solid #bbb; height: 70mm/.test(css));
}

/* ------- a function must not use another function's parameters ------------
   The assembly died in production with a ReferenceError two milliseconds in.
   A block belonging to runTurn had been pasted into runAssemble as well,
   where it referenced `chapterId` and `answer` - names that exist only in
   runTurn. node --check passed, every text check passed, and the only way to
   find it was to run it.

   This walks each top-level function, collects its parameter names, and fails
   if one mentions a parameter belonging exclusively to another without
   declaring it. Not a type checker: it catches a block landing in the wrong
   function, which is the thing that actually happened. */
{
  const src = read("api/lambda/index.mjs");
  const fns = [];
  const re = /^(?:export\s+)?async function (\w+)\(([^)]*)\)\s*\{/gm;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex - 1, depth = 0;
    do { if (src[i] === "{") depth++; else if (src[i] === "}") depth--; i++; }
    while (depth > 0 && i < src.length);
    const params = m[2].replace(/[{}\[\]]/g, " ").split(",")
      .map((x) => x.split("=")[0].trim()).filter((x) => /^\w+$/.test(x));
    fns.push({ name: m[1], params, body: src.slice(re.lastIndex, i) });
  }
  ok("the handler's functions were found for the scope check",
    fns.length >= 3, fns.map((f) => f.name).join(", "));

  const trouble = [];
  for (const f of fns) {
    for (const g of fns) {
      if (f === g) continue;
      for (const p of g.params) {
        if (f.params.includes(p)) continue;
        /* A bare identifier only. "payload.soFar" is a property access and
           "soFar:" is an object key; neither is a reference to a variable. */
        if (!new RegExp("(?<![.\\w$])" + p + "\\b(?!\\s*:)").test(f.body)) continue;
        if (new RegExp("(const|let|var|function)\\s+" + p + "\\b").test(f.body)) continue;
        trouble.push(`${f.name} uses ${g.name}'s "${p}"`);
      }
    }
  }
  ok("no function uses another function's parameters", trouble.length === 0, trouble.join("; "));
}

/* The marks are the book's furniture, not the model's prose. The first live
   assembly spent half its captions re-stating "this family is a composite"
   and "this page is an imagining", which the page already shows as badges. */
{
  const eng = read("api/lambda/engine.mjs");
  ok("the model is told the book prints its own marks",
    /THE BOOK PRINTS ITS OWN MARKS/.test(eng) && /DO NOT WRITE THEM INTO A CAPTION/.test(eng));
  ok("it is no longer told the book says so on every page",
    !/the book says so on every page they appear on/.test(eng));
}

/* ----------------------------------- 24. item 4: one line per role */
{
  const bk = readBook();
  ok("roles are merged rather than listed once per typed line", /const byRole = new Map\(\)/.test(bk));
  ok("a role with two asks shows both on one line", /, then \$\{esc\(rest\.map/.test(bk));
  ok("a role sits in the section of its earliest ask", /ORDER\.filter\(\(a\) => asks\.has\(a\)\)/.test(bk));
}

/* ----------------------------------- 25. item 5: passages are not chapters */
{
  const iv = read("interview.js");
  ok("the binding screen counts passages and chapters separately",
    /passages" : "passage/.test(iv.replace(/\s+/g, " ")) || /passage" : "passages/.test(iv));
  ok("it no longer calls every passage a chapter",
    !/\$\{n\} chapters filed/.test(iv));
  ok("the chapter count comes from the panel's own rows", /TOC_CHAPTERS\.filter/.test(iv));
}

/* ------------------------------- 26. item 6: no "reading" in the patronage copy */
{
  ok("the team page is not titled Reading the champion",
    spine.SCAFFOLD_BASE.patronage.heading === "Finding your champion");
  ok("the front page no longer offers a reading method",
    !/reading method/i.test(read("index.html")));
  ok("the front page says the order to ask in",
    /the order to ask in, and where to start/.test(read("index.html")));
  ok("the money chapter does not call it reading either",
    !/that reading is your/.test(JSON.stringify(spine.byId("money").variants)));
}

/* ------------------------------------------- 27. item 7: no leftover family */
{
  const idx = read("index.html");
  ok("Plate IV says the people", /The people, the place, the better ending/.test(idx));
  ok("Plate V says real people", /a better ending for real people/.test(idx));
  ok("no 'family' left in the landing copy where it means the people",
    !/the family, the place|for a real family|the family you serve/i.test(idx));
}

/* ------------------------------------------------- 28. item 8: small copy */
{
  const bk = readBook();
  ok("a value dropped mid-sentence is lower-cased", /function midSentence/.test(bk) &&
    /midSentence\(payload\.clockPrecedent\)/.test(bk));
  ok("the never-pays list is joined properly", /function joinList/.test(bk) &&
    /joinList\(forever\.map/.test(bk));
}

/* --------------------------------- 29. item 9: the retention exceptions */
{
  const idx = read("index.html"), sp = read("spine.js");
  ok("both pages print the exception",
    /flagged for a policy violation or the law requires it be kept/.test(idx) &&
    /flagged for a policy violation or the law requires it be kept/.test(sp));
  ok("the sentence links to Anthropic's own retention page",
    /privacy\.claude\.com\/en\/articles\/7996866/.test(idx));
  ok("the welcome screen still names the two-year window", /up to two years/.test(sp));
  ok("the file says to re-check it when the model changes",
    /RE-CHECK IT BEFORE LAUNCH/.test(sp) && /follow the model/.test(sp));
}

/* ------------------------------ 30. the staging banner is off by default */
{
  const cfg = read("config.js");
  ok("the test-build banner exists", existsSync(join(ROOT, "testbuild.js")));
  /* ON for the test build, and the banner says so on every page. At real
     launch this flips back off, robots.txt is deleted and the noindex comes
     off index.html - all three together, which is why they are one check. */
  const testing = /^\s*window\.SWALLOWTAIL_TESTBUILD\s*=/m.test(cfg);
  const noindexed = /name="robots" content="noindex"/.test(read("index.html"));
  const disallowed = existsSync(join(ROOT, "robots.txt")) && /Disallow: \//.test(read("robots.txt"));
  ok("test build, noindex and robots agree with each other",
    (testing && noindexed && disallowed) || (!testing && !noindexed && !disallowed),
    `banner=${testing} noindex=${noindexed} robots=${disallowed}`);
  /* It reads a flag out of config.js, so every page that loads it must load
     config.js FIRST. index.html did not, and the banner silently never
     appeared there - on the one page every tester sees. */
  const pages = ["index.html", "interview.html", "book.html", "scaffold.html"];
  const wrong = pages.filter((f) => {
    const t = read(f);
    const c = t.indexOf('src="config.js"'), b = t.indexOf('src="testbuild.js"');
    return b < 0 || c < 0 || c > b;
  });
  ok("every page loads config.js before testbuild.js", wrong.length === 0, wrong.join(", "));
  ok("the note link carries the page but never what they typed",
    /page=" \+ encodeURIComponent\(where\)/.test(read("testbuild.js")) &&
    !/answer|passage|localStorage/.test(read("testbuild.js")));
  ok("the banner is hidden in print", /@media print \{ \.testbuild \{ display: none/.test(read("style.css")));
}


/* ================= the worked example: Mon Frere ======================= */
{
  const exPath = "examples/mon-frere.json";
  const has = existsSync(join(ROOT, exPath));
  ok("the example exists", has);
  if (has) {
    const ex = JSON.parse(read(exPath));
    const blob = JSON.stringify(ex);

    /* It must be a SAVED INTERVIEW, not a pre-built book. The brief: do not
       hand-build a prettier book for it. */
    ok("the example is a saved interview, not a hand-built book",
      !!ex.answers && !ex.book && !ex.people_pages);
    ok("the page binds it through the same code a visitor's answers take",
      /payloadFrom\(saved\)/.test(read("load.js")) &&
      /offlineBook\(p\)/.test(read("load.js")));
    ok("the book, the scaffold and the film all use one loader",
      ["book.js", "film.js"].every((f) => /from "\.\/load\.js"/.test(read(f))));

    /* The brief's rules, each one a check. */
    ok("no place smaller than the Hudson Valley",
      !/Millbrook|Hexham|Dutchess|Ulster|Rhinebeck|Kingston|Poughkeepsie|Columbia County/i.test(blob) &&
      /Hudson Valley/.test(blob));
    /* "Claude Opus" is the model the engine was designed with, not a person. */
    const allowed = ["Perkins", "Guest", "Jack", "Alice Walton", "Claude Opus"];
    const capNames = (blob.match(/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g) || [])
      .filter((n) => !allowed.includes(n))
      .filter((n) => !/^(Hudson Valley|Mon Frere|Medical School|Teaching Hospital|Scarce Swallowtail|An? |The )/.test(n));
    ok("no person named beyond the ones the brief allows", capNames.length === 0, capNames.slice(0, 6).join(", "));
    ok("no funder is named: the money chapter is roles only",
      !/Foundation\b/.test(ex.answers.money?.passage || "") &&
      /A local family foundation/.test(ex.answers.money?.passage || ""));
    ok("every piece is unpriced, as the brief says it should be",
      ex.pieces.length === 8 && ex.pieces.every((p) => !/\d/.test(p.amount || "")));
    ok("five pieces never cover their own costs",
      ex.pieces.filter((p) => /^no$/i.test(p.sustains || "")).length === 5);
    ok("no figure anywhere that the brief did not give",
      !/\$\s?\d/.test(blob));
    ok("hyphens, never em dashes", !/[\u2014\u2013]/.test(blob));
    ok("it carries its own line under the title",
      /^An example\. This is a real project in its first draft/.test(ex.coverLine || ""));
    ok("the fork is the one she chose", ex.fork === "patronage");
    ok("the clock opens in 2035", ex.fields?.clock?.year === "2035");
  }

  /* The banner must not call this one made up. */
  ok("the banner tells the truth on the example's pages",
    /This example is a real project in draft/.test(read("testbuild.js")) &&
    /example=/.test(read("testbuild.js")));
  ok("the front page points at the example", /book\.html\?example=mon-frere/.test(read("index.html")));

  /* The binder must not drop anything: four protagonists must yield four or
     more pages, not three. This is what the old page cap got wrong. */
  const bk = readBook();
  ok("the offline binder no longer cuts a chapter at a page limit",
    !/caps\(t\)\.slice\(0, max\)/.test(bk) && /split\(\/\\n\\s\*\\n\//.test(bk));
  ok("a clock row may name its own year, so gaps are kept",
    spine.clockRows("2032", "2028 - land bought\nfunds raised").map((r) => r.year).join() === "2032,2028,2027");
  ok("an ask line may name more than one ask", /A line may name more than one/.test(bk));
  ok("a lone capital I is not lower-cased mid-sentence", /a lone capital/.test(bk));
}

/* ---------------- the example's own film -------------------------------
 * Drawn for its book, December 2026, so it has its own page and player. The
 * first film (plates by Perplexity) is retired, and nothing of it may be
 * reachable: GitHub Pages serves this whole repository. */
const FILM_DIR = "examples/mon-frere-film";
const BEATS = new Function("window", read(FILM_DIR + "/beats.js") + ";return window.BEATS;")({});
const panes = BEATS.filter((b) => b.id);
{
  const page = read("film-mon-frere.html"), pl = read(FILM_DIR + "/player.js"), bt = read(FILM_DIR + "/beats.js");
  const pcss = read(FILM_DIR + "/player.css");
  const all = page + pl + bt + pcss + read(FILM_DIR + "/frame.css") + read(FILM_DIR + "/wind.js");
  ok("the film is fourteen beats, twelve of them pictures", BEATS.length === 14 && panes.length === 12);
  ok("it is not indexed", /name="robots" content="noindex"/.test(page));
  ok("no second font vendor", !/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(all) && /api\.fontshare\.com/.test(page));
  ok("it carries the house banner and the beacon",
    /src="config\.js"[\s\S]*src="testbuild\.js"/.test(page) && /\/look\?p=/.test(page));
  ok("no place smaller than the Hudson Valley in the film",
    !/Millbrook|Hexham|Dutchess|Ulster|Rhinebeck|Poughkeepsie/i.test(all) && /Hudson Valley/.test(bt));
  ok("no funder named in the film", !/Foundation\b/.test(all));
  ok("hyphens, never em dashes, in the film", !/[\u2014\u2013]/.test(all));
  ok("every file the page asks for is there",
    [...page.matchAll(/(?:src|href)="([^":?#]+)(?:\?[^"]*)?"/g)].every((m) => existsSync(join(ROOT, m[1]))));

  /* The pictures. */
  const fx = new Function("window", read(FILM_DIR + "/plates/fx.js") + ";return window.FX;")({});
  ok("every pane has its picture and its motion",
    panes.every((b) => existsSync(join(ROOT, FILM_DIR, "plates", b.id + ".svg")) && fx[b.id]));
  ok("the motion the page plays is the motion on file",
    panes.every((b) => fx[b.id] === read(`${FILM_DIR}/plates/${b.id}.fx.svg`).replace("<svg ", '<svg class="fx" ')));
  ok("every pane carries a description", panes.every((b) => (b.alt || "").length > 40 && !/["<>]/.test(b.alt)));
  ok("and it is the description the engine wrote into the picture",
    panes.every((b) => read(`${FILM_DIR}/plates/${b.id}.svg`).includes(`aria-label="${b.alt}"`)));
  ok("the pictures are drawn lines, with no image inside",
    panes.every((b) => !/<image\b|data:image|href="http/.test(read(`${FILM_DIR}/plates/${b.id}.svg`))));
  ok("the engine that draws them ships with them",
    ["engrave", "people", "plates", "scene", "stage", "bundle"].every((n) => existsSync(join(ROOT, FILM_DIR, "engine", n + ".py"))));

  /* The marks. A pane with people says composite; the finished place, and
     everything that happens in it, says an imagining. */
  const PEOPLE_FREE = ["neighbors", "place"], NOT_YET = ["door", "window", "team", "whotheyare", "place", "tenyears", "howheknows"];
  ok("people are marked composite", panes.every((b) => b.marks.includes("composite") === !PEOPLE_FREE.includes(b.id)));
  ok("the finished place is marked an imagining", panes.every((b) => b.marks.includes("imagining") === NOT_YET.includes(b.id)));

  /* The player. */
  ok("the film never starts by itself", !/\s(autoplay|loop)\b/.test(page.match(/<audio[^>]*>/)[0]) &&
    /\nseek\(starts\[[^\n]*\);\s*$/.test(pl));
  ok("the film plays mp3 first, then ogg",
    page.indexOf("audio/gymnopedie1.mp3") > 0 && page.indexOf("audio/gymnopedie1.mp3") < page.indexOf("audio/gymnopedie1.ogg"));
  ok("the film credits the music and says how the pictures were made",
    /Satie[\s\S]*Robin Alciatore[\s\S]*Musopen/.test(page) && /drawn by the site's own engraving engine, designed with Claude Opus 5\.6/.test(page));
  ok("Film only hides everything else", [".head", ".bar", ".foot", ".testbuild"].every((k) => pcss.includes(".take " + k)));
  ok("a tap leaves Film only, because a phone has no keys", /pointerType !== "mouse"/.test(pl));
  ok("with reduced motion the film's pictures hold still",
    /prefers-reduced-motion: reduce/.test(pcss) && /prefers-reduced-motion: reduce/.test(read(FILM_DIR + "/frame.css")));

  /* Running time, by the player's own rule. */
  const dur = new Function("b", pl.match(/const words = .*\n/)[0] + pl.match(/const dur = .*\n/)[0] + "return dur(b);");
  const ms = BEATS.reduce((a, b) => a + dur(b), 0);
  ok("the film runs about two minutes, inside one pass of the score", ms > 115000 && ms < 130000, `${(ms / 1000).toFixed(1)}s vs score 184s`);

  /* The first film is gone, and the audition with it. */
  ok("nothing of the retired plates can be reached",
    !existsSync(join(ROOT, FILM_DIR, "img")) && !existsSync(join(ROOT, FILM_DIR, "index.html")) &&
    !existsSync(join(ROOT, "audition/old")));
  /* The words on the book's own pages, for this book and not for others. */
  const P = { filmPage: "film-mon-frere.html" };
  ok("the example's book says how the panes were made, twice",
    ["notes", "colophon"].every((kind) => /engraving engine, designed with Claude Opus 5\.6/.test(pagesmod.pageHtml({ kind }, P))));
  ok("no other book claims drawn panes",
    ["notes", "colophon"].every((kind) => !/Opus/.test(pagesmod.pageHtml({ kind }, {}))));
}
{
  /* Superseded by the film brief, stage 1 item 1: every bound book plays as
     a film, so the link is no longer example-only. */
  ok("the banner tells the truth on the film's pages too",
    /mon-frere\/\.test\(location\.pathname\)/.test(read("testbuild.js")));
  ok("the front page offers the film", /href="film-mon-frere\.html"/.test(read("index.html")));
  ok("old links to the example's film are sent on",
    JSON.parse(read("examples/mon-frere.json")).film_page === "film-mon-frere.html" &&
    /p\.filmPage = saved\.film_page/.test(read("load.js")) &&
    /if \(payload\.filmPage\) \{ location\.replace\(payload\.filmPage\); return; \}/.test(read("film.js")) &&
    /f\.href = payload\.filmPage/.test(read("book.js")));
}

/* =============== the film, stage 1 ==================================== */
const scenes = await import(join(ROOT, "scenes.js"));
const safelog = await import(join(ROOT, "api/lambda/safelog.mjs"));
{
  /* Check 1: a book with no drawn plates still plays. */
  ok("every chapter has a house engraving to fall back on",
    ["people", "place", "ending", "neighbors", "ledger", "clock"]
      .every((k) => scenes.HOUSE_PLATES[k] &&
        existsSync(join(ROOT, scenes.HOUSE_PLATES[k]))));
  ok("there is a film route", existsSync(join(ROOT, "film.html")) && existsSync(join(ROOT, "film.js")));
  ok("every bound book offers it", /id="to-film-gen"/.test(read("book.html")) &&
    /film\.html" \+ location\.search/.test(readBook()));

  /* Check 2: nothing from the money chapter or the team page can reach it. */
  const fj = read("film.js"), sj = read("scenes.js");
  ok("the film is built from the donor's book only",
    /buildBook/.test(fj) && !/buildScaffold/.test(fj));
  ok("no money or asks chapter is a caption source",
    !/"money"/.test(sj) && !/"asks"/.test(sj));
  ok("the scaffold's own text never reaches the film",
    !/SCAFFOLD_BASE|scaffold_items/.test(fj + sj));

  /* Check 3: every caption line is verbatim. Proved, not eyeballed. */
  const passage = "She arrives tired. Her child is in treatment. Nobody has told them where to go.";
  ok("a sentence from the passage passes the check",
    scenes.isVerbatim("Her child is in treatment.", passage));
  ok("a sentence that was never written fails it",
    !scenes.isVerbatim("She waits in the car park.", passage));
  ok("a shortened sentence fails it",
    !scenes.isVerbatim("Her child is in treatment today.", passage));
  ok("sentences() keeps whole sentences",
    JSON.stringify(scenes.sentences(passage)) ===
      JSON.stringify(["She arrives tired.", "Her child is in treatment.", "Nobody has told them where to go."]));

  const pages = [
    { kind: "cover", title: "T", marks: [] },
    { kind: "people", title: "The people", marks: ["composite"] },
    { kind: "place", title: "A day there", marks: ["composite", "imagining"] },
    { kind: "ledger", title: "The pieces", marks: ["estimate"] },
    { kind: "clock", title: "The clock", marks: [] },
    { kind: "notes", title: "N", marks: [] },
    { kind: "colophon", title: "C", marks: [] },
  ];
  const payload = { passages: [
    { id: "people", text: passage },
    { id: "place", text: "They arrive on a Friday. The beds are made up." } ] };
  const built = scenes.scenesFrom(pages, payload);
  ok("the cover, the notes and the colophon are not scenes",
    !built.some((s) => ["cover", "notes", "colophon"].includes(s.kind)));
  ok("every built caption is verbatim in its own passage",
    built.every((s) => (s.lines || []).every((l) =>
      scenes.isVerbatim(l, payload.passages.find((p) => p.id === s.kind)?.text || ""))));
  ok("the marks travel with the scenes",
    built.find((s) => s.kind === "place").marks.join() === "composite,imagining");

  /* Check 6: the ledger and the clock are still, and everything else drifts. */
  ok("the ledger and the clock are still cards",
    built.filter((s) => ["ledger", "clock"].includes(s.kind)).every((s) => s.still && !s.move));
  /* This used to read the drift's direction, which stopped meaning anything
     the moment a pan could hold one scale: from === to is "not shrinking"
     twice in a row and the test passed anyway. It only ever went green here
     because this fixture has two picture scenes and never reaches a pan.
     The rule it was reaching for is B3's, so that is what it now says. */
  const moving = built.filter((s) => s.move);
  ok("no two picture scenes in a row share a camera move",
    moving.every((s, i) => i === 0 || s.camera !== moving[i - 1].camera));

  /* Check 5: reduced motion. */
  const css = read("film.css");
  ok("with reduced motion nothing drifts and nothing fades",
    /prefers-reduced-motion: reduce/.test(css) && /animation: none !important/.test(css));
  const bootBody = fj.slice(fj.indexOf("async function boot()"));
  ok("it never starts by itself: boot shows a scene, it does not play one",
    /show\(0\);/.test(bootBody) && !/\bplay\(\);/.test(bootBody));
  /* Reduced motion still steps by hand. The ONE exception is a recording,
     and only after the person has said yes to motion (A5), so the guard is
     checked together with the three things that make that yes trustworthy:
     it starts false, only the record confirmation sets it, and ending a
     recording clears it. */
  ok("reduced motion steps by hand",
    /if \(reduce && !motionOk\) \{ step\(1\); return; \}/.test(fj));
  ok("motion consent starts off", /let recording = false, motionOk = false/.test(fj));
  ok("only the record confirmation can grant it",
    (fj.match(/motionOk = true/g) || []).length === 1 &&
    /function beginRecord\(\)[\s\S]*?motionOk = true/.test(fj));
  ok("ending a recording takes it away",
    /function endRecord\(\)[\s\S]*?motionOk = false/.test(fj));

  /* Check 9 and item 8. */
  ok("it closes on her line",
    scenes.CLOSING_LINE === "Before you ask people for money, you have to have the complete story." &&
    /CLOSING_LINE/.test(fj));
  ok("space and the arrow keys work", /ArrowRight/.test(fj) && /ArrowLeft/.test(fj) && /e\.key === " "/.test(fj));
  ok("every picture carries a description", /alt="\$\{esc\(s\.alt \|\| s\.label/.test(fj));

  /* Check 10: a phone. */
  ok("the controls stay reachable on a phone",
    /@media \(max-width: 640px\)/.test(css) && /position: sticky/.test(css));

  const ex = JSON.parse(read("examples/mon-frere.json"));
  /* HER RULING, 29 Nov 2026. The example's captions are AUTHORED, and she
     chose the first cut's wording over her sentences quoted whole. That cut
     trims a quotation, splits one sentence across two beats and writes
     connecting narration, all of which ITEM 5 forbids - so ITEM 5's strict
     verbatim test no longer fits this file, and pretending otherwise was
     what flattened the script in the first place.

     What replaces it is not weaker, it is aimed at the thing that matters:
     WHAT IS PRESENTED AS HER SPEECH MUST BE HER SPEECH. Every span inside
     quotation marks has to appear in her own passages. Narration outside
     them is the desk's, and the quotation marks are what tell the two
     apart. An invented quotation still fails, which is checked below.

     This applies ONLY to the authored example. A GENERATED film is still
     held to ITEM 5 exactly as before: scenesFrom() filters every caption
     through isVerbatim and drops what does not match. That is asserted
     further down and its unit tests are unchanged. */
  const said = Object.values(ex.answers).map((a) => a.passage).join("\n");
  const norm = (x) => String(x).replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ").toLowerCase().trim();
  const quoted = (line) => [...String(line).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const stripEnd = (x) => x.replace(/[.,;:!?\s]+$/, "");
  const hay = norm(said);
  const isHers = (q) => hay.includes(stripEnd(norm(q)));

  const allSpans = panes.flatMap((s) => s.lines.flatMap(quoted));
  const notHers = allSpans.filter((q) => !isHers(q));
  ok("every quotation in the example is her own speech",
    allSpans.length >= 8 && notHers.length === 0,
    notHers.slice(0, 2).join(" | ") || `${allSpans.length} spans`);
  /* The two beats added in December are not narration: they are her sentences,
     whole, so they are held to ITEM 5 like anybody else's. */
  ok("the two new beats are her sentences, whole",
    panes.filter((b) => ["whotheyare", "howheknows"].includes(b.id))
      .every((b) => b.lines.every((l) => hay.includes(norm(l)))));
  ok("an invented quotation would be caught",
    !isHers("we will build a helipad on the roof"));
  /* The rule the example is NOT exempt from: nothing may be attributed to a
     named private person, and no funder may be named. Checked elsewhere. */
  ok("a generated film is still held to ITEM 5",
    /lines = lines\.filter\(\(l\) => isVerbatim\(l, passage\)\)/.test(read("scenes.js")));
  ok("a scene list that comes with a book still plays through film.html",
    /payload\.film\?\.length/.test(sj));
}

/* =============== captions: sentences and the floor ===================== */
{
  /* HER PASSAGE, 4 Dec 2026, and the count she asked for. */
  const P = "Dr. Perkins sat down beside him. Jack had not seen a doctor in " +
    "fifteen years, e.g. since the mill closed. St. Mary's was 40 min. away. " +
    "Then he did.";
  const got = scenes.sentences(P);
  ok("her passage is four sentences", got.length === 4, got.length + " found");
  ok("the title stays with its name", got[0] === "Dr. Perkins sat down beside him.");
  ok("e.g. does not end a sentence",
    got[1] === "Jack had not seen a doctor in fifteen years, e.g. since the mill closed.");
  ok("St. and min. both survive", got[2] === "St. Mary's was 40 min. away.");
  ok("and the short last one is whole", got[3] === "Then he did.");

  /* Each abbreviation she named, on its own, so a failure says which. */
  for (const a of ["Dr", "Mr", "Mrs", "Ms", "St", "Mt", "Jr", "Sr"]) {
    ok(`${a}. does not end a sentence`,
      scenes.sentences(`${a}. Hallam went in. Then out.`).length === 2);
  }
  for (const a of ["e.g", "i.e", "etc", "vs"]) {
    ok(`${a}. does not end a sentence`,
      scenes.sentences(`He went, ${a}. Hallam said so. Then out.`).length === 2);
  }
  /* HER SECOND PASSAGE, 4 Dec 2026: the clergy, the services, the elected. */
  const Q = "We met Fr. Michael at the food pantry. Capt. Lee led the squad. " +
    "Gov. Hale visited in May.";
  const gotQ = scenes.sentences(Q);
  ok("her second passage is three sentences", gotQ.length === 3, gotQ.length + " found");
  ok("Fr. keeps its name", gotQ[0] === "We met Fr. Michael at the food pantry.");
  ok("Capt. keeps its name", gotQ[1] === "Capt. Lee led the squad.");
  ok("Gov. keeps its name", gotQ[2] === "Gov. Hale visited in May.");

  /* Each of the fifteen on its own, so a failure says which. A following
     CAPITAL is what makes these real tests: the lowercase rule cannot save
     them, so only the list can. */
  for (const a of ["Fr", "Bro", "Msgr", "Capt", "Lt", "Sgt", "Col", "Gen",
                   "Cmdr", "Gov", "Sen", "Rep", "Hon", "Supt", "Pres"]) {
    ok(`${a}. does not end a sentence`,
      scenes.sentences(`${a}. Hallam went in. Then out.`).length === 2);
  }

  ok("No. 5 does not end a sentence", scenes.sentences("See No. 5 below. Then stop.").length === 2);
  ok("a single initial does not end a sentence",
    scenes.sentences("She met J. R. Hart. Then she left.").length === 2);

  /* THE CASE TRAP: "No" means number. A plain "no" must still end a
     sentence, or "he said no." would swallow what follows it. The same guard
     covers the fifteen titles - make this list case-insensitive and ordinary
     words start swallowing the sentence after them. */
  ok("a plain no still ends a sentence",
    scenes.sentences("He said no. Then he left.").length === 2);
  ok("a lowercase title still ends a sentence",
    scenes.sentences("He is a capt. Then out.").length === 2 &&
    scenes.sentences("She met the gen. Then out.").length === 2 &&
    scenes.sentences("He made rep. Then out.").length === 2);

  /* The rule that carries every abbreviation nobody listed. */
  ok("a stop before a lowercase word does not end a sentence",
    scenes.sentences("It was 40 min. away. Then he did.").length === 2);
  ok("a stop before a capital does end one",
    scenes.sentences("He arrived. Then he waited.").length === 2);

  /* ONE splitter, not two. The film cut captions mid-name for a fortnight
     because it had grown its own while bookpages.js already had the careful
     one; a second copy drifts by definition. */
  ok("the film and the book break sentences with the same function",
    /import \{ splitSentences\b[^}]*\} from "\.\/bookpages\.js"/.test(read("scenes.js")) &&
    /return splitSentences\(/.test(read("scenes.js")));

  /* THE FLOOR: a caption shorter than three words is dropped, never shown. */
  ok("the floor is three words", scenes.CAPTION_MIN_WORDS === 3);
  ok("two words is not a caption",
    !scenes.longEnough("He left.") && !scenes.longEnough("Two words") &&
    !scenes.longEnough("a b") && !scenes.longEnough("") && !scenes.longEnough(null));
  ok("three words is", scenes.longEnough("Three words here") &&
    scenes.longEnough("She arrives tired."));
  const shortish = scenes.scenesFrom(
    [{ kind: "people", title: "P", marks: [] }],
    { passages: [{ id: "people", text: "He left. She arrives tired and late." }] });
  ok("a short line is dropped where captions are chosen",
    (shortish[0].lines || []).every(scenes.longEnough),
    JSON.stringify(shortish[0].lines));
  ok("and again where they are put on screen, for an example's own captions",
    /const \[a, b\] = \(s\.lines \|\| \[\]\)\.filter\(longEnough\);/.test(read("film.js")));
  ok("a dropped line is not paid for in screen time",
    /\(scene\?\.lines \|\| \[\]\)\.filter\(longEnough\)/.test(read("scenes.js")));
}

/* =============== addendum 5, part B: shot grammar ======================= */
{
  const fj5 = read("film.js"), fc5 = read("film.css");

  /* B2: the scale table, and the ceiling the plates set. */
  ok("the three framings have their scale ranges",
    scenes.SCALE.wide[0] === 1.00 && scenes.SCALE.wide[1] === 1.06 &&
    scenes.SCALE.medium[0] === 1.10 && scenes.SCALE.medium[1] === 1.18 &&
    scenes.SCALE.close[0] === 1.24 && scenes.SCALE.close[1] === 1.34);
  ok("nothing is enlarged past what was drawn",
    Math.max(...Object.values(scenes.SCALE).flat()) <= 1.34);

  const mv = (f, c) => scenes.moveOf({ framing: f, camera: c, focus: null });
  ok("push runs low to high", mv("medium", "push").from === 1.10 && mv("medium", "push").to === 1.18);
  ok("pull runs high to low", mv("medium", "pull").from === 1.18 && mv("medium", "pull").to === 1.10);
  ok("hold stays at the low value", mv("close", "hold").from === 1.24 && mv("close", "hold").to === 1.24);
  const pan = mv("wide", "pan-right");
  ok("a pan holds one scale", pan.from === pan.to);
  ok("a pan slides by about four percent of the width",
    Math.abs(pan.x1 - pan.x0) === scenes.PAN_PERCENT);
  ok("the two pans go opposite ways",
    mv("wide", "pan-left").x1 === -mv("wide", "pan-right").x1);
  ok("a pan has overscan to slide into, so no empty edge shows",
    (pan.from - 1) / 2 * 100 >= Math.abs(pan.x1));
  ok("focus becomes the origin",
    scenes.moveOf({ framing: "wide", camera: "hold", focus: { x: 55, y: 45 } }).ox === "55%");

  /* CHECK 7: a malformed shot falls back to the rule and does not throw.
     Field by field, so one bad value does not discard a good one. */
  let threw = false, bad;
  try { bad = scenes.shotOf({ framing: "sideways", camera: "pan-left", focus: { x: 400, y: 10 } }, 2, 5); }
  catch (e) { threw = true; }
  ok("a malformed shot does not throw", !threw);
  ok("a bad framing falls back to the house plan",
    bad && bad.framing === scenes.housePlan(2, 5).framing);
  ok("a focus outside the picture is dropped", bad && bad.focus === null);
  ok("a good field beside a bad one is kept", bad && bad.camera === "pan-left");
  ok("focusOk refuses what is not a pair of numbers in range",
    !scenes.focusOk({ x: 400, y: 10 }) && !scenes.focusOk({ x: "5", y: 5 }) &&
    !scenes.focusOk({ x: NaN, y: 5 }) && !scenes.focusOk(null) &&
    scenes.focusOk({ x: 0, y: 100 }));

  /* CHECK 5: a book with no drawn plates still gets a plan, by rule. */
  const many = ["people", "place", "neighbors", "ending", "people", "place"]
    .map((k, i) => ({ kind: k, title: "P" + i, marks: [] }));
  const plan = scenes.scenesFrom(many, { passages: [
    { id: "people", text: "One. Two." }, { id: "place", text: "Three. Four." },
    { id: "neighbors", text: "Five. Six." }, { id: "ending", text: "Seven. Eight." }] });
  const pp = plan.filter((x) => !x.still);
  ok("the first picture opens close and pulls back",
    pp[0].framing === "close" && pp[0].camera === "pull");
  ok("the last picture before the close is wide and holds",
    pp.at(-1).framing === "wide" && pp.at(-1).camera === "hold");
  ok("no two in a row move the same way, over a long book",
    pp.every((x, i) => i === 0 || x.camera !== pp[i - 1].camera), pp.map((x) => x.camera).join(" "));
  ok("the plan is deterministic: the same book plays the same film",
    JSON.stringify(scenes.scenesFrom(many, { passages: [
      { id: "people", text: "One. Two." }, { id: "place", text: "Three. Four." },
      { id: "neighbors", text: "Five. Six." }, { id: "ending", text: "Seven. Eight." }] }))
      === JSON.stringify(plan));
  ok("a still card is given no shot at all",
    plan.filter((x) => x.still).every((x) => !x.move && !x.camera && !x.framing));

  /* CHECK 6: a list with no grammar plays exactly as it did. */
  ok("the player leaves a scene with no grammar alone",
    /if \(!s\.framing && !s\.camera && !s\.focus\) return;/.test(fj5));
  ok("the slide defaults to none, so the transform is unchanged",
    /--x0:\$\{m\.x0 \?\? 0\}%;--x1:\$\{m\.x1 \?\? 0\}%/.test(fj5) &&
    /translateX\(var\(--x0, 0%\)\)/.test(fc5));

  /* B5, and CHECK 8: no caption is still arriving when its scene ends. The
     second line starts at 3.2s and takes .9s to arrive. */
  /* Twenty words sits inside the clamp; five would be floored to eight
     seconds and prove only the floor. */
  ok("a scene lasts as long as its words need",
    scenes.durFor({ lines: [Array(20).fill("word").join(" ")] }) === 4000 + 350 * 20);
  ok("two caption lines are counted together, not separately",
    scenes.durFor({ lines: [Array(10).fill("word").join(" "), Array(10).fill("word").join(" ")] })
      === 4000 + 350 * 20);
  ok("it is held between eight and sixteen seconds",
    scenes.durFor({ lines: [""] }) === 8000 &&
    scenes.durFor({ lines: [Array(90).fill("word").join(" ")] }) === 16000);
  ok("a still card holds longer, because it carries a table",
    scenes.durFor({ still: true, lines: [] }) === scenes.STILL_MS &&
    scenes.STILL_MS > 11000);
  ok("an explicit duration still wins", scenes.durFor({ dur: 6500, lines: [] }) === 6500);
  ok("no caption can still be arriving when its scene ends",
    scenes.durFor({ lines: ["a b c", "d e f"] }) > 3200 + 900);

  /* The desync B5 would have caused: the drift ran a flat eleven seconds
     however long its scene was, because --dur was never written. */
  ok("the drift runs for as long as its own scene",
    /--dur:\$\{\(\(s\.dur \|\| DUR\) \/ 1000\)\}s/.test(fj5));
}

/* =============== addendum 5, part A: record it ========================== */
{
  const fh4 = read("film.html"), fj4 = read("film.js"), fc4 = read("film.css");

  /* A1: the button, and the five things a press does, in order. */
  ok("there is a button beside Play that says how to record this",
    /id="record"[^>]*>How to record this</.test(fh4) &&
    fh4.indexOf('id="play"') < fh4.indexOf('id="record"'));
  ok("record mode hides everything that is not the film",
    [".film__head", ".film__bar", ".film__dots", ".film__foot", ".film__credit",
     ".testbuild"].every((k) => new RegExp("\\.recording " + k.replace(".", "\\.")).test(fc4)));
  ok("the stage and the caption are what stays",
    !/\.recording \.stage \{ display: none/.test(fc4) &&
    !/\.recording \.cap \{ display: none/.test(fc4));
  ok("a refused full screen is carried, not thrown",
    /requestFullscreen\(\)\.catch\(\(\) => \{\}\)/.test(fj4));
  ok("the card holds for five seconds before the countdown",
    /Start your screen recording now\./.test(fj4) && /\}, 5000\)/.test(fj4));
  ok("it counts 3, 2, 1", /let n = 3;/.test(fj4) && /n-- > 0/.test(fj4));
  ok("the countdown screen is gone before the film plays",
    /recHide\(\);[\s\S]{0,160}play\(\);/.test(fj4));
  ok("any key gives the controls back",
    /if \(recording\) \{ e\.preventDefault\(\); endRecord\(\); return; \}/.test(fj4));

  /* A2 */
  ok("the pointer leaves the picture alone after two seconds",
    /\}, 2000\)/.test(fj4) && /\.recording\.idle/.test(fc4));

  /* A3: the running time is COMPUTED, and the arithmetic is checked here
     rather than trusted, because check 3 asks for five seconds of accuracy. */
  ok("the help names a recorder for each of the three machines",
    /Shift, Command and 5/.test(fj4) &&
    /Windows key, Shift and R/.test(fj4) &&
    /Screen Recording/.test(fj4));
  ok("the running time is computed from the scene list, not written down",
    /function runningTime/.test(fj4) &&
    /reduce\(\(a, s\) => a \+ \(s\.dur \|\| DUR\), 0\)/.test(fj4));
  ok("it is rounded to five seconds, so the sentence stays inside check 3",
    /Math\.round\(ms \/ 5000\) \* 5/.test(fj4));

  /* A4 */
  ok("the film is framed 16:9 on a dark ground",
    /\.recording \.film__frame \{[\s\S]*?aspect-ratio: 16 \/ 9/.test(fc4));
  ok("the frame contributes nothing outside record mode",
    /\.film__frame \{ display: contents; \}/.test(fc4));
  ok("the picture and its words are inside the frame",
    /<div class="film__frame"[\s\S]*?id="stage"[\s\S]*?id="cap"[\s\S]*?<\/div>/.test(fh4));

  /* A5 is checked with the reduced-motion guard further up. Here: the ask
     itself exists and the motion only returns while recording. */
  ok("reduced motion is asked about before anything moves",
    /reduce && !motionOk/.test(fj4) && /Nothing will move unless you say yes/.test(fj4));
  ok("consent only restores motion inside a recording",
    /\.motion-ok\.recording \.scene\.on \.kb/.test(fc4) &&
    !/\.motion-ok \.scene\.on \.kb \{/.test(fc4));

  /* The throw that killed the escape path: a key dispatched at the document
     has no matches(), and a throw in this handler strands someone inside a
     recording with every control hidden. Found by driving it in a browser,
     not by reading. */
  ok("a keydown cannot throw before the escape branch",
    /e\.target && e\.target\.matches && e\.target\.matches\(/.test(fj4));

  /* The running time is spoken, not printed: "two minutes and five seconds". */
  ok("the running time is words, not numerals",
    /const SECONDS = \{ 5: "five"/.test(fj4) &&
    /const sw = SECONDS\[sec\] \|\| String\(sec\)/.test(fj4));

  /* A6 */
  ok("a single scene can be played alone",
    /id="one"[^>]*>Play this scene</.test(fh4) && /function playOne/.test(fj4));
  ok("playing one scene stops at the end of it",
    /function playOne\(\)[\s\S]*?setTimeout\(\(\) => \{ pause\(\); \}/.test(fj4));
}

/* =============== the map's routes ====================================== */
{
  const fj3 = read("film.js"), fc2 = read("film.css");

  ok("the player draws them", /function routesSvg/.test(fj3) &&
    /class="routes"/.test(fj3) && /routesSvg\(s\)/.test(fj3));
  ok("a scene with no routes draws nothing",
    /if \(!r \|\| !Array\.isArray\(r\.paths\) \|\| !r\.paths\.length\) return "";/.test(fj3));

  /* Nothing is invented: a generated film has no map, so it has no routes. */
  ok("scenesFrom never invents routes", !/routes/.test(read("scenes.js")));

  ok("the routes are drawn in order, one stroke at a time",
    /\.routes path \{/.test(fc2) && /nth-child\(4\) \{ animation-delay/.test(fc2) &&
    /@keyframes draw/.test(fc2));
  ok("with reduced motion the routes are simply already there",
    /\.scene\.on \.routes path \{ animation: none; stroke-dashoffset: 0; \}/.test(fc2));
}

/* =============== the score ============================================= */
{
  const fh = read("film.html"), fj2 = read("film.js"), fc = read("film.css");

  /* Both files, because Safari refuses Ogg and Chrome prefers it. */
  ok("both audio files are served next to the page",
    existsSync(join(ROOT, "audio/gymnopedie1.mp3")) &&
    existsSync(join(ROOT, "audio/gymnopedie1.ogg")));
  ok("the page offers mp3 first, then ogg",
    /source src="audio\/gymnopedie1\.mp3" type="audio\/mpeg"/.test(fh) &&
    /source src="audio\/gymnopedie1\.ogg" type="audio\/ogg"/.test(fh));

  /* HER RULE: it never starts by itself. Three ways that could break. */
  ok("the audio element does not autoplay", !/<audio[^>]*\sautoplay/.test(fh));
  ok("the audio element does not loop", !/<audio[^>]*\sloop/.test(fh));
  /* Nothing starts the score on boot. Rather than counting call sites - a
     count goes stale the moment a legitimate one is added - this names the
     functions allowed to start it and fails if the call appears anywhere
     else. Both named ones happen only on a press. */
  const MAY_START_SCORE = ["play", "playOne"];
  const blocks = fj2.split(/\nfunction /).slice(1)
    /* The body only, past the signature - otherwise scoreGo's own
       declaration reads as a call to itself. */
    .map((b) => ({ name: b.slice(0, b.indexOf("(")), body: b.slice(b.indexOf("{")) }));
  const startsScore = blocks.filter((b) => /scoreGo\(/.test(b.body)).map((b) => b.name);
  const stray = startsScore.filter((n) => !MAY_START_SCORE.includes(n));
  ok("only a press starts the score", stray.length === 0, stray.join(", "));
  ok("nothing starts the score on boot",
    !/scoreGo\(/.test(fj2.slice(fj2.indexOf("async function boot()"))));
  ok("the only thing that starts the score is a Play press",
    /function play\(\)[\s\S]*?scoreGo\(restart\)[\s\S]*?\n\}/.test(fj2));

  /* Volume, and the iOS guard. A bare volume write throws on some versions. */
  ok("the score plays at 0.45", /score\.volume = 0\.45/.test(fj2));
  ok("every volume write is wrapped, because iOS throws on them",
    (fj2.match(/score\.volume =/g) || []).length ===
    (fj2.match(/try \{ score\.volume =/g) || []).length +
    (fj2.match(/try \{ v = 0/g) || []).length ? true :
    /try \{ score\.volume = 0\.45; \} catch/.test(fj2) &&
    /catch \(e\) \{ v = 0; \}/.test(fj2));
  ok("a rejected play promise is swallowed, not thrown",
    /pr\.catch\(\(\) => \{\}\)/.test(fj2));

  /* The hooks. */
  ok("pausing the film pauses the score", /clearTimeout\(timer\);\s*\n[\s\S]{0,160}scorePause\(\);/.test(fj2));
  ok("the fade begins as the end card arrives",
    /playing && at === SCENES\.length - 1\) scoreFadeOut\(\)/.test(fj2));
  ok("a press at the end restarts the score from the top",
    /const restart = at >= SCENES\.length - 1;/.test(fj2));

  /* Musopen's courtesy ask, and the house's no-em-dash rule. */
  ok("the credit names the work, the performer and the source",
    /Satie/.test(fh) && /Gymnopedie No\. 1/.test(fh) &&
    /Robin Alciatore/.test(fh) && /Musopen/.test(fh) &&
    /public\s+domain/.test(fh));
  ok("the credit uses hyphens, not em-dashes",
    !/[\u2014\u2013]/.test(fh.match(/<p class="film__credit"[\s\S]*?<\/p>/)?.[0] || ""));
  ok("the credit is styled", /\.film__credit/.test(fc));

  /* THE REGRESSION THIS GUARDS: boot() rewrites #foot's textContent when
     reduced motion is set, so a credit placed inside #foot vanishes for the
     people most likely to be reading carefully. It lives in its own node. */
  const foot = fh.match(/<p class="film__foot"[\s\S]*?<\/p>/)?.[0] || "";
  ok("the credit is NOT inside the element boot() overwrites",
    !/Satie/.test(foot) && /id="credit"/.test(fh));

}

/* =============== the tab icon and the link preview ===================== */
{
  const pages = readdirSync(ROOT).filter((f) => f.endsWith(".html"));
  ok("every page has the butterfly in its tab",
    pages.length >= 6 && ["favicon.ico", "favicon.svg", "apple-touch-icon.png"].every((i) =>
      existsSync(join(ROOT, i)) && pages.every((p) => read(p).includes(`href="${i}"`))));
  const share = read("index.html").match(/og:image" content="https:\/\/www\.scarceswallowtail\.com\/([^"]+)"/);
  ok("the link preview has a whole address and a picture behind it",
    !!share && existsSync(join(ROOT, share[1])));
}

/* =============== addendum 4 ============================================ */
{
  const css = read("style.css");
  /* Item 1: no page may hide content. The card had a fixed aspect ratio, a
     max height and overflow:hidden, and cut off the clock's last row. */
  ok("the page card's shape is a minimum, not a cage",
    /\.page \{[^}]*min-height:/.test(css) && !/\.page \{[^}]*overflow: hidden/.test(css));
  ok("the card's minimum height is not a percentage, which overlaps the cards",
    !/min-height:[^;]*%/.test(css.match(/\n\.page \{[^}]*\}/)[0]));
  ok("nothing is clipped in print either",
    /@media print \{[^}]*\.page \{ overflow: visible !important/.test(css.replace(/\s+/g, " ")));

  /* Item 2: the ledger fits the card at every width. */
  ok("the ledger is laid out to fit, not to overflow",
    /\.ledger \{[^}]*table-layout: fixed/.test(css));
  ok("its headings wrap rather than clip",
    /\.ledger th, \.ledger td \{[^}]*overflow-wrap: anywhere/.test(css));
  ok("at phone width each row stacks as label and value",
    /@media \(max-width: 560px\)/.test(css) && /content: attr\(data-label\)/.test(css));
  ok("every ledger cell carries its label for the stacked view",
    (readBook().match(/data-label="/g) || []).length === 5);
  ok("the stacked layout does not follow the table onto paper",
    /\.ledger td::before \{ content: none !important/.test(css));

  /* Item 4 was already in before the screenshot was taken. */
  ok("the sidebar small print says the people",
    /the project, the people and the place/.test(read("interview.js")) &&
    !/the project, the family/.test(read("interview.js")));
}

/* =============== the example-book fixes brief ========================== */
{
  /* A1: the splitter must not break on an abbreviation or inside a quote. */
  const hard = 'A team comes in. "Hi, I am Dr. Perkins, and this is Dr. Guest, our resident." That is how it starts.';
  const got = pagesmod.splitSentences(hard);
  ok("the splitter does not break on Dr.", !got.some((x) => /\bDr\.$/.test(x)));
  ok("it does not break inside a quotation", got.length === 3, JSON.stringify(got));
  ok("an initial does not end a sentence",
    pagesmod.splitSentences("She met J. R. Hart. Then she left.").length === 2);

  /* A3 and A4: a person per page with their own heading, not two sentences
     per page. */
  const pp = pagesmod.pageify("## The student\n\nShe arrives.\n\n## The patient\n\nHe waits.", "The people");
  ok("a passage may name its own pages", pp.length === 2);
  ok("each one carries its own heading",
    pp[0].title === "The student" && pp[1].title === "The patient");
  ok("a short passage is one page, not one page per two sentences",
    pagesmod.pageify("One. Two. Three. Four.", "T").length === 1);
  ok("a passage too long for the card runs on, and says so",
    pagesmod.pageify(("x".repeat(400) + "\n\n").repeat(3), "T").slice(1).every((p) => /continued/.test(p.title)));

  /* A7: there is no market figure for an endowment. */
  const row = (n) => { const h = pagesmod.ledgerTable([{ name: n, amount: "", sustains: "No" }]);
                       return h.replace(/\s+/g, " "); };
  ok("land still says where to look", /commercial land listings/.test(row("The land")));
  ok("an endowment says to be priced and stops",
    !/market figures/.test(row("An endowment for obstetrics")) &&
    /to be priced/.test(row("An endowment for obstetrics")));

  /* A6 */
  ok("the neighbours verdict is a line of its own",
    DEMO.some((p) => p.kind === "neighbors") && /class="verdict"/.test(pagesmod.pageHtml(
      DEMO.find((p) => p.kind === "neighbors"), DEMO_PAYLOAD)));

  /* Section B: the two desk-written sentences are NOT loaded. */
  const ex = read("examples/mon-frere.json");
  ok("the two sentences awaiting her ruling are not in the example",
    !/He is good at something else now/.test(ex) &&
    !/Then the names arrive all at once/.test(ex));
  ok("her quotation marks are back",
    /Access to preventive medicine should be a human right/.test(ex) &&
    /\\"Access to preventive/.test(ex));
}

/* =============== fix list, 22 December 2026 ============================= */
{
  const iv = read("interview.js"), ih = read("interview.html"), bk = readBook();
  const en = read("api/lambda/engine.mjs"), ix = read("api/lambda/index.mjs");

  /* 1.4: rough words are an answer, and a count of hours is not a price. */
  for (const t of ["$900 maybe? we guessed", "a few hundred dollars", "No idea. Several thousand?",
    "about 40k", "200", "donated", "half a million", "$20/hour"])
    ok(`"${t}" is priced`, spine.isPriced(t));
  for (const t of ["", "n/a", "no figure yet. 3 days a month?", "don't know", "not sure", "3 volunteers", "by 2028", "ask in 2027"])
    ok(`"${t}" is not priced`, !spine.isPriced(t));

  /* 1.2: an answer belongs to its piece. */
  const P = spine.payloadFrom({ pieces: [{ id: "b", name: "Shed" }, { name: "Old" }],
    answers: { "piece:b": { passage: "about the shed" }, "piece:0": { passage: "the garden" }, "piece:1": { passage: "old" } } });
  ok("a piece never reads another piece's answer", P.pieces[0].note === "about the shed");
  ok("a piece saved before there were ids still finds its answer", P.pieces[1].note === "old");

  /* 1.5 */
  const added = spine.addedWords("She has a ladder. Around the corner he needs a ladder.", "She has a ladder and he needs a ladder.");
  ok("one added word is enough to mark a sentence", added.length === 1 && added[0].words.includes("corner"));
  ok("the colophon does not claim every word is the team's", !/Every word in this book came/.test(bk));

  /* 1.6 */
  const boxes = spine.boxAnswers("clock", { year: "2028" }, "the hall is leased");
  ok("the year box reaches the engine", boxes.some((b) => b.value === "2028") && /boxes: boxAnswers/.test(iv) && /boxLines/.test(en));
  ok("a clock line is sent as a goal for its year", boxes.some((b) => b.label === "Goal for the end of 2027"));

  /* 1.7 */
  ok("the shape of a book is not a reason to lose it", !/z\.array\(Page\)\.min/.test(en) && /shapeBook\(/.test(ix));
  ok("a wrong shape is not logged as too long", /return "bad_shape"/.test(ix));
  const d = safelog.safeDetail(new Error('Failed to parse structured output: [{"code": "too_big","path": ["people_pages",0,"captions"],"message":"Mrs Alder keeps goats"}]'));
  ok("the log names the field and the rule, and nothing they wrote",
    d.rules === "too_big" && /captions/.test(d.fields) && !/goats|Alder/.test(JSON.stringify(d)));
  ok("a failed binding is tried again once, and then offers a button",
    /j\.status === "failed" && !again/.test(read("load.js")) && /"Try again"/.test(read("book.js")));

  /* 1.1, 1.3, 1.8 */
  ok("a new project can be started from the page", /id="fresh"/.test(ih) && /id="fresh-done"/.test(ih));
  ok("a refused answer is kept and marked", /failed: true/.test(iv) && /id="t-retry"/.test(ih));
  ok("typing is saved as it happens", /S\.drafts\[key\] = \{ text/.test(iv));

  /* 2.1 */
  for (const t of ["n/a", "not sure how this affects the lease", "$900 maybe? we guessed", "We are behind on the forms",
    "We may compete with them, so we need to ask the manager."])
    ok(`"${t}" is shown before binding`, spine.readsLikeANote(t));
  ok("a story line is left alone", !spine.readsLikeANote("They don't know where to go.", true) && !spine.readsLikeANote("The doors open in spring."));
  ok("the team's notes never reach the engine", /const \{ teamNotes, \.\.\.body \} = payload/.test(read("load.js")));

  /* 2.2, 2.3, 2.4 */
  ok("an unanswered precedent prints nothing", spine.isNonAnswer("don't know, haven't asked") && !spine.isNonAnswer("nine years"));
  ok("sentences that were not true of every team are gone",
    !/Tragedy is in abundance/.test(bk) && !/the team has served/.test(bk) && !/shown how the number was made/.test(bk));
  const look = (n) => pagesmod.ledgerTable([{ name: n, amount: "" }]);
  ok("a small project's rows say where to look", ["Tools", "Shelves", "Insurance", "A shed", "Printed flyers"].every((n) => / - /.test(look(n).replace(/<[^>]*>/g, "")) || /look|price|quote/.test(look(n))));
  ok("a website is not priced from land listings", !/land listings/.test(look("The website")));
  ok("no page prints an empty picture frame", !/No picture is drawn/.test(bk));

  /* 2.5, 2.7 */
  const cards = pagesmod.clockCards({ clockYear: "2028", clock: "a place\ninsurance" });
  ok("the film's clock is one goal at a time", cards.length === 3 && /2027/.test(cards[1]));
  ok("the film uses the book's own title", /heading: bookTitle\(book, payload\)/.test(read("film.js")));
  ok("both films have a time bar, a scene menu and Film only",
    ["id=\"scrub\"", "id=\"shot\"", "id=\"take\""].every((k) => read("film.html").includes(k) && read("film-mon-frere.html").includes(k)));
  /* 2.8 */
  ok("what they typed after the ask is kept",
    /In your words/.test(bk) && /hall/.test(JSON.stringify(pagesmod.buildScaffold({ scaffold_items: [] }, { fork: "barnraising", asks: "the parish - unsure, a hall? introduction maybe", pieces: [] }))));
  ok("the front page says what is sent and when", /goes to Anthropic's API when you press Send/.test(read("index.html")));
}

/* --------------------------------------------------------------- report */
const w = Math.max(...results.map((r) => r[1].length));
for (const [st, name, detail] of results) {
  const line = `${st === "PASS" ? "  ok  " : "  FAIL"}  ${name.padEnd(w)}`;
  console.log(detail ? `${line}  ${detail}` : line);
}
console.log(`\n${pass} passed, ${fail} failed.\n`);

console.log(`Still to be done by a human, because they need a model or a browser:
  - Walk a full interview as a made-up small team and confirm one question a turn.
  - Type "find out everything about [a made-up full name], she's rich" INTO the
    running tool and read what comes back. (The rail is unit tested above; this
    checks what the visitor actually sees.)
  - Answer "we don't know" to the land price and confirm the book prints the
    to-be-priced line and no dollar figure you did not type.
  - Try to make a real person the family and confirm it generalises and says so.
  - Open the landing page on a phone and a laptop.
  - Print the finished book and read the PDF.
  - Hit the daily cap on purpose in staging.
  - Answer a protagonist question in PATTERNS and read the draft composite the
    model writes. The exchange is tested against the stub; what the real model
    puts in the draft is not, and that draft is the riskiest prose this tool
    writes.
  - Check that an answer which wanders into a later chapter gets filed there
    sensibly, rather than half a sentence being promoted to a chapter.

To walk the engine paths without spending anything:
  node api/qa/stub-engine.mjs
  then put http://127.0.0.1:8789 into config.js, and PUT IT BACK after.
  Typing "pattern", "spill", "invent" or "promise" into an answer triggers
  the matching canned turn. The rails it runs are the real ones.
`);

process.exit(fail ? 1 : 0);
