/* The Mon Frere film's player. Needs beats.js, plates/fx.js and wind.js first.
   The pictures come from engine/: see engine/plates.py. */
const ART = "examples/mon-frere-film/";

/* ---------------------------------------------------------- one frame */
const curl = (s) => s.replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/'/g, "\u2019");
/* Where the camera looks, as a transform. The art is laid out OVER times larger
   than it is shown, so moving in never enlarges a line past what was drawn.
   The look is held inside the plate, so no move can run off its edge. */
const OVER = 1.14;
const look = ([x, y, z]) => { const t = (c) => (Math.max(100 - 100 * z, Math.min(0, 50 - z * c)) / OVER).toFixed(3); return `translate(${t(x)}%, ${t(y)}%) scale(${(z / OVER).toFixed(5)})`; };
/* How long a scene is held: enough to read it, never long enough to wait. This
   film's own rule; film.html's is slower because its pictures are stills. */
const words = (b) => (b.lines || []).join(" ").split(/\s+/).length;
const dur = (b) => b.dur || Math.max(6500, Math.min(11000, 2600 + 250 * words(b)));
const frameHtml = (b) => {
  const FLY = `<img class="fly" src="${ART}plates/butterfly.svg" alt="">`;
  if (b.kind === "title") return `<div class="card">${FLY}<h2>${b.heading.join("<br>")}</h2><p class="b">${b.body}</p></div>`;
  if (b.kind === "close") return `<div class="card"><p class="q">${b.q.join("<br>")}</p><p class="b">${b.body}</p><p class="s">${b.sign}</p></div>`;
  const w = { composite: "composite", imagining: "an imagining" };
  return `<div class="view"><div class="art" style="--from:${look(b.cam[0])};--to:${look(b.cam[1])}"><img src="${ART}plates/${b.id}.svg" alt="${b.alt}"><div class="fx" data-id="${b.id}"></div></div></div>` +
    `<div class="words"><p class="lab">${b.label}${b.marks.map((m) => `<span class="m ${m}">${w[m]}</span>`).join("")}</p>` +
    b.lines.map((l) => `<p class="ln">${curl(l)}</p>`).join("") + `</div>`;
};

/* --------------------------------------------------------- one clock */
/* One clock, T, in milliseconds from the first card. The scene, the camera, the
   lamps, the captions and the music are all read from it, so a place on the
   scrubber always looks and sounds the way it will in the take. */
