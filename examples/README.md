# The example book

Section 9 of the brief: the example piece is Kathleen's own, and it has not
been written. It needs her interview, which the chat desk runs with her.

The slot is built and wired. Drop a file here named `the-example.json` and the
"Read an example" button on the front page starts working; until then the page
says plainly that the example has not been written yet rather than showing
something invented.

The shape is:

    {
      "payload": {
        "fork": "barnraising" | "patronage" | "unsure",
        "clock": "...",
        "pieces": [
          { "name": "...", "mode": "...", "amount": "...", "where": "...", "size": "..." }
        ]
      },
      "book": {
        "title": "...",
        "cover_line": "...",
        "family_pages":  [ { "title": "...", "captions": ["...", "..."] } ],
        "place_pages":   [ { "title": "...", "captions": ["..."] } ],
        "ending_pages":  [ { "title": "...", "captions": ["..."] } ],
        "how_to_help":   { "title": "...", "captions": ["..."] },
        "scaffold_items": ["...", "..."]
      }
    }

`payload.pieces[].amount` is printed verbatim when it contains a digit, and
replaced with "to be priced from local market figures" when it does not. That
is the same rule the live tool follows, so the example cannot quietly show a
number the interview would have refused.

The file name is deliberately neutral. Kathleen has not said the example may be
named on the public page; if she does, rename the file and the link in
index.html together.
