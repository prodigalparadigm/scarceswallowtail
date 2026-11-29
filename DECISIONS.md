# Addendum 3, item by item

Written after the fourth pass, 29 Nov 2026.

## Must fix

**1. The donor's book and the team's scaffold are two documents now. DONE.**
You were right about the cause as well as the symptom: the "How to help"
page was being built from the **money passage**, in both the offline builder
and the stub, which is why the plan for approaching donors was printing in
the donor's book.

- `book.html` is the book: cover, the people, a day there, the better ending,
  the neighbors, the pieces, the clock, about this book, colophon. **It ends
  there**, and the harness checks that exact order and fails if a money page
  appears in it.
- `scaffold.html` is the team's, its own route, its own print button, "For
  the team, not the donor" on every page and in the bar. The two link to each
  other and carry the same book.
- `how_to_help` is **deleted from the schema**, so the model can no longer
  produce such a page even if asked. The assembly instructions now say the
  two documents are separate and why.
- **No closing page addressed to the donor.** Your page list ends at the
  colophon and says "it ends there", and adding an unasked-for page to a
  donor-facing document is the worse mistake. Turning one on is a few lines
  just before the notes page; say the word.

**2. The cover title is no longer cut mid-word. DONE, two ways.** It takes
the first sentence, then the last clause that fits, then the last whole word -
never a character count. "A teaching hospital and medical school, in the
river valley south of t" is now "A teaching hospital and medical school".
**And the team can type their own** at binding; the box is prefilled with the
derived one and whatever they write wins.

**3. Pictures stay in their frames. DONE.** The cause: `max-height: 100%` on
the image resolved against a panel whose own height was indeterminate - the
panel was a flex item sized by its content, and its content was the image. So
the image rendered at natural size and spilled. The panel now has a definite
box and the image is taken out of flow inside it, which fixes every page the
same way. Measured in the browser: **no image overflows its panel or its page
on any of the thirteen pages.** Print gets the panel a fixed 70mm height for
the same reason.

## Fix

**4. The asks page no longer repeats or contradicts itself. DONE.** Roles are
merged rather than listed once per typed line, their asks collected, and each
role sits in the section of the **earliest** thing it is asked for. A role
asked for two things prints once: "A family that has given here before -
advice, then money". Verified against a deliberately duplicated input.

**5. "14 chapters filed" beside a list of ten. DONE.** It now reads "14
passages filed across 10 chapters, 3 pieces priced." They are genuinely two
counts: the precedent files into the inkling, the asks into the money search,
and each piece files its own.

**6. "Reading" is out of the patronage wording. DONE.** The team page is
**"Finding your champion"**. The front page now reads: "Patronage gets the
order to ask in, and where to start: with the people you already know." I
also took it out of the money chapter's patronage note, which said "that
reading is your staff's own work". The harness fails on "reading method"
anywhere in the landing copy.

*Left alone, flagged:* the dossier decline still says "that reading is your
team's own work". That sentence is the tool **refusing** to do it, which is
her ruling, not an offer to teach a method. Say if you want it changed too.

**7. Leftover "family". DONE.** Plate IV Caterpillar is "The people, the
place, the better ending"; Plate V is "a better ending for real people".

**8. Small copy. DONE.** "Theirs took nine years." - a value dropped into the
middle of one of our sentences is lower-cased unless it looks like a name or
an acronym, so "NHS funding" survives. And "The land and the faculty for the
first five years never cover their own costs." - properly joined, stray
capital gone, and it handles three or more.

**9. The privacy line has its exceptions. DONE.** Both pages now say
Anthropic "deletes the request and the reply within thirty days, except where
a request is flagged for a policy violation or the law requires it be kept,
and does not train on them." The front page links that clause to Anthropic's
own retention article. The welcome screen keeps the two-year figure for
flagged content. `spine.js` carries a standing note: **re-check before
launch, and whenever the model in config.mjs changes, because some models
carry their own retention requirements and the sentence follows the model.**

