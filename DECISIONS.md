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
