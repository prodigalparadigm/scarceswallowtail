import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { randomUUID } from "node:crypto";
import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { CONFIG } from "./config.mjs";
import { takeToken, takeDailyBudget } from "./ratelimit.mjs";
import {
  INTERVIEW_SYSTEM, InterviewTurn, interviewPrompt,
  ASSEMBLE_SYSTEM, Book, shapeBook, assemblePrompt, RAIL_RETRY,
} from "./engine.mjs";
import { checkTurn, hyphensDeep, dossierAsk, numbersRail, looksLikeNameList } from "./rails.mjs";
import { safeDetail } from "./safelog.mjs";
import { byId, CHAPTERS, STORY_CHAPTERS, clockRows, DOSSIER_DECLINE, ROLES_ONLY, LIST_REPLY } from "./spine.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const lambda = new LambdaClient({});

/* ---------- the key ----------
   Read once per cold start from SSM, held in module scope, never logged,
   never returned. Rotating the parameter takes effect on the next cold start. */
let keyPromise = null;
function apiKey() {
  if (!keyPromise) {
    const ssm = new SSMClient({});
    keyPromise = ssm
      .send(new GetParameterCommand({ Name: CONFIG.ssmKeyParam, WithDecryption: true }))
      .then((r) => r.Parameter.Value)
      .catch((e) => { keyPromise = null; throw e; });   // don't cache a failure
  }
  return keyPromise;
}

function client(key) {
  const ws = process.env.ANTHROPIC_WORKSPACE_ID;
  return new Anthropic({
    apiKey: key,
    ...(ws ? { defaultHeaders: { "anthropic-workspace-id": ws } } : {}),
  });
}

/* Echo the caller's Origin when it is one of ours. This stops other WEBSITES
   using the endpoint from a browser. It does nothing against curl; the limits
   do that. */
function corsFor(event) {
  const h = event?.headers || {};
  const origin = h.origin || h.Origin || "";
  const ok = CONFIG.allowOrigins.includes(origin);
  return {
    "access-control-allow-origin": ok ? origin : CONFIG.allowOrigins[0],
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "POST, GET, OPTIONS",
    "access-control-max-age": "3600",
    "access-control-expose-headers": "retry-after",
    vary: "Origin",
  };
}
const json = (status, body, extra = {}, event = null) => ({
  statusCode: status,
  headers: { "content-type": "application/json", ...corsFor(event), ...extra },
  body: JSON.stringify(body),
});

const now = () => Math.floor(Date.now() / 1000);

const classify = (e) => {
  const m = String(e?.message ?? "");
  if (/Unterminated string|Unexpected end of JSON/i.test(m)) return "too_long";
  /* Whole, readable, and not the shape that was asked for. This used to be
     filed under too_long, which sent people looking for the wrong thing. */
  if (/Failed to parse structured output/i.test(m)) return "bad_shape";
  if (e?.status) return "api_" + e.status;
  return e?.kind || e?.name || "error";
};

/* ================================================================ a turn
   Synchronous. A turn is short enough to finish inside the request, which is
   what lets the page feel like a conversation rather than a job queue. */
