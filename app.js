(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header shadow */
  var header = document.querySelector('.header');
  var onScroll = function () { header.classList.toggle('header--scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* The small menu closes once it has been used. */
  var menu = document.getElementById('menu');
  document.addEventListener('click', function (e) {
    if (menu.open && (e.target.closest('.menu a') || !e.target.closest('.menu'))) menu.open = false;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu.open = false; });

  /* ---------- Butterflies ---------- */
  var live = 0;
  function release(x, y, opts) {
    opts = opts || {};
    if (live > 24) return;
    var size = opts.size || (64 + Math.random() * 48);
    var el = document.createElement('div');
    el.className = 'flyer';
    el.style.width = size + 'px';
    el.style.height = size * 0.75 + 'px';
    el.style.setProperty('--flap', (170 + Math.random() * 120) + 'ms');
    el.innerHTML = '<span class="flyer__w flyer__w--l"></span><span class="flyer__w flyer__w--r"></span>';
    document.body.appendChild(el);
    live++;

    var vw = window.innerWidth, vh = window.innerHeight;
    var x0 = x - size / 2, y0 = y - size * 0.375;
    var dir = opts.dir || (Math.random() < 0.5 ? -1 : 1);
    var frames = [], steps = 7;
    var tx = x0, ty = y0;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var wob = Math.sin(t * Math.PI * (2 + Math.random())) * 60;
      tx = x0 + dir * t * (vw * (0.25 + Math.random() * 0.25)) + wob;
      ty = y0 - t * (y0 + size + 80 + Math.random() * 60);
      var rot = dir * (8 + Math.random() * 18) * (i % 2 ? 1 : -1);
      frames.push({ transform: 'translate(' + tx + 'px,' + ty + 'px) rotate(' + rot + 'deg) scale(' + (1 - t * 0.35) + ')', opacity: i === steps ? 0 : 1 });
    }
    frames[0].opacity = 0;
    frames[0].transform = 'translate(' + x0 + 'px,' + y0 + 'px) scale(.4)';
    if (reduce) {
      frames = [{ transform: 'translate(' + x0 + 'px,' + y0 + 'px)', opacity: 1 }, { transform: 'translate(' + x0 + 'px,' + (y0 - 40) + 'px)', opacity: 0 }];
    }
    var anim = el.animate(frames, { duration: reduce ? 900 : 4200 + Math.random() * 1800, easing: 'cubic-bezier(.37,0,.63,1)', fill: 'forwards' });
    anim.onfinish = function () { el.remove(); live--; };
  }

  /* Hero: click the branch, or use the button */
  var hero = document.querySelector('.hero');
  var heroArt = document.querySelector('.hero__art');
  var count = 0, countEl = document.getElementById('release-count');
  var lines = ['One released. Plenty more where that came from.', 'Two. Not so scarce after all.', 'Three. You can keep going.', 'They were never scarce. Just far from home.'];
  function tally() {
    count++;
    countEl.textContent = count <= lines.length ? lines[count - 1] : count + ' released. Every one a donor who found the habitat.';
  }
  function fromArt() {
    var r = heroArt.getBoundingClientRect();
    var x = r.left + r.width * 0.58, y = r.top + r.height * 0.3;
    if (window.innerWidth <= 720) { x = r.left + r.width * 0.62; y = r.top + r.height * 0.35; }
    if (y < 90) {
      var b = document.getElementById('release').getBoundingClientRect();
      x = b.left + b.width / 2; y = b.top;
    }
    return { x: x, y: y };
  }
  hero.addEventListener('click', function (e) {
    if (e.target.closest('a, button')) return;
    release(e.clientX, e.clientY);
    tally();
  });
  document.getElementById('release').addEventListener('click', function () {
    var p = fromArt();
    for (var i = 0; i < 3; i++) setTimeout(function () { release(p.x + (Math.random() - .5) * 80, p.y + (Math.random() - .5) * 60); }, i * 180);
    tally();
  });

  /* ---------- Psyche word ---------- */
  var word = document.getElementById('psyche-word');
  var gloss = document.querySelector('.greek-gloss__word');
  var hint = document.querySelector('.greek-gloss__hint');
  var meanings = ['soul', 'butterfly', 'breath of life'], mi = 0;
  word.addEventListener('click', function () {
    mi = (mi + 1) % meanings.length;
    gloss.textContent = meanings[mi];
    gloss.classList.remove('is-swap'); void gloss.offsetWidth; gloss.classList.add('is-swap');
    hint.textContent = 'all three at once';
    if (meanings[mi] === 'butterfly') {
      var r = word.getBoundingClientRect();
      release(r.left + r.width / 2, r.top + r.height / 2, { size: 54, dir: 1 });
    }
  });

  /* ---------- Ouroboros cycle ---------- */
  var ouro = document.getElementById('ouro-btn');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.loop li'));
  var turning = false;
  ouro.addEventListener('click', function () {
    if (turning) return;
    turning = true;
    ouro.classList.add('is-turning');
    var per = reduce ? 250 : 3600 / steps.length;
    steps.forEach(function (li, i) {
      setTimeout(function () {
        steps.forEach(function (s) { s.classList.remove('is-lit'); });
        li.classList.add('is-lit');
      }, i * per);
    });
    setTimeout(function () {
      steps.forEach(function (s) { s.classList.remove('is-lit'); });
      steps[0].classList.add('is-lit');
      setTimeout(function () { steps[0].classList.remove('is-lit'); }, 900);
      ouro.classList.remove('is-turning');
      turning = false;
      var r = ouro.getBoundingClientRect();
      release(r.left + r.width / 2, r.top + r.height * 0.42, { size: 60 });
    }, steps.length * per);
  });

  /* ---------- Life-cycle spotlight ---------- */
  var spot = document.querySelector('.spot');
  var stages = Array.prototype.slice.call(document.querySelectorAll('.stage'));
  stages.forEach(function (li) {
    var btn = li.querySelector('.stage__btn');
    btn.addEventListener('click', function () {
      var on = !li.classList.contains('is-active');
      stages.forEach(function (s) { s.classList.remove('is-active'); s.querySelector('.stage__btn').setAttribute('aria-pressed', 'false'); });
      if (on) {
        li.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
        spot.style.setProperty('--sx', li.dataset.x + '%');
        spot.style.setProperty('--sy', li.dataset.y + '%');
        spot.style.setProperty('--sr', li.dataset.r + '%');
        spot.classList.add('is-on');
        spot.closest('figure').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      } else {
        spot.classList.remove('is-on');
      }
    });
  });

})();
