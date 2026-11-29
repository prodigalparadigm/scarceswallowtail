# Scarce Swallowtail

An interview that turns a small development team's inkling of a project into a
complete book they can put in front of a donor.

Story first, money second. The tool asks whether the project is a barn-raising
or medieval prince stuff, tells the project through a labelled composite
family, breaks it into fundable pieces, and only then opens the money search.

By Kathleen Bartin, Prodigal Paradigm LLC, built with Claude.

Version one. Nothing is live. Nothing goes to scarceswallowtail.com without
Kathleen's word, and DNS is at Squarespace and is her hand.

## Run it

    python3 -m http.server 8788
    open http://127.0.0.1:8788/

That is the whole thing. With no engine wired up the site runs **offline**:
every question arrives in order, every answer is filed and editable, the
pieces loop works, the book binds and prints. The tool just files your words
exactly as you typed them instead of reflecting them back, and says so on
screen. The scaffold page still appears, because its content is Kathleen's
method rather than anything generated.

Offline mode exists so the whole flow can be walked before a key exists and
without spending a cent. It is also what runs if the engine is ever down,
which beats a dead page.

## What is in here

    index.html          the landing page
    interview.html      the interview, one question at a time
    book.html           the flip book and the scaffold
    spine.js            THE INTERVIEW SPINE - questions, order, her method
    interview.js        the state machine, localStorage, export and import
    book.js             page assembly, the ledger, the marks, the print view
    style.css           the skeleton's design system plus the two new screens
    app.js              the landing page's interactions
    config.js           where the engine lives. A URL, never a key.
    assets/             the seven engraved plates
    examples/           the slot for the example book. Empty on purpose.
    api/lambda/         the engine
    api/infra/          deploy, budget alarm. KATHLEEN RUNS THESE.
    api/qa/harness.mjs  what has to pass before anyone sees it

## The rails

Nine rules in the brief. The ones a machine can check are checked in code as
well as stated in the model's instructions, because a rule that lives only in
a system prompt is a wish.

| # | Rule | Where it is enforced |
|---|------|----------------------|
| 1 | No dossiers | `dossierAsk()` in `spine.js`, on the way **in**, in the engine *and* the page. The decline is a constant, not something the model produces. Version one has no web or search tool at all, so it also cannot fetch. |
| 2 | No invented numbers | `numbersRail()` in `api/lambda/rails.mjs`, on the way **out**. Every run of digits the tool writes must already appear in what the team typed. Spelled-out numbers on the team's side count. |
| 3 | In kind and cash priced the same | One ledger, one column, in `book.js`. |
| 4 | The family is a composite, and labelled | The mark is applied by page kind in `book.js`, not by the model's choice. |
| 5 | Everything imagined is marked | Same. Strike it by removing two entries from `MARKS`. |
| 6 | Story before money | A gate in `api/lambda/index.mjs`, and again in the page. |
| 7 | No fundraising promises | `promiseRail()`, on the way out. |
| 8 | Her words stay hers | The scaffold base in `spine.js` is her method verbatim, not generated. |
| 9 | Hyphens, never em dashes | `hyphens()` over every string the model returns, and a QA check over every shipped file. |

**The ledger is built in code, never by the model.** The model writes the
narrative pages and is told explicitly not to restate amounts. That is rule 2
enforced by architecture rather than by instruction: the one page that is
mostly numbers is one the model never touches.

When a rail catches something, the engine retries once with the finding
quoted. On a second failure a **turn** falls back to the team's own words and
says so on screen, because failing the turn would lose the one thing in this
tool that is actually theirs. An **assembly** fails closed, because a book
with an invented figure in it is worse than no book.

## The models

Confirmed against platform.claude.com on 29 November 2026, not taken from the
brief or from memory:

| | Model | Price per MTok | Why |
|---|---|---|---|
| Interview turns | `claude-haiku-5-5` | $0.10 in / $0.50 out | Short listening turns, at effort `low`. Ten times cheaper than Haiku 4.5. |
| Assembling the book | `claude-sonnet-5-5` | $2 in / $10 out | One pass over the whole transcript. The one genuinely hard call the tool makes. |

Both are a generation newer than the brief's author would have had. Do not
"correct" them back. `api/qa/harness.mjs` fails if either id changes.

About five cents a finished book at list prices. That is arithmetic, not a
measurement; read `usage` out of the logs after the first real day and correct
`globalRunsPerDay` in `api/lambda/config.mjs` rather than trusting it.

## Where their words go

Nothing is stored on a server. The interview lives in the visitor's own
browser in `localStorage`, every read and write wrapped in try/catch, and can
be exported to a file and brought back. Each turn is posted to the engine and
not kept. The engine logs counts, shapes and timings only, never message
bodies. A finished book sits in DynamoDB under a two hour TTL so the page can
fetch it, and deletes itself.

The page says this in two plain sentences before the first question.

## QA

    node api/qa/harness.mjs

Fifty-six checks, all offline, all free. They cover the landing page's
removals, the key's absence from every file, the spine copy not having
drifted, every rail, the money gate, the model ids, the book's marks, and that
no client or private name is anywhere in the tree. The run ends by printing
the checks a human still has to do, because they need a model or a browser.

`api/infra/deploy.sh` greps the built zip for a key after bundling and refuses
to deploy if it finds one. That is the check that actually matters, because a
grep of the repo cannot see what npm dragged in.

## Deploying

    cd api && infra/deploy.sh

Kathleen runs it. It wants a new dedicated Anthropic key, read without echoing
to the terminal or the shell history and put straight into SSM. The value is
never printed, never committed, never in the client bundle.

Then put the endpoint it prints into `window.SWALLOWTAIL_API` in `config.js`,
and set a spending limit on the key in the Anthropic console. The daily cap in
`config.mjs` caps books, not dollars; only the console limit is a real
ceiling.

Kill switch: set `DISABLED=1` on the function. Every model route then answers
503 with a plain sentence and the visitor's answers stay in their browser.

## Branches

Everything is on `v1-build`. `main` holds one empty commit and nothing else,
because a merge to main is a publish and that is Kathleen's call.