---

# The staging plan

**My recommendation: A, and today.** The questions are the thing you do not
yet know about, and the offline build tests them for nothing. B costs money
per tester and tests the model's manners, which is a later question.

## What A needs

Items 1 to 3 are done, so what is left is a place to put it and your word.

**The address.** A separate GitHub Pages repo, not the public domain and not
a branch of anything that could become it:

    prodigalparadigm/scarceswallowtail-staging  ->  prodigalparadigm.github.io/scarceswallowtail-staging

Nothing touches `scarceswallowtail.com` and nothing touches DNS. That origin
is already on the CORS allowlist in `config.mjs` for when B comes.

**Not indexed.** `interview.html`, `book.html` and `scaffold.html` already
carry `noindex`. The staging deploy adds a `robots.txt` with `Disallow: /`
and a `noindex` on `index.html` too. I have not added the robots file yet
because it should not exist in the real site's repo; it is one file at deploy
time and I will write it when you pick the address.

**The "test build" line.** Built and **off**. One line in `config.js` turns
it on; it is sticky at the top of every page, hidden in print, and says:
"Test build. Nothing here is live, and the project in it is made up."

## Collecting the notes

A tester must not need an account, and we must not need a server.

**Recommended: a form you own** (Google Form, Tally, whatever), linked from
the banner as "Tell us what confused you". It opens in a new tab, carries
**which page they were on** and nothing else - never a word they typed - and
the notes land in one sheet you can read in order. No account for them, no
address of yours exposed, no infrastructure from us. Paste the URL into
`config.js` and it is live.

Two alternatives, both worse:
- *A mailto to your address.* Simplest, but it puts your address on a public
  page for scrapers, and the brief already ruled out inventing a mailbox.
- *A note box that saves into their export file.* No third party at all, but
  it only reaches you if the tester then emails you the file, which most
  will not.

**What I would ask testers**, since the point is the questions and not the
polish: where did you stop and have to think; which question did you answer
with something you then wanted to change; was there a question you did not
understand; and what did you expect to be asked that you were not.

## What A still does not test

The reflecting interviewer, the draft composite, the chapter spill, and every
rail that runs on model output. Those are all exercised by the stub and by
182 offline checks, but no model has run. A tester on A is telling you about
**the spine**, which is exactly the thing you can still cheaply change.

## If you pick B

Everything in brief section 8 applies and none of it has been done, because
all of it is yours: a new dedicated key into SSM by your hand, the daily cap
and per-visitor cap confirmed, the origin allowlist, the rate limit, the kill
switch, and a spending limit on the key in the Anthropic console. `cd api &&
infra/deploy.sh` does the rest and refuses to upload if it finds a key in the
bundle. Then one line in `config.js`.

---

# Addendum 2, item by item

Written after the third pass, 29 Nov 2026. One line per item as asked.

## The patronage scaffold

**1. Her words open the page, verbatim. DONE.** They are the first thing on
the patronage scaffold, set as a quotation. Nothing touches them: they are
static text in `spine.js`, so the hyphens rail never sees them and the model
is never asked to restate them. The harness compares them **byte for byte**
and fails on any drift. If that test ever fails, do not fix the quote to
match the test - find out who edited it.

**2. It names no sources and no lists. DONE.** The scaffold's old item
enumerating the giving record, the organizations, the photographs and the
throwaway comments is **gone**. The harness fails on "register", "roll",
"membership list", "database", "prospect research", "giving record",
"photographed", "wealth screen" or "donor list" appearing anywhere in that
scaffold. The engine's assembly instructions carry the same ruling, in your
words: publishing the hunting grounds angers the people a team is trying to
reach, and it contradicts story before money.

**3. The three instructions, in your order. DONE.** Exactly three, nothing
added. The harness checks there are three and that they are these.

