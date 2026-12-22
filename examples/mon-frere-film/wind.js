/* A little wind for the first street, made here from noise.
   No recording is used. It is rendered once into a buffer, so it is the same
   every time and can start from any point in the scene. */
window.makeWind = async (sec, level = .017) => {
  const sr = 44100, X = new OfflineAudioContext(2, Math.ceil(sec * sr), sr), n = X.createBuffer(2, Math.ceil(sec * sr), sr);
  let s = 1885; const rnd = () => (s = (s * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let c = 0; c < 2; c++) { const d = n.getChannelData(c); let b = 0; for (let i = 0; i < d.length; i++) { b = .985 * b + .12 * rnd(); d[i] = b; } }
  // two gusts, slow and uneven, the second one longer
  const N = 256, curve = (f) => Float32Array.from({ length: N }, (_, i) => f(i / (N - 1) * sec)), bell = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
  const gust = (t) => .30 + .55 * bell(t, 3.4, 1.5) + .85 * bell(t, 8.0, 2.1) + .07 * Math.sin(t * 2.3) + .05 * Math.sin(t * 5.1 + 1), edge = (t) => Math.min(1, t / 1.8) * Math.min(1, Math.max(0, sec - t) / 2);
  const src = X.createBufferSource(); src.buffer = n; const hp = X.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 110; src.connect(hp);
  for (const [f0, f1, q, g] of [[260, 190, .6, 1], [560, 420, 1.6, .5]]) {
    const f = X.createBiquadFilter(), a = X.createGain(); f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueCurveAtTime(curve((t) => f0 + f1 * gust(t)), 0, sec); a.gain.setValueCurveAtTime(curve((t) => level * g * gust(t) * edge(t) ** 1.5), 0, sec); hp.connect(f).connect(a).connect(X.destination);
  }
  src.start(); return X.startRendering();
};
