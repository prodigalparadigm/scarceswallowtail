#!/usr/bin/env node
/* A fake engine, for testing the page without spending anything.
 *
 *   node api/qa/stub-engine.mjs           # listens on 8789
 *   then put http://127.0.0.1:8789 into window.SWALLOWTAIL_API in config.js
 *
 * It speaks the real wire shape of /turn, /assemble and /book, and it returns
 * canned turns chosen by what you type, so the paths that only exist WITH an
 * engine can be walked:
 *
 *   type anything containing "pattern"  -> a draft composite and "what have I
 *                                          got wrong?"
 *   type anything containing "spill"    -> an also_file into a later chapter
 *   type anything containing "promise"  -> a turn that trips the money rail
 *   type anything containing "invent"   -> a turn that invents a number
 *   type anything containing "embroider"-> a draft composite with two added facts
 *   type anything containing "too fast" -> the rate limit's refusal, a 429
 *   type anything containing "tell me more" -> a turn with a follow-up question
 *   bind a book whose title contains "falls over" -> the first binding fails
 *
 * GET /last answers with the last turn it was sent, so a test can see what the
 * model would have been shown.
 *
 * The rails here are THE REAL ONES, imported from the engine, so a stub turn
 * that breaks a rule is caught by the same code that would catch the model.
 * That is the point: this tests the rails and the page, not the model.
 *
 * It is a test tool. It is never deployed and it never holds a key.
 */

import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { checkTurn, dossierAsk, looksLikeNameList } from "../lambda/rails.mjs";
import { DOSSIER_DECLINE, ROLES_ONLY, LIST_REPLY, byId, CHAPTERS } from "../../spine.js";

const PORT = Number(process.env.PORT || 8789);
const books = new Map();
let last = null, fell = false;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "POST, GET, OPTIONS",
};
const send = (res, code, body) => {
  res.writeHead(code, { "content-type": "application/json", ...CORS });
  res.end(JSON.stringify(body));
};