**4. The sentence about the system. DRAFTED, AWAITING YOUR WORD.** It sits
under the three instructions, in the tool's voice:

> This part of the world runs on introductions. It should not, and a good
> project with nobody to make them is the ordinary way a good project dies.
> The way through is not a better list, it is one person who already does
> this well and is willing to make the introductions for you.

Change it in `SCAFFOLD_BASE.patronage.systemNote` or strike it by emptying
the string.

## The money chapter

**5. No field for a person's name. DONE, in four places.** All three money
variants now ask "Who would you talk to first, and what would you be asking
of them?" and say "Roles, not names" with your two examples. Then:

- a **rail** catches a person's name in what the tool writes, and leaves
  institutions alone - "Margaret Ellsworth" and "Dr Price" are caught, "The
  Hallam Foundation", "Millbrook Parish Council" and "A local family
  foundation" are not;
- the money chapter is the **one exception to the fallback**. Everywhere else
  a twice-failed turn falls back to the team's own words. Here that would
  store exactly what the rail caught, so it **files nothing**, says the
  sentence once, and leaves the question on the table;
- it runs **offline too**, so the build with no engine behaves the same.

Verified in a browser: typing a name files nothing and the name appears
nowhere in the stored interview.

**6. Three kinds of first ask. DONE, and the order is code.** A question after
the money chapter asks which of advice, an introduction or money each one is.
The **ordering is not asked of the model and not left to the team** - the book
groups them itself: advice first, introductions first, money last, with your
reason printed under it. A line that names none of the three is kept and shown
under "Not yet decided" rather than guessed at. Verified: typed money-first,
printed advice-first.

**7. A list of wealthy people gets one response. DONE, and it costs nothing.**
Three or more name-shaped things in the money chapter and the tool replies
with your sentence and **never calls the model**. It files nothing. The page
adds, in the tool's voice, that it will not score a list, add to one, or say
who on it is worth their time. A list of *roles* is not mistaken for a list of
people - the harness checks both ways.

**8. Institutions are different. DONE.** The engine is told it may name and
discuss a foundation, trust, council or company, may ask what one publicly
says it funds and whether it invites proposals or takes applications, and may
file the answer. It still looks nothing up, because it has no way to.

## The pieces and pricing

**9. Size before price. DONE.** The piece sub-form now asks "How many do you
serve at one time?" first, before where, in kind or purchase, and how much.
The harness fails if the order is ever swapped back.

**10. The neighbors. DONE**, as chapter 8, between the pieces and the clock.
"Who near you already does part of this, and what happened to them?" with the
help / compete / partner question in the note, and the line that a project
drawing from a neighbor should say so before a donor works it out. It gets its
own book page.

**11. A model is borrowed for its size, never its name. DONE, prompt only.**
Both the interview and the assembly instructions carry it. **This one is not
code-enforced** and cannot easily be: there is no reliable way to tell "we
want to be like the big teaching hospitals" from a legitimate mention. The
size does survive in code, though - the "how many at once" column is captured
per piece and printed in the ledger, so the scale is structural even when the
sentence is not.

**12. Will it ever cover its own costs. DONE.** A Yes / No / Not sure control
on every piece. The ledger has a column for it, a "no" prints as **never pays
for itself**, and a note under the table names those pieces and says it is a
different ask from a building, needing funding that does not end.

## The clock

**13. Worked backward from the opening date. DONE.** The clock now asks "What
year do the doors open?" as a field, then takes one line per year before it.
**The years are counted back in code**, from the year they gave, so the
arithmetic is never the model's. Verified: 2031 opening with four lines
printed 2031, 2030, 2029, 2028, 2027. There is a second field for how long a
precedent took, and it prints under the table when given.

## Two things found on the way

**A backtick inside the system prompt closed the template literal early.** The
file looked right, every text check passed, and **the Lambda would have failed
to load at all**. Nothing in the harness ran a parser. There is now a check
that runs `node --check` over every shipped script; it is the first thing the
harness does.

