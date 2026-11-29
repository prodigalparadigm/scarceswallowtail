# Deploying Scarce Swallowtail

State as of 29 November 2026, late afternoon.

## What is already done

- Repo: **github.com/prodigalparadigm/scarceswallowtail**, public, house pattern.
- `main` holds the build. GitHub Pages is on, building from `main` at `/`.
- Test build: `robots.txt` disallows everything, `index.html` carries
  `noindex`, and the banner is on. **All three come off together at real
  launch** and the QA harness fails if they disagree.
- The engine bundle is built and checked: schemas compile, no key in the zip.
- `config.js` has **no endpoint**, so the site runs in offline mode. The whole
  interview works; it files your words as written instead of reflecting them.

## What only Kathleen can do

### 1. The DNS, at Squarespace

The domain currently serves a Squarespace "Coming Soon" page. To point it at
the site:

| Type  | Host | Value                        |
|-------|------|------------------------------|
| CNAME | www  | `prodigalparadigm.github.io` |
| A     | @    | `185.199.108.153`            |
| A     | @    | `185.199.109.153`            |
| A     | @    | `185.199.110.153`            |
| A     | @    | `185.199.111.153`            |

Those are the same four addresses thekurultai.com already uses, read off the
live record rather than copied from documentation.

The `CNAME` file is parked as `CNAME.when-dns-moves`, because with it in
place GitHub redirects the github.io address to the custom domain and there
is nowhere to look at the site at all. **Say when the DNS is pointed and
renaming that file back is the whole of the switch.** Then turn on "Enforce
HTTPS" in the repo's Pages settings once GitHub has issued the certificate,
which takes a few minutes after DNS resolves.

### 2. The key, if you want the engine on

A **new, dedicated** Anthropic key for this site. Not the Kurultai's.

    cd ~/claude_system/scarceswallowtail/api
    infra/deploy.sh

It asks for the key without echoing it to the terminal or the shell history,
puts it straight into SSM encrypted, and refuses to upload if it finds
anything key-shaped in the bundle. Everything else - the table, the role, the
function, the routes, the limits - it does itself.

It prints an endpoint at the end. Put that into `window.SWALLOWTAIL_API` in
`config.js`, commit, push. That is the only line that turns the engine on.

**Then set a spending limit on the key in the Anthropic console.** The daily
cap in `api/lambda/config.mjs` caps books, not dollars; the console limit is
the only real ceiling. Suggested cap is 120 books a day, roughly six dollars,
with the arithmetic written out in that file so it can be checked rather than
trusted.

### 3. Where tester notes go

Make a form you own - Google Form, Tally, anything - and paste its URL into
`SWALLOWTAIL_TESTBUILD.notes` in `config.js`. The banner then carries "Tell
us what confused you". It opens in a new tab, passes **which page they were
on and nothing else**, and never a word they typed. No account for them, no
address of yours on a public page, no server from us.

## The order I would do it in

1. Look at the site on the github.io address. It works now.
2. Put the notes form in. One line.
3. Send it to testers. They are telling you about **the questions**, which is
   the thing still cheap to change.
4. Key and engine when you want the reflecting interviewer. It costs money
   per tester and tests the model's manners, which is a later question.
5. DNS whenever you want the real address on it.

## At real launch, all together

- delete `robots.txt`
- remove the `noindex` line from `index.html`
- remove the `SWALLOWTAIL_TESTBUILD` block from `config.js`
- rename `CNAME.when-dns-moves` back to `CNAME`

The harness has a check that fails if the first three disagree with each
other, so they cannot be half-done.