async function runTurn({ chapterId, question, answer, soFar, fork, boxes = [] }, note) {
  const chapter = byId(chapterId);
  if (!chapter) return { error: "bad_chapter", message: "Unknown chapter." };

  /* Rule 1, enforced on the way IN. The decline is identical every time
     because it is a constant, not something the model is asked to produce.
     The turn still costs nothing: we never call the model at all. */
  if (dossierAsk(answer)) {
    note("dossier_declined", { chapter: chapterId });
    return {
      reflection: DOSSIER_DECLINE,
      passage: "",
      followup: question,
      draft_composite: null,
      also_file: [],
      notice: "asked_for_dossier",
      declined: true,
    };
  }

  /* Addendum 2 item 7. A list of people brought in wholesale gets ONE reply
     and no model call, because there is nothing to ask a model: the tool does
     not rank, enrich or comment on such a list. */
  if ((chapterId === "money" || chapterId === "asks") && looksLikeNameList(answer)) {
    note("name_list_declined", { chapter: chapterId });
    return {
      reflection: LIST_REPLY, passage: "", followup: null,
      draft_composite: null, also_file: [], notice: "brought_a_list", declined: true,
    };
  }

  const key = await apiKey();
  const c = client(key);
  /* What is still ahead, so `also_file` can only ever point forward. The page
     sends its position; the engine does not trust it for anything but this,
     and an unknown chapter simply means nothing is ahead. */
  const here = CHAPTERS.findIndex((ch) => ch.id === chapterId);
  const ahead = here < 0 ? [] : CHAPTERS.slice(here + 1)
    .filter((ch) => ch.id !== "piece" && !ch.filesInto)
    .map((ch) => ch.id);

  const messages = [{ role: "user", content: interviewPrompt({
    chapter: chapter.title, question, answer, soFar, fork,
    composite: !!chapter.composite, ahead, boxes,
  }) }];

  let usage = { input: 0, output: 0 };
  let retried = false;

  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await c.messages.parse({
        model: CONFIG.interviewModel,
        max_tokens: CONFIG.interviewMaxTokens,
        system: INTERVIEW_SYSTEM,
        messages,
        thinking: { type: "adaptive" },
        output_config: {
          format: zodOutputFormat(InterviewTurn),
          effort: CONFIG.interviewEffort,
        },
      });
    } catch (e) {
      throw Object.assign(e, { kind: classify(e) });
    }
    usage = {
      input: usage.input + (res.usage?.input_tokens ?? 0),
      output: usage.output + (res.usage?.output_tokens ?? 0),
    };
    if (res.stop_reason === "refusal")
      throw Object.assign(new Error("refused"), { kind: "refused" });
    if (res.stop_reason === "max_tokens")
      throw Object.assign(new Error("truncated"), { kind: "too_long" });
    if (!res.parsed_output)
      throw Object.assign(new Error("unparsed"), { kind: "unparsed" });

    /* The rails. The team's own words for this turn, plus everything they have
       already said, are the ONLY source a number may come from. */
    const said = [answer, ...boxes.map((b) => `${b.label} ${b.value}`),
      ...(soFar || []).map((s) => s.text)].join("\n");
    const { clean, findings } = checkTurn(res.parsed_output, said, chapterId);

    if (!findings.length) {
      /* Belt and braces on the direction of travel. The model was told only
         what is ahead; this drops anything that came back pointing elsewhere,
         so a spill can never overwrite a chapter the team has already
         settled. */
      const okAhead = new Set(ahead);
      clean.also_file = (clean.also_file || []).filter((x) => okAhead.has(x?.chapter)).slice(0, 2);
      /* The model wrote a draft on the first live call but left `notice` as
         "none", so the page never told the visitor what the box was. Derived
         here rather than trusted: if there is a draft, that is the notice. */
      if (clean.draft_composite && clean.notice === "none") clean.notice = "composite_drafted";
      return { ...clean, usage, retried };
    }

    note("rail_caught", {
      attempt,
      hits: findings.length,
      rules: findings.map((f) => f.rule),
      fields: findings.map((f) => f.field),
    });

    if (attempt === 1) {
      /* The money chapter is the exception to the fallback. Everywhere else,
         filing the team's own words is strictly safer than the tool's draft.
         Here it is not: their words are what carried the name, so filing them
         would store exactly what the rail just caught. File nothing, say why,
         and leave the question on the table. */
      if (findings.some((f) => f.rule === "name_in_money")) {
        note("rail_name_blocked", { chapter: chapterId });
        return {
          reflection: ROLES_ONLY, passage: "", followup: question,
          draft_composite: null, also_file: [],
          notice: "name_not_kept", usage, retried: true,
        };
      }

      /* Twice is not a slip, but failing the turn would lose the visitor's
         answer, which is the one thing in this tool that is actually theirs.
         So fall back to their own words, say so plainly, and carry on. That is
         strictly better than the tool's draft and it is honest about why. */
      note("rail_fallback");
      return {
        ...clean,
        passage: String(answer).trim(),
        reflection:
          "I have filed your answer exactly as you wrote it. My own draft put " +
          "in something you had not given me, so I have thrown the draft away " +
          "rather than let anything into the book that did not come from you.",
        followup: null,
        draft_composite: null,
        also_file: [],
        notice: "number_not_known",
        railFallback: true,
        usage,
        retried: true,
      };
    }
    retried = true;
    messages.push({ role: "assistant", content: JSON.stringify(res.parsed_output) });
    messages.push({
      role: "user",
      content: RAIL_RETRY.replace(
        "%FINDINGS%",
        findings.map((f) => `- ${f.rule} in ${f.field}: ${f.value ?? f.pattern}`).join("\n")
      ),
    });
  }
  throw Object.assign(new Error("rail"), { kind: "rail" });
}