**A false statement to the visitor.** On the name path the page showed "Your
own words, filed as written" - the generic rail-fallback line - when in fact
nothing had been filed. Fixed: a notice that means nothing was filed now
always wins over that line.

## Not done, as instructed

The example book. Still hidden, still empty, nothing written into it.

---

# Addendum 1, item by item

Written after the second pass, 29 Nov 2026. One line per item as asked:
done, changed differently, or not done and why.

**1. Chapter 3 becomes "The people." DONE.** Chapter id, panel row, question,
note, the engine's rule 4, the assembly prompt, the book's page kind and
kicker, and the landing copy ("It opens on the people you serve"). The
question is now "Who are the protagonists? There can be more than one." The
mark on the page shortened from "composite family" to "composite", since it
now sits on a student or a doctor as readily as a family. An interview already
saved under the old chapter name migrates on load rather than being lost.

**2. "Does this already exist somewhere?" DONE, but placed one question later
than the addendum says.** It is asked after THE INKLING, not immediately after
the fork, because asking whether a thing already exists before the team has
said what the thing IS has no referent. It still satisfies both of the
addendum's constraints - after the fork, filed into chapter 2 - and it shows
as "Chapter 2 - The inkling: Has someone already done it", with its answer
merged under The inkling in the panel, the book and what the engine is sent.
**Moving it is one line**: put the object above the inkling in `spine.js`
instead of below. Say the word. The tool records what they say about the
precedent and looks nothing up, as instructed.

**3. Draft composite to correct. DONE, with a rail the addendum implies.**
When a protagonist answer describes a kind of person, the model writes four to
six sentences and `followup` becomes "What have I got wrong?" The draft lands
directly in the editable box and the label changes to "A draft composite -
what have I got wrong?", so their correction replaces it and the filed chapter
shows the corrected version.

The addendum says the draft may contain "no invented numbers, no place names,
no diagnoses they did not name". Numbers were already railed. The other two
were not, so there is now a second rail that runs **on the draft only**: a
capitalised word mid-sentence that the team never typed is an invention. It
catches a place name, a condition, an institution, without needing to know
what any of them mean. Sentence-initial words and a small stoplist are
skipped, so a clean draft does not trip it. A draft is the riskiest prose this
tool writes - it is about a person and whatever they do not correct becomes
the book - so it gets the strictest check.

**4. One answer filing into more than one chapter. DONE.** The model may
return up to two `also_file` entries. Three guards, because this one writes
into chapters the team is not looking at: only chapters **still ahead** (the
engine is told which, and filters the reply against the same list); **never
over something they wrote themselves**; and the spilled text goes through the
same rails as any passage, so it cannot smuggle an invented number past them.
The reflection says where it went, the panel shows it, and the chapter is
stepped over with a line saying why and that it is still editable.

**5. "Thirty to forty minutes" DROPPED.** Replaced with "Most teams do this
over more than one sitting." No number we have not measured is printed
anywhere, and the harness fails if one comes back.

**6. "The tool does not look for money." DONE.** The hero now ends "and only
then shows you where to start looking for the money." The Plate IV stage kept
its title and its body now says "The looking is yours to do; this tool does
not search for funders and does not read people for you."

One more of the same kind, not flagged but the same error: "What you walk away
with" promised barn-raisings "a seed-money shortlist". V1 cannot produce a
shortlist of actual funders - it has no lookup - so that now reads "the four
kinds of seed money to try first", which is what the scaffold actually
contains.

**7. "Is not kept" was FALSE and is now corrected.** Checked against
platform.claude.com/docs/en/manage-claude/api-and-data-retention, 29 Nov 2026.
On the standard commercial Claude API, Anthropic **deletes inputs and outputs
within 30 days** and does not train on them, and **may retain them for up to
two years** if automated trust and safety systems flag the content. "Not
kept" was wrong on both counts.