const $ = (i) => document.getElementById(i), root = document.documentElement, film = $("film"), S = $("score");
const starts = []; let END = 0; for (const b of BEATS) { starts.push(END); END += dur(b); } const LAST = BEATS.length - 1;
const VOL = .45;
let at = -1, T = 0, t0 = 0, playing = false, idle;
film.innerHTML = BEATS.map((b) => `<section class="frame" style="--dur:${(dur(b) + 1000) / 1000}s">${frameHtml(b)}</section>`).join("");
const F = [...film.children];
const motions = (f) => { const h = f.querySelector(".fx"); return [...f.getAnimations({ subtree: true }).filter((a) => a.effect.target !== f), ...(h && h.shadowRoot ? h.shadowRoot.getAnimations() : [])]; };
function light(f, on) { const h = f.querySelector(".fx"); if (!h) return; const r = h.shadowRoot || h.attachShadow({ mode: "open" }); r.innerHTML = on ? "<style>svg{position:absolute;inset:0;width:100%;height:100%}</style>" + FX[h.dataset.id] : ""; }
function sync() { const ms = T - starts[at]; for (const a of motions(F[at])) { a.currentTime = ms; playing ? a.play() : a.pause(); } }
function scene(i, cut) {
  root.classList.toggle("cut", !!cut); const was = F[at]; if (i === at) return; at = i;
  F.forEach((f, k) => { const keep = f === was && !cut; f.classList.toggle("out", keep); f.classList.toggle("on", k === i); if (!keep && k !== i) light(f, false); });
  light(F[i], true); $("shot").value = i;
}
const sceneAt = (t) => { let i = LAST; while (i && starts[i] > t) i--; return i; }, mmss = (t) => { t = Math.floor(t / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
function draw() { $("scrub").value = T; $("scrub").style.setProperty("--at", `${100 * T / END}%`); $("clock").textContent = `${mmss(T)} / ${mmss(END)}`; $("scrub").setAttribute("aria-valuetext", `${mmss(T)}, ${$("shot").options[at].text}`); const v = VOL * Math.max(0, 1 - Math.max(0, T - starts[LAST]) / 5250); if (Math.abs(S.volume - v) > .002) S.volume = v; }
function seek(t) { T = Math.max(0, Math.min(END - 1, t)); t0 = performance.now() - T; scene(sceneAt(T), true); sync(); draw(); try { S.currentTime = T / 1000; } catch (e) {} wind(); }
function tick() { if (!playing) return; T = performance.now() - t0; if (T >= END) { T = END - 1; draw(); return pause(true); } const i = sceneAt(T); if (i !== at) { scene(i); sync(); wind(); } draw(); requestAnimationFrame(tick); }
function play() { if (T >= END - 2) seek(0); playing = true; $("play").textContent = "Pause"; t0 = performance.now() - T; root.classList.remove("cut"); sync(); S.play().catch(() => {}); arm(); wind(); wake(); requestAnimationFrame(tick); }
function pause(ended) { playing = false; $("play").textContent = "Play"; S.pause(); if (ended !== true) sync(); wind(); wake(); }
function wake() { root.classList.remove("idle"); clearTimeout(idle); if (playing) idle = setTimeout(() => { if (playing && !$("line").parentNode.matches(":hover, :has(:focus-visible)")) root.classList.add("idle"); }, 2500); }
function go(i) { pause(); seek(starts[Math.max(0, Math.min(LAST, i))]); }
/* Wind on the first street, under the Satie. Kathleen heard it and kept it, 22 Dec 2026.
   A browser allows sound only after a press, so it is made on the first Play. */
let AC, gust, src;
function arm() { AC = AC || new AudioContext(); AC.resume(); if (!gust) makeWind(dur(BEATS[1]) / 1000 + 1.5).then((b) => { gust = b; if (!src) wind(); }); }
function wind() {
  if (src) { const [s, g] = src; src = null; g.gain.setTargetAtTime(0, AC.currentTime, playing ? .45 : .04); s.stop(AC.currentTime + 3); }
  if (!playing || !gust || BEATS[at].id !== "student") return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = gust; s.connect(g).connect(AC.destination); g.gain.setValueAtTime(0, AC.currentTime); g.gain.linearRampToValueAtTime(1, AC.currentTime + .08); s.start(0, Math.max(0, (T - starts[at]) / 1000)); src = [s, g];
}
$("shot").innerHTML = BEATS.map((b, i) => `<option value="${i}">${i + 1}. ${b.label || (b.kind === "title" ? "Title card" : "Closing card")}</option>`).join("");
$("scrub").max = END; $("line").insertAdjacentHTML("beforeend", starts.slice(1).map((s) => `<i style="left:calc(8px + (100% - 16px) * ${(s / END).toFixed(5)})"></i>`).join(""));
$("play").onclick = () => playing ? pause() : play(); $("back").onclick = () => go(at - 1); $("next").onclick = () => go(at + 1); $("shot").onchange = (e) => go(+e.target.value);
$("scrub").oninput = (e) => { const p = playing; if (p) pause(); seek(+e.target.value); $("scrub").dataset.was = p || $("scrub").dataset.was === "true"; }; $("scrub").onchange = () => { if ($("scrub").dataset.was === "true") play(); $("scrub").dataset.was = false; };
$("take").onclick = () => { root.classList.add("take"); document.activeElement.blur(); seek(0); play(); };
/* A phone has no keys, so in Film only a tap is what brings the controls back. */
addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && root.classList.contains("take")) { root.classList.remove("take"); pause(); } });
["pointermove", "pointerdown", "focusin"].forEach((n) => addEventListener(n, wake));
addEventListener("keydown", (e) => {
  if (root.classList.contains("take")) { root.classList.remove("take"); pause(); e.preventDefault(); return; }
  wake(); const c = e.target.closest ? e.target.closest("button,a,select,input") : null;
  if (e.key === " " && (!c || c.id === "scrub")) { e.preventDefault(); playing ? pause() : play(); }
  if (!c || c.tagName === "BUTTON") { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }
});
seek(starts[Math.max(0, Math.min(LAST, (parseInt(new URLSearchParams(location.search).get("scene")) || 1) - 1))]);
