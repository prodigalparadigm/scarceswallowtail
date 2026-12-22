/* Getting hold of a bound book.
 *
 * ONE loader, shared by the book, the scaffold and the film, because all
 * three are views of the same thing and a second copy of this would drift.
 * It answers {book, payload} or throws something with a readable message.
 *
 * Four ways a book arrives, in the order they are tried:
 *   ?example=<name>   a saved interview in examples/, bound here
 *   no engine         bound here from the answers in this browser
 *   ?id=<uuid>        the engine assembled it; poll until it is done
 *   nothing           there is no book, and the caller says so
 */

import { payloadFrom } from "./spine.js";

export const API = (window.SWALLOWTAIL_API || "").replace(/\/+$/, "");

/* The last book bound in this browser, so closing the tab does not lose it
   and getting it back does not cost another assembly. Their browser only. */
export const BOUND_KEY = "swallowtail.book.bound.v1";

function keep(entry) {
  try { localStorage.setItem(BOUND_KEY, JSON.stringify(entry)); } catch {}
}
function kept() {
  try { return JSON.parse(localStorage.getItem(BOUND_KEY) || "null"); } catch { return null; }
}

export class NoBook extends Error {
  constructor(title, note) { super(title); this.title = title; this.note = note; }
}

export async function loadBook(params, { offlineBook }) {
  let payload = {};
  try { payload = JSON.parse(sessionStorage.getItem("swallowtail.book.payload") || "{}"); } catch {}

  /* The worked example. It is a saved interview, not a pre-built book: it
     goes through payloadFrom() and offlineBook(), the identical path a
     visitor's own answers take. If it had its own path it would stop being
     evidence of what the tool makes. */
  if (params.get("example")) {
    const name = String(params.get("example")).replace(/[^a-z0-9-]/gi, "");
    let saved;
    try {
      const r = await fetch(`examples/${name}.json`);
      if (!r.ok) throw new Error("404");
      saved = await r.json();
      if (!saved || !saved.answers) throw new Error("empty");
    } catch {
      throw new NoBook("The example has not been written yet.",
        "The example book has to be made the same way every other book here is made - by someone sitting the interview. Until that has happened there is nothing to show, and nothing has been invented to fill the gap.");
    }
    const p = payloadFrom(saved);
    if (!p.passages.length) {
      throw new NoBook("The example has not been written yet.",
        "There is nothing filed in it to bind.");
    }
    /* An example may carry its own plates. Nothing else does. */
    if (saved.film) p.film = saved.film;
    /* Or a film of its own, on a page of its own. */
    if (saved.film_page) p.filmPage = saved.film_page;
    return { book: offlineBook(p), payload: p };
  }

  /* An engine book already fetched once is read back from the browser, which
     also outlasts the engine's two hour copy. */
  const id = params.get("id");
  const saved = kept();
  if (id && saved?.id === id && saved.book) return { book: saved.book, payload: saved.payload };
  if (!payload.passages?.length && params.get("offline") && saved?.offline) payload = saved.payload;

  if (!payload.passages?.length) {
    throw new NoBook("There is no book here yet.",
      "Sit the interview first - this page is bound from the answers in your browser.");
  }

  if (params.get("offline") || !API) {
    keep({ offline: true, payload });
    return { book: offlineBook(payload), payload };
  }

  if (!id) throw new NoBook("No book id.", "Go back to the interview and bind it again.");

  /* The page says a minute; the deadline here is three, after which it stops
     rather than spinning forever. */
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    let j;
    try {
      const r = await fetch(`${API}/book?id=${encodeURIComponent(id)}`);
      j = await r.json();
    } catch {
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    if (j.status === "done") {
      keep({ id, book: j.book, payload });
      return { book: j.book, payload };
    }
    if (j.status === "failed" || j.error) {
      throw new NoBook("The binding did not finish.",
        j.message || "Your answers are still in the browser. Go back and try binding it again.");
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  throw new NoBook("That is taking longer than it should.",
    "Your answers are safe in this browser. Go back to the interview and bind it again.");
}