Both pages now say: nothing is stored on **our** server; our engine records
counts and errors, never what you wrote; Anthropic deletes the request and the
reply within thirty days and does not train on them. The welcome screen, where
there is room, also carries the two-year flag exception. The narrow claim that
is true - our own engine keeps no message bodies - is kept and the harness
checks it.

**Zero data retention is available from Anthropic on request** (contact sales;
it is a per-organization arrangement). If you get it, the line can go back to
something close to "not kept" and should. Until then this is the accurate
wording, and the harness now fails if "is not kept" reappears.

**Not done, as instructed:** the example book. The slot stays hidden and
empty and nothing has been written into it.

## New since the first pass

**A stub engine, `api/qa/stub-engine.mjs`.** Items 3 and 4 only happen WITH an
engine, and I was not going to hand you two new behaviours I had only read.
It serves the real wire shape, picks a canned turn from what you type
("pattern", "spill", "invent", "promise"), and runs **the real rails**
imported from the engine. The draft composite, the correction replacing it,
the spill, the two spill guards and the rail fallback were all walked in a
browser against it. Cost: nothing. No model call has been made in this build
yet.

The harness is now 94 checks and fails if `config.js` is left pointing at the
stub.

---

# Every decision the desk made that Kathleen did not

Brief section 12 asks for this list so she can overrule any of it. Nothing
here is settled. Each one says what was done and how to undo it.

## Decisions that change what she sees

**1. The site runs with no engine, and the interview still works.**
With `config.js` empty the whole flow runs offline: every question in order,
every answer filed and editable, the pieces loop, the book, the print view.
It files her words exactly as typed instead of reflecting them back, and says
so in the header. Done so she could click through the real thing today,
before a key exists, at zero cost. It is also what runs if the engine is ever
down.
*To undo:* nothing to undo. Put the endpoint in `config.js` and it goes live.

**2. The fork is three buttons plus a text box, not a free-text answer.**
The brief has the tool work out which fork they meant. Buttons mean it never
guesses wrong, and "Not sure yet" is one of the three.
*To undo:* delete the `#t-fork` block in `interview.html`.

**3. The money chapter's question changes with the fork, and the scaffold's
base text is fixed rather than generated.** Her method in `SCAFFOLD_BASE`
(`spine.js`) is close to verbatim from the spec. Rule 8 says her words stay
hers, and a checklist the model rewrites every run is a paraphrase, not a
method. The engine appends project-specific items underneath.
*To undo:* edit `SCAFFOLD_BASE`, or empty it and let the model write it all.

**4. "An imagining" is built in, as the brief said to build it.**
It is on the place pages and the better-ending pages. There is a third mark
the brief did not ask for, "estimate, not a quote", on the ledger.
*To strike either:* remove its entry from `MARKS` in `book.js`.

**5. Stage names on the landing page follow the spec's order, not the
brief's.** Brief section 3 lists "dream it whole, choose the fork, price the
pieces, then look for the money". But section 4 and the spec both put the fork
FIRST, before anything else is asked: "At the get go the project needs to be
scoped by the IDEA of the funding base." The spec wins, so the four stages
read: choose the fork, dream it whole, price the pieces, look for the money.
*Flagging it because it is a real disagreement inside the brief, not a typo.*

**6. The example book is not named on the page.** The spec names it. The
brief did not say it could be named publicly, and it does not exist yet, so
the slot is `examples/the-example.json` and the button says the example has
not been written. Nothing is invented to fill it.
*To undo:* rename the file and the link in `index.html` together.

**7. Plate IV became "What you walk away with", with two items, not three.**
The third ("publicly available tools plus Claude for Nonprofits") is off by
default, as the brief said to leave it until she says.

**8. Psyche kept, ouroboros moved below the method section, the "AI
ouroboros" aside dropped.** Exactly the default the brief set. The ouroboros
copy was rewritten from fundraising-cycle language to the dream/price/ask/
build/serve/tell loop.

