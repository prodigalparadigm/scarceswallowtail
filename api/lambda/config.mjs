/* Everything you are likely to want to change lives here.
 * Pattern lifted from the Kurultai, which lifted it from flyer-to-fork.
 *
 * NOTHING IN THIS FILE IS A SECRET. The key is read from SSM at cold start and
 * never appears here, in the bundle, or in a log.
 */
export const CONFIG = {
  /* --- models ---
     Confirmed against platform.claude.com/docs/en/about-claude/models/overview
     and .../pricing on 29 November 2026. Both ids are a generation newer than
     the brief's author would have had, so do not "correct" them back.

     Interview turns are short - roughly 1-3k input and 150-400 output tokens -
     and want to feel like a person answering, so they go to the small model at
     low effort. Haiku 5.5 is $0.10 in / $0.50 out per MTok for prompts under
     100,000 tokens, which is a tenth of Haiku 4.5. An interview of 20 turns
     costs well under a cent in output.

     Assembling the book is one call that reads the whole transcript and writes
     the narrative pages, so it goes to the mid model. */
  interviewModel: "claude-haiku-5-5",
  assembleModel: "claude-sonnet-5-5",

  /* Interview turns are short by design and the cap enforces it. A reflection
     is one to three sentences and a follow-up is one; 1,200 leaves room for
     adaptive thinking on top of that without leaving room for an essay. */
  interviewMaxTokens: 1200,
  /* The book's narrative pages only - the ledger, the clock and the notes are
     built in code. Streamed, because the SDK refuses a non-streaming request
     that could outrun its timeout. */
  assembleMaxTokens: 8000,

  /* Effort sits inside output_config, not at the top level. "low" on the
     interview buys latency back; the turn is a listening task, not a thinking
     one. Assembly gets the default, which is "high" on Sonnet 5.5, because
     shaping twenty passages into an arc is the one genuinely hard call the
     tool makes. */
  interviewEffort: "low",

  /* --- what one request may contain, checked before a cent is spent --- */
  maxAnswerChars: 6000,      // one answer
  maxTranscriptChars: 90000, // the whole interview, at assembly time

  /* --- per-visitor turn cap ---
     A full interview is about 20 turns including follow-ups and the pieces
     loop. The burst was 12, which is one turn a minute once it is spent, and on
     22 December someone answering every twenty-five seconds hit it halfway
     through one interview. 40 covers a whole interview without a wait. At about
     a twentieth of a cent a turn, 120 an hour is roughly six cents. */
  perIpPerHour: 120,
  perIpBurst: 40,

  /* Assembling is the expensive call, so it gets its own, much tighter bucket
     on top of the turn bucket. */
  assemblePerIpPerHour: 6,
  assemblePerIpBurst: 5,     // a failed binding is tried again by the page, once

  /* Polling costs no model tokens. */
  pollPerIpPerHour: 600,
  pollPerIpBurst: 60,

  /* --- the cap that actually bounds the bill ---
     KATHLEEN'S TO SET. This is a suggested starting number with the
     arithmetic shown, not a recommendation to leave alone.

     One full interview, measured in tokens rather than guessed:
       ~20 turns x (~2,500 in + ~300 out) on Haiku 5.5
         = 50,000 in x $0.10/MTok  = $0.005
         + 6,000 out x $0.50/MTok  = $0.003
       1 assembly on Sonnet 5.5, ~6,000 in + ~3,000 out
         = 6,000 in x $2/MTok      = $0.012
         + 3,000 out x $10/MTok    = $0.030
       about $0.05 a finished book, call it $0.07 with a rail retry.

     At 120 books a day that is under $10. The cap below counts ASSEMBLIES,
     which is the only act that is reliably one-per-book; turns are bounded
     separately by the per-visitor bucket above.

     TWO HONEST CAVEATS, the same two the Kurultai carries.
      1. This caps BOOKS, not dollars. The figures above are list prices
         arithmetic, not a measurement. After the first real day, read `usage`
         out of the logs and correct this number rather than trusting it.
      2. A visitor who interviews and never assembles costs about a third of a
         cent and is not counted here at all. That is deliberate - the turn
         bucket is what bounds them - but it means a bad day of pure traffic
         is cheap rather than free.

     A SPENDING LIMIT ON THE KEY ITSELF, in the Anthropic console, is the only
     thing here that is a real dollar ceiling. This cap cannot be. Set one. */
  globalRunsPerDay: 120,

  /* --- the kill switch ---
     Set DISABLED=1 on the function and every model route answers 503 with a
     plain sentence. Takes effect on the next invocation, not the next deploy. */
  disabled: process.env.DISABLED === "1",

  /* --- how long an assembled book stays fetchable ---
     Long enough to read and print. The book also lands in the visitor's own
     browser, so this expiring costs them nothing. */
  resultTtlSeconds: 2 * 3600,

  /* --- where things live --- */
  ssmKeyParam: process.env.SSM_KEY_PARAM || "/scarceswallowtail/anthropic-api-key",
  tableName: process.env.LIMITS_TABLE || "SwallowtailLimits",
  selfFunction: process.env.SELF_FUNCTION || "swallowtail-engine",

  /* The page is served from GitHub Pages, so the API is cross-origin and needs
     real CORS. A wildcard is sloppy, so the request's Origin is echoed back
     only when it is on this list. localhost is here for the local run and is
     harmless: it cannot be reached from anybody else's browser. */
  allowOrigins: (process.env.ALLOW_ORIGINS ||
    "https://scarceswallowtail.com,https://www.scarceswallowtail.com," +
    "https://prodigalparadigm.github.io,http://localhost:8788,http://127.0.0.1:8788"
  ).split(",").map((s) => s.trim()).filter(Boolean),
};
