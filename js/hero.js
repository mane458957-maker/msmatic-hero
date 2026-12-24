/* Hero MS Matic : lit le scroll, pilote le levier P-R-N-D, les textes et la scène.
   La scène visuelle est à part (window.MSHeroScene) : on peut la remplacer sans toucher à ce fichier. */
(function () {
  var hero = document.getElementById('ms-hero');
  if (!hero || !window.MSHeroScene) return;

  // Début de chaque étape, sur l'ensemble du scroll (0 à 1). Le dernier chiffre est la fin.
  // Ces valeurs suivent le montage des images (blender/film.py) : à changer ensemble.
  var STOPS = [0, 0.16, 0.36, 0.72, 1];
  var TOP_SPEED = 120;

  var media = hero.querySelector('.msh-media');
  var stage = hero.querySelector('.msh-stage');
  var texts = [].slice.call(hero.querySelectorAll('.msh-text'));
  var shift = hero.querySelector('.msh-shift');
  var gears = [].slice.call(shift.querySelectorAll('button'));
  var speedBox = hero.querySelector('.msh-speed');
  var speedNum = speedBox.querySelector('b');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');

  var scene = null, target = 0, current = 0, gear = -1, raf = 0, last = 0;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // k = avancement de chaque étape (0 à 1) ; drive = accélération sur D (0 à 1, un peu plus en fin de course)
  function stateAt(p) {
    var k = STOPS.slice(0, 4).map(function (s, i) { return clamp((p - s) / (STOPS[i + 1] - s)); });
    var g = 0;
    while (g < 3 && p >= STOPS[g + 1]) g++;
    var drive = Math.max(0, (k[3] - 0.32) / 0.6);
    return { p: p, k: k, gear: g, drive: drive, speed: Math.round(clamp(drive) * TOP_SPEED) };
  }

  function paint(p) {
    var s = stateAt(p);
    scene.render(s);

    texts.forEach(function (el, i) {
      var a = i === 0 ? 1 : clamp(s.k[i] / 0.12);           // apparition
      var b = i === 3 ? 0 : clamp((s.k[i] - 0.88) / 0.12);  // disparition
      el.style.opacity = s.gear === i ? a * (1 - b) : 0;
      el.style.transform = 'translateY(' + ((1 - a) * 28 - b * 28) + 'px)';
    });

    speedNum.textContent = s.speed;

    if (s.gear !== gear) {
      var dir = s.gear > gear ? 1 : -1, first = gear < 0;
      gear = s.gear;
      shift.style.setProperty('--gear', gear);
      gears.forEach(function (b, i) {
        if (i === gear) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      speedBox.classList.toggle('is-on', gear === 3);
      // Petit à-coup, comme une boîte qui enclenche un rapport
      if (!first && media.animate) {
        media.animate([
          { transform: 'none' },
          { transform: 'translate(' + (-7 * dir) + 'px,2px)', offset: 0.25 },
          { transform: 'translate(' + (3 * dir) + 'px,-1px)', offset: 0.6 },
          { transform: 'none' }
        ], { duration: 300, easing: 'ease-out' });
      }
    }
  }

  function measure() {
    var range = hero.offsetHeight - stage.offsetHeight;
    target = range > 0 ? clamp(-hero.getBoundingClientRect().top / range) : 0;
  }

  // Suit le scroll avec un léger amorti, puis s'arrête : rien ne tourne quand la page est immobile
  function tick(now) {
    var dt = Math.min(250, now - last || 16);
    last = now;
    current += (target - current) * (1 - Math.exp(-dt / 80));
    if (Math.abs(target - current) < 0.0002) current = target;
    paint(current);
    raf = current === target ? 0 : requestAnimationFrame(tick);
  }
  function onScroll() {
    if (!scene) return;
    measure();
    if (!raf && target !== current) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function onResize() {
    if (!scene) return;
    scene.resize(); measure(); current = target; paint(current);
  }

  gears.forEach(function (b, i) {
    b.addEventListener('click', function () {
      var range = hero.offsetHeight - stage.offsetHeight;
      var p = i === 0 ? 0 : STOPS[i] + (STOPS[i + 1] - STOPS[i]) * 0.3;
      window.scrollTo({ top: hero.getBoundingClientRect().top + window.pageYOffset + p * range, behavior: 'smooth' });
    });
  });

  function setup() {
    cancelAnimationFrame(raf); raf = 0; gear = -1; scene = null;
    media.textContent = '';
    hero.querySelectorAll('figure').forEach(function (f) { f.remove(); });

    if (reduced.matches) {
      // Version sans animation : 4 images fixes, l'une après l'autre
      hero.classList.remove('is-live');
      [0.1, 0.35, 0.51, 0.93].forEach(function (p, i) {
        texts[i].removeAttribute('style');
        var fig = document.createElement('figure');
        fig.setAttribute('aria-hidden', 'true');
        texts[i].appendChild(fig);
        window.MSHeroScene.create(fig).render(stateAt(p));
      });
      return;
    }
    hero.classList.add('is-live');
    scene = window.MSHeroScene.create(media, true);
    measure(); current = target; paint(current);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  reduced.addEventListener('change', setup);
  setup();
})();