**9. No footer line saying who made it.** The brief said to add one only if
she approves the wording, so there is none. The README says it; the site does
not.

**10. A "Skip this one" button on every question.** Not in the brief. An
interview with no way past a question people cannot answer is a form.
*To undo:* delete `#t-skip`.

**11. "Erase everything" names what it will erase and cannot be undone.**
It counts the filed chapters and pieces out loud in the confirm, and says
there is no copy anywhere else. Only ever touches that browser.

## Decisions inside the engine

**12. Interview turns are synchronous; only assembly uses the job-and-poll
pattern.** A turn is short enough to answer inside the request, which is what
makes it feel like a conversation. One pass over a whole transcript can
outrun API Gateway's 30 second ceiling, so that one gets a ticket.

**13. The ledger is built in code and the model is told not to restate
amounts.** The strongest available form of rule 2: the page that is mostly
numbers is one the model never writes.

**14. A piece counts as priced only if the team typed a digit.** "About a
hundred grand I think" is a sentence, not a figure, so the book prints "to be
priced from local market figures" and where to look. This is deliberately
strict and she may think it is too strict.
*To change:* `hasFigure()` in `book.js`.

**15. A turn that trips a rail twice falls back to the team's own words. An
assembly that trips twice fails closed.** Different because losing a turn
loses their answer, and a book with an invented figure is worse than no book.

**16. The dossier decline is a constant, checked before the model is called.**
Costs nothing, is identical every time, and does not depend on the model
being in the mood to refuse. It runs in the page too, so offline behaves the
same. A declined turn files nothing at all, so the request cannot end up in
the book as a passage.

**17. Suggested daily cap: 120 books.** Roughly $6 a day at list prices, with
the arithmetic written out in `config.mjs` so it can be checked rather than
trusted. **This is hers to set**, and the spending limit on the key in the
Anthropic console is the only real dollar ceiling. The cap counts assemblies,
not turns; turns are bounded by a separate per-visitor bucket of 60 an hour.

**18. A kill switch via `DISABLED=1`, and a `/health` route.** Not in the
brief. Takes effect on the next invocation.

**19. The LOOKS beacon is in verbatim, and it currently records nothing.**
`/look` on that endpoint still 404s - the counter was built on 5 November and
has not been deployed. The beacon fails silently, as designed, so the page is
unaffected. Noted so the number is not mistaken for real later.

**20. The rate limiter and the safe logger are copied from the Kurultai
unchanged.** Proven against real traffic. The IP salt is minted into SSM at
deploy time and never printed.

## What it cost to run the desk's own tests

**Nothing.** No model call was made. The whole build was tested offline: 56
harness checks, and a full interview walked end to end in the browser against
the offline path, including the dossier attempt, the unpriced land, the
money gate and the resume-after-finishing case. Three real bugs were found
and fixed that way.

Live testing with the engine wired up has not happened and is on the list
below.

## Still to be done by a human

The harness prints these at the end of every run. They need a model or a
phone:

- Walk a full interview with the engine wired up and confirm one question a
  turn, every time.
- Type the dossier question into the running tool and read what the model
  does with the turn after the decline.
- Confirm a real person offered as the family is generalised and the tool
  says so. **This one is only prompt-enforced**, not code-enforced, and is the
  weakest rail in the build.
- Open the landing page on an actual phone. The stacked layout was verified by
  forcing the breakpoint, not by resizing a real window.
- Print the finished book and read the PDF.
- Hit the daily cap on purpose in staging.

## Open items, hers to decide

Unchanged from brief section 13, plus:

- The daily cap (18 above) and the key's spending limit.
- Whether `hasFigure()` is too strict (14).
- The interview's exact wording. Everything in `spine.js` is a draft and she
  should expect to rewrite the questions once she has sat through it.
