/* Where the engine lives.
 *
 * EMPTY on purpose. With no endpoint the interview runs OFFLINE: every
 * question still arrives in order, every answer is still filed and still
 * editable, and the book still binds - the tool just files your words exactly
 * as you typed them instead of reflecting them back, and says so on screen.
 *
 * That mode exists so the whole flow can be walked end to end, on a laptop,
 * before a key exists and without spending a cent. It is also what runs if the
 * engine is ever down, which is better than a dead page.
 *
 * To wire the engine up, put the API Gateway base URL here - no trailing
 * slash, e.g. "https://xxxxxxxx.execute-api.us-east-1.amazonaws.com".
 * This file holds a URL and NEVER a key. The key lives in SSM and is read by
 * the Lambda at cold start; it is not in this bundle and must never be.
 */
window.SWALLOWTAIL_API = "https://0j3kf4xcp4.execute-api.us-east-1.amazonaws.com";

/* The staging banner and the tester's note link. OFF for anything public.
 * For a staging deploy, uncomment and put the URL of whatever collects notes
 * (a form, not an inbox - see the staging plan in DECISIONS.md):
 *
 *   window.SWALLOWTAIL_TESTBUILD = { notes: "https://..." };
 */
window.SWALLOWTAIL_TESTBUILD = {
  /* Paste the URL of whatever collects tester notes - a form, not an inbox.
     Until then the banner still says this is a test build; it just has no
     link on it. */
  notes: "",
};