/* ============================================================== assembly
   Runs in a worker invocation. One Sonnet call over the whole transcript can
   take longer than the 30 seconds API Gateway allows a request, so the page
   gets a ticket and polls, exactly as the Kurultai does for its document. */
async function runAssemble(payload, note) {

  const key = await apiKey();
  const c = client(key);
  const messages = [{ role: "user", content: assemblePrompt(payload) }];
  const said = [
    ...payload.passages.map((p) => p.text),
    ...(payload.pieces || []).map((p) => `${p.name} ${p.amount || ""} ${p.where || ""}`),
    payload.clock || "", payload.clockYear || "",
    ...clockRows(payload.clockYear, payload.clock).map((r) => String(r.year)),
    payload.project || "",
  ].join("\n");

  let usage = { input: 0, output: 0 };

  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      const stream = c.messages.stream({
        model: CONFIG.assembleModel,
        max_tokens: CONFIG.assembleMaxTokens,
        system: ASSEMBLE_SYSTEM,
        messages,
        thinking: { type: "adaptive" },
        output_config: { format: zodOutputFormat(Book) },
      });
      res = await stream.finalMessage();
    } catch (e) {
      throw Object.assign(e, { kind: classify(e) });
    }
    usage = {
      input: usage.input + (res.usage?.input_tokens ?? 0),
      output: usage.output + (res.usage?.output_tokens ?? 0),
    };
    if (res.stop_reason === "max_tokens")
      throw Object.assign(new Error("truncated"), { kind: "too_long", usage });
    if (res.stop_reason === "refusal")
      throw Object.assign(new Error("refused"), { kind: "refused" });
    if (!res.parsed_output)
      throw Object.assign(new Error("unparsed"), { kind: "unparsed" });

    const book = shapeBook(hyphensDeep(res.parsed_output));
    if (!book) throw Object.assign(new Error("missing chapter"), { kind: "bad_shape" });

    /* Every caption, title and scaffold item, against everything the team
       typed. The ledger is not checked here because the model never sees it:
       it is built in code from the team's own figures. */
    /* Built from the SCHEMA's own keys rather than a list written out here.
       That list still named the chapter by its old name, and the schema was
       renamed in addendum 1, so for three passes the numbers rail quietly
       skipped the people pages - the most important pages in the
       book and the likeliest place for an invented detail about a person.
       Nothing failed; it just stopped checking. Deriving the keys means a
       future rename cannot do that again. */
    const PAGE_KEYS = Object.keys(book).filter((k) => k.endsWith("_pages"));
    const texts = [
      book.title, book.cover_line,
      ...PAGE_KEYS.flatMap((k) =>
        (book[k] || []).flatMap((p) => [p.title, ...(p.captions || [])])),
      ...(book.scaffold_items || []),
    ].filter(Boolean).join("\n");

    const findings = numbersRail(texts, said);
    if (!findings.length) return { book, usage, retried: attempt > 0 };

    note("assemble_rail_caught", { attempt, hits: findings.length });
    if (attempt === 1) {
      /* Unlike a turn, there is no "their own words" fallback for a whole
         book, and a book with an invented figure in it is worse than no book.
         Fail closed and tell them to try again. */
      throw Object.assign(new Error("rail"), { kind: "rail", hits: findings.length });
    }
    messages.push({ role: "assistant", content: JSON.stringify(res.parsed_output) });
    messages.push({
      role: "user",
      content: RAIL_RETRY.replace(
        "%FINDINGS%",
        findings.map((f) => `- invented number "${f.value}"`).join("\n")
      ),
    });
  }
  throw Object.assign(new Error("rail"), { kind: "rail" });
}

