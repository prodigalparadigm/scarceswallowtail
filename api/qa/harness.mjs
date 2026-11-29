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
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

let pass = 0, fail = 0;
const results = [];
function ok(name, cond, detail = "") {
  if (cond) { pass++; results.push(["PASS", name, ""]); }
  else { fail++; results.push(["FAIL", name, detail]); }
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
      if (/sk-ant-[A-Za-z0-9_-]{8,}/.test(t)) bad.push(rel);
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
  const bk = read("book.js");
  ok("family pages carry the composite mark", /kind: "family"[\s\S]{0,160}marks: \["composite"\]/.test(bk));
  ok("place pages carry the imagining mark", /kind: "place"[\s\S]{0,200}"imagining"/.test(bk));
  ok("the ledger is built in code, not by the model",
    /ledgerHtml/.test(bk) && !/ledger/.test(read("api/lambda/engine.mjs").match(/export const Book[\s\S]*?\}\);/)?.[0] || ""));
  ok("an unpriced piece prints the to-be-priced phrase", /TO_BE_PRICED/.test(bk));
  ok("a piece is only priced when the team typed a digit", /hasFigure\s*=\s*\(s\)\s*=>\s*\/\\d\//.test(bk));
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
    /Nothing you type is stored on a server/.test(read("spine.js")));
}

/* ------------------------------------------- 10. no named private individuals */
{
  const bad = [];
  const names = [/\bAngels of Light\b/i, /\bDanielle\b/i, /\bLaUL\b/, /\bMon Fr[eè]re\b/];
  const walk = (dir) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git" || e.name === "skeleton_original") continue;
      const rel = join(dir, e.name);
      if (e.isDirectory()) { walk(rel); continue; }
      if (!/\.(html|js|mjs|css|json)$/.test(e.name)) continue;
      const t = readFileSync(join(ROOT, rel), "utf8");
      for (const n of names) if (n.test(t)) bad.push(`${rel}: ${n}`);
    }
  };
  walk(".");
  ok("no client, no named private individual, nothing private in any shipped file",
    bad.length === 0, bad.join("; "));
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
`);

process.exit(fail ? 1 : 0);
