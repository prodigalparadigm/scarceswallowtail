/* The test-build banner and the way a tester sends a note.
 *
 * OFF BY DEFAULT. Set window.SWALLOWTAIL_TESTBUILD in config.js to turn it
 * on for a staging deploy, and leave it off for anything public. It is one
 * flag in one file so there is no way to ship staging furniture by accident.
 *
 *   window.SWALLOWTAIL_TESTBUILD = { notes: "<a URL that collects notes>" };
 *
 * The notes link opens in a new tab and asks nothing of the tester: no
 * account, no sign-in, nothing stored by us. It carries which page they were
 * on as a query parameter so a note that says "this bit confused me" can be
 * placed. It never carries anything they typed.
 */
(function () {
  var cfg = window.SWALLOWTAIL_TESTBUILD;
  if (!cfg) return;

  var bar = document.createElement("div");
  bar.className = "testbuild";
  bar.setAttribute("role", "note");

  /* The example is the one project on this site that is NOT made up, so the
     banner must not say it is. Checked off the query, which is what puts the
     example on the page in the first place. */
  var isExample = /[?&]example=/.test(location.search) || /mon-frere/.test(location.pathname);

  var said = document.createElement("span");
  said.textContent = isExample
    ? "Test build. This example is a real project in draft."
    : "Test build. Nothing here is live, and the project in it is made up.";
  bar.appendChild(said);

  if (cfg.notes) {
    var a = document.createElement("a");
    /* Which screen, never what they wrote. */
    var where = location.pathname.split("/").pop() || "index.html";
    a.href = cfg.notes + (cfg.notes.indexOf("?") < 0 ? "?" : "&") +
             "page=" + encodeURIComponent(where);
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Tell us what confused you";
    bar.appendChild(a);
  }

  document.body.insertBefore(bar, document.body.firstChild);
  document.documentElement.classList.add("has-testbuild");
})();
