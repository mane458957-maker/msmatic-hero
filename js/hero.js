/* Hero MS Matic : lit le scroll, pilote la jauge d'essence, les textes et la scène.
   La scène visuelle est à part (window.MSHeroScene) : on peut la remplacer sans toucher à ce fichier. */
(function () {
  var hero = document.getElementById('ms-hero');
  if (!hero || !window.MSHeroScene) return;

  // Début de chaque étape, sur l'ensemble du scroll (0 à 1). Le dernier chiffre est la fin.
  // Ces valeurs suivent le montage des images (blender/film.py) : à changer ensemble.
  var STOPS = [0, 0.055, 0.172, 0.758, 1];
  // Les quatre services montrés pendant N : début de chacun, puis fin
  var SERVICES = [0.172, 0.4375, 0.539, 0.641, 0.758];
  var TOP_SPEED = 80;

  var media = hero.querySelector('.msh-media');
  var stage = hero.querySelector('.msh-stage');
  var texts = [].slice.call(hero.querySelectorAll('.msh-text'));
  var services = [].slice.call(hero.querySelectorAll('.msh-svc li'));
  var fuel = hero.querySelector('.msh-fuel');
  var FULL = 0.845;   // moment où la voiture démarre : la jauge est pleine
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
    var drive = Math.max(0, (k[3] - 0.36) / 0.34);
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

    services.forEach(function (el, i) {
      var a = clamp((p - SERVICES[i]) / 0.018), b = i === 3 ? 0 : clamp((p - SERVICES[i + 1] + 0.012) / 0.012);
      el.style.opacity = a * (1 - b);
      el.style.transform = 'translateX(' + ((1 - a) * 24) + 'px)';
    });

    speedNum.textContent = s.speed;
    var level = clamp(p / FULL);
    fuel.style.setProperty('--fuel', (level * 100).toFixed(2) + '%');
    fuel.classList.toggle('is-low', level < 0.13);
    fuel.classList.toggle('is-full', level === 1);

    if (s.gear !== gear) {
      var dir = s.gear > gear ? 1 : -1, first = gear < 0;
      gear = s.gear;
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

  // La voiture finit de sortir pendant que la page descend déjà : l'animation continue
  // sur 70 % d'un écran après que la section s'est décrochée
  function track() { return hero.offsetHeight - stage.offsetHeight * 0.3; }

  function measure() {
    var range = track();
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

  function setup() {
    cancelAnimationFrame(raf); raf = 0; gear = -1; scene = null;
    media.textContent = '';
    hero.querySelectorAll('figure').forEach(function (f) { f.remove(); });

    if (reduced.matches) {
      // Version sans animation : 4 images fixes, l'une après l'autre
      hero.classList.remove('is-live');
      [0.02, 0.15, 0.3, 0.9].forEach(function (p, i) {
        texts[i].removeAttribute('style');
        if (i === 0) services.forEach(function (li) { li.removeAttribute('style'); });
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