/* ================================================================ handler */
export async function handler(event) {
  const started = Date.now();
  /* One line per request so tomorrow is evidence rather than guesswork.
     Counts, sizes and timings only: no project names, no answers, no book
     content. Nothing here identifies a team or the people they serve. */
  const note = (what, extra = {}) =>
    console.log("STAT " + JSON.stringify({ what, ms: Date.now() - started, ...extra }));

  /* ---- the worker invocation ---- */
  if (event?.swallowtailJob) {
    const { id, payload } = event.swallowtailJob;
    try {
      const { book, usage, retried } = await runAssemble(payload, note);
      await ddb.send(new UpdateCommand({
        TableName: CONFIG.tableName,
        Key: { pk: "book#" + id },
        UpdateExpression: "SET #s = :s, doc = :d, finished = :f, #u = :u",
        ExpressionAttributeNames: { "#s": "status", "#u": "usage" },
        ExpressionAttributeValues: {
          ":s": "done", ":d": JSON.stringify(book), ":f": now(), ":u": usage,
        },
      }));
      note("assemble_done", { ...usage, retried });
    } catch (e) {
      const kind = e?.kind || e?.name || "error";
      console.error("assemble_failed", kind, JSON.stringify(safeDetail(e)));
      note("assemble_failed", { kind });
      await ddb.send(new UpdateCommand({
        TableName: CONFIG.tableName,
        Key: { pk: "book#" + id },
        UpdateExpression: "SET #s = :s, reason = :r, finished = :f",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":s": "failed", ":r": kind, ":f": now() },
      }));
      /* Give the daily slot back when the failure was ours. A rail failure
         spent the model twice and is a real cost, so it is not refunded. */
      if (kind !== "rail") {
        try {
          await ddb.send(new UpdateCommand({
            TableName: CONFIG.tableName,
            Key: { pk: "global#" + new Date().toISOString().slice(0, 10) },
            UpdateExpression: "ADD #r :minus",
            ExpressionAttributeNames: { "#r": "reads" },
            ExpressionAttributeValues: { ":minus": -1 },
          }));
          note("slot_refunded", { kind });
        } catch (refundErr) { console.error("refund_failed", refundErr?.name); }
      }
    }
    return { ok: true };
  }

  const J = (st, b, ex = {}) => json(st, b, ex, event);
  const method = event?.requestContext?.http?.method ?? "POST";
  const path = event?.rawPath || event?.requestContext?.http?.path || "";
  const ip = event?.requestContext?.http?.sourceIp || "unknown";

  if (method === "OPTIONS") return J(204, {});

  /* The kill switch. Ahead of everything that can spend money, behind CORS so
     the page can read the message. */
  if (CONFIG.disabled && !path.endsWith("/health")) {
    return J(503, {
      error: "disabled",
      message: "The interview is closed for the moment. Nothing you have typed is lost - it is in this browser. Please come back later.",
    });
  }

  if (path.endsWith("/health")) {
    return J(200, { ok: true, disabled: CONFIG.disabled });
  }

  /* ---- GET /book?id= : polling. No model call, so no daily cap. ---- */
  if (path.endsWith("/book") && method === "GET") {
    try {
      const b = await takeToken(ip, {
        prefix: "poll", perHour: CONFIG.pollPerIpPerHour, burst: CONFIG.pollPerIpBurst,
      });
      if (!b.ok) return J(429, { error: "rate_limited", message: "Slow down a moment." },
        { "retry-after": String(b.retryAfter) });
    } catch (e) {
      console.error("limiter_unavailable", e?.name);
      return J(503, { error: "unavailable", message: "Temporarily unavailable." });
    }
    const id = String(event?.queryStringParameters?.id || "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return J(400, { error: "bad_id", message: "Bad book id." });
    const r = await ddb.send(new GetCommand({ TableName: CONFIG.tableName, Key: { pk: "book#" + id } }));
    if (!r.Item) return J(404, { error: "no_book", message: "That book has expired. Assemble it again - your answers are still in this browser." });
    if (Number(r.Item.expires) && Number(r.Item.expires) < now())
      return J(404, { error: "expired", message: "That book has expired. Assemble it again - your answers are still in this browser." });
    if (r.Item.status === "done")
      return J(200, { status: "done", book: JSON.parse(r.Item.doc) });
    if (r.Item.status === "failed")
      return J(200, { status: "failed", reason: r.Item.reason || "error" });
    return J(200, { status: "running", since: r.Item.created });
  }

  let payload;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : event.body;
    payload = JSON.parse(raw || "{}");
  } catch {
    return J(400, { error: "bad_json", message: "Body must be JSON." });
  }

  /* ---- POST /turn : one question, one answer ---- */
  if (path.endsWith("/turn") && method === "POST") {
    const answer = String(payload?.answer ?? "").trim();
    const chapterId = String(payload?.chapter ?? "");
    const question = String(payload?.question ?? "").slice(0, 2000);
    if (!answer) return J(400, { error: "empty", message: "Write something first." });
    if (answer.length > CONFIG.maxAnswerChars)
      return J(400, { error: "too_long", message: `Keep an answer under ${CONFIG.maxAnswerChars} characters. You can always add more in the next chapter.` });

    /* Rule 6, story before money, enforced here rather than in the prompt. The
       page hides the chapter too, but the page is the client and the client is
       not a guard. */
    if (chapterId === "money") {
      const done = new Set((payload?.soFar || []).filter((s) => s.text?.trim()).map((s) => s.id));
      const have = STORY_CHAPTERS.filter((c) => done.has(c)).length;
      if (have < 3) {
        note("money_gate");
        return J(409, {
          error: "story_first",
          message: "The money chapter does not open yet. Before you ask people for money, you have to have the complete story - go back and fill in the project, the people and the place first.",
        });
      }
    }

    try {
      const b = await takeToken(ip);
      if (!b.ok) {
        note("turn_rate_limited");
        return J(429, {
          error: "rate_limited",
          message: "That is a lot of turns in a short time. Take a breath and try again in a minute - nothing you have written is lost.",
        }, { "retry-after": String(b.retryAfter) });
      }
    } catch (e) {
      console.error("limiter_unavailable", e?.name);
      return J(503, { error: "unavailable", message: "Temporarily unavailable. Try again shortly." });
    }

    try {
      const turn = await runTurn({
        chapterId,
        question,
        answer,
        soFar: Array.isArray(payload?.soFar) ? payload.soFar.slice(-12) : [],
        fork: payload?.fork || null,
        boxes: (Array.isArray(payload?.boxes) ? payload.boxes : []).slice(0, 30)
          .map((b) => ({ label: String(b?.label ?? "").slice(0, 200), value: String(b?.value ?? "").slice(0, 600) })),
      }, note);
      if (turn.error) return J(400, turn);
      note("turn_done", { chapter: chapterId, ...(turn.usage || {}), retried: !!turn.retried });
      const { usage, ...body } = turn;
      return J(200, body);
    } catch (e) {
      const kind = e?.kind || e?.name || "error";
      console.error("turn_failed", kind, JSON.stringify(safeDetail(e)));
      note("turn_failed", { kind, chapter: chapterId });
      return J(503, {
        error: kind,
        message: "That turn did not come back. Your answer is still in the box - try sending it again.",
      });
    }
  }

  /* ---- POST /assemble : the expensive one ---- */
  if (path.endsWith("/assemble") && method === "POST") {
    const passages = Array.isArray(payload?.passages) ? payload.passages : [];
    if (passages.length < 3)
      return J(400, { error: "too_thin", message: "There is not enough of the story yet to make a book." });

    const total = passages.reduce((n, p) => n + (p.text?.length || 0), 0);
    if (total > CONFIG.maxTranscriptChars)
      return J(400, { error: "too_long", message: "That is a longer interview than the tool assembles. Trim a chapter or two." });

    try {
      const b = await takeToken(ip, {
        prefix: "asm", perHour: CONFIG.assemblePerIpPerHour, burst: CONFIG.assemblePerIpBurst,
      });
      if (!b.ok) return J(429, {
        error: "rate_limited",
        message: "That is several books in a short time. Try again shortly.",
      }, { "retry-after": String(b.retryAfter) });

      const budget = await takeDailyBudget();
      if (!budget.ok) {
        note("daily_cap_hit", { used: budget.used, cap: budget.cap });
        return J(503, {
          error: "daily_cap",
          message: "Scarce Swallowtail has bound its last book for today. Come back tomorrow - your answers are safe in this browser, and you can export them to a file in the meantime.",
        });
      }
    } catch (e) {
      console.error("limiter_unavailable", e?.name);
      return J(503, { error: "unavailable", message: "Temporarily unavailable. Try again shortly." });
    }

    const id = randomUUID();
    try {
      await ddb.send(new PutCommand({
        TableName: CONFIG.tableName,
        Item: { pk: "book#" + id, status: "running", created: now(), expires: now() + CONFIG.resultTtlSeconds },
      }));
      await lambda.send(new InvokeCommand({
        FunctionName: CONFIG.selfFunction,
        InvocationType: "Event",
        Payload: Buffer.from(JSON.stringify({ swallowtailJob: { id, payload } })),
      }));
    } catch (e) {
      console.error("enqueue_failed", e?.name);
      return J(503, { error: "unavailable", message: "Could not start the binding. Try again shortly." });
    }
    note("assemble_started", { chapters: passages.length, chars: total });
    return J(202, { status: "running", id });
  }

  return J(404, { error: "not_found" });
}