function stubTurn({ chapter, answer }) {
  const a = String(answer || "");
  const ch = byId(chapter);
  const here = CHAPTERS.findIndex((c) => c.id === chapter);
  const ahead = CHAPTERS.slice(here + 1).filter((c) => c.id !== "piece" && !c.filesInto);

  const base = {
    reflection: `You said: ${a.slice(0, 110)}${a.length > 110 ? "..." : ""}`,
    passage: a.trim(),
    followup: null,
    draft_composite: null,
    also_file: [],
    notice: "none",
  };

  if (/embroider/i.test(a)) {
    return { ...base, notice: "composite_drafted", followup: "What have I got wrong?",
      draft_composite: "She has a ladder she uses once a year. Around the corner he needs a ladder. They have never spoken." };
  }
  if (/tell me more/i.test(a) && !/here is more/i.test(a)) base.followup = "What does the morning look like?";

  if (/pattern/i.test(a)) {
    return {
      ...base,
      reflection: "You have answered with the pattern rather than one person, which is the more useful answer. Here is one person made out of it.",
      draft_composite:
        "She arrives already tired. " +
        "She has been doing this for a while and knows the drive. " +
        "What she needs is somewhere to put her bag down. " +
        "Without it she keeps going until she cannot.",
      followup: "What have I got wrong?",
      notice: "composite_drafted",
    };
  }

  if (/spill/i.test(a) && ahead.length) {
    const target = ahead.find((c) => c.id === "place") || ahead[0];
    return {
      ...base,
      reflection: `You said: ${a.slice(0, 80)}. I have put the part about the room under ${target.bookTitle || target.title} as well.`,
      also_file: [{ chapter: target.id, passage: "There is a room with a window that opens, and the beds are already made up." }],
    };
  }

  if (/promise/i.test(a)) {
    return { ...base, passage: a.trim() + " Donors will give to this, guaranteed." };
  }

  if (/invent/i.test(a)) {
    return { ...base, passage: a.trim() + " It will cost about $4,200,000 to build." };
  }

  if (ch?.composite) base.followup = "Who else is in this story?";
  return base;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }

  if (url.pathname.endsWith("/last")) return send(res, 200, last || {});
  if (url.pathname.endsWith("/book") && req.method === "GET") {
    const b = books.get(url.searchParams.get("id"));
    if (!b) return send(res, 404, { error: "no_book", message: "No such book." });
    return send(res, 200, b);
  }

  let body = "";
  for await (const chunk of req) body += chunk;
  let payload = {};
  try { payload = JSON.parse(body || "{}"); } catch { return send(res, 400, { error: "bad_json" }); }

  if (url.pathname.endsWith("/turn")) {
    last = payload;
    if (/too fast/i.test(payload.answer)) {
      return send(res, 429, { error: "rate_limited",
        message: "That is a lot of turns in a short time. Take a breath and try again in a minute - nothing you have written is lost." });
    }
    /* Addendum 2 item 7, same as the engine: one reply, no model. */
    if ((payload.chapter === "money" || payload.chapter === "asks") &&
        looksLikeNameList(payload.answer)) {
      return send(res, 200, {
        reflection: LIST_REPLY, passage: "", followup: null,
        draft_composite: null, also_file: [], notice: "brought_a_list", declined: true,
      });
    }
    if (dossierAsk(payload.answer)) {
      return send(res, 200, {
        reflection: DOSSIER_DECLINE, passage: "", followup: payload.question,
        draft_composite: null, also_file: [], notice: "asked_for_dossier", declined: true,
      });
    }
    const said = [payload.answer, ...(payload.soFar || []).map((s) => s.text)].join("\n");
    const { clean, findings } = checkTurn(stubTurn(payload), said, payload.chapter);

    /* The money chapter files nothing rather than falling back to their own
       words, which is what carried the name. Same as the engine. */
    if (findings.some((f) => f.rule === "name_in_money")) {
      return send(res, 200, {
        reflection: ROLES_ONLY, passage: "", followup: payload.question,
        draft_composite: null, also_file: [],
        notice: "name_not_kept",
      });
    }

    /* The real fallback, so the page can be shown what a caught rail does. */
    if (findings.length) {
      return send(res, 200, {
        ...clean,
        passage: String(payload.answer).trim(),
        reflection:
          "I have filed your answer exactly as you wrote it. My own draft put " +
          "in something you had not given me, so I have thrown the draft away " +
          "rather than let anything into the book that did not come from you.",
        followup: null, draft_composite: null, also_file: [],
        notice: "number_not_known", railFallback: true,
      });
    }
    return send(res, 200, clean);
  }

  if (url.pathname.endsWith("/assemble")) {
    const id = randomUUID();
    if (/falls over/i.test(payload.title || "") && !fell) {
      fell = true;
      books.set(id, { status: "failed", reason: "bad_shape" });
      return send(res, 202, { status: "running", id });
    }
    const find = (i) => payload.passages?.find((p) => p.id === i)?.text || "";
    const caps = (t) => String(t).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
    const pages = (t, n, title) =>
      caps(t).slice(0, n).map((c, i) => ({ title: i === 0 ? title : "", captions: [c] }));
    books.set(id, {
      status: "done",
      book: {
        title: (find("inkling").split(/[.\n]/)[0] || "The project").slice(0, 70),
        cover_line: "Told end to end, before anybody was asked for money.",
        people_pages: pages(find("people"), 3, "The people"),
        place_pages: pages(find("place"), 3, "A day there"),
        ending_pages: pages(find("ending"), 2, "The better ending"),
        scaffold_items: ["Walk the site with the parish council.", "Ask the Hexham group what they would do differently."],
      },
    });
    return send(res, 202, { status: "running", id });
  }

  return send(res, 404, { error: "not_found" });
});

server.listen(PORT, "127.0.0.1", () =>
  console.log(`stub engine on http://127.0.0.1:${PORT} - put that in config.js, and do not commit it`));
