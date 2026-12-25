/* Scène réaliste : une suite d'images calculées dans Blender, avancée par le scroll.
   Pour passer à la qualité finale : remplacer les fichiers de img/film/ (1600 px), img/film-m/ (1000 px, téléphones) et img/film-hd/ (2880 px, affichés à l'arrêt), puis augmenter V. */
window.MSHeroScene = (function () {
  var COUNT = 161;
  var V = 3;   // à augmenter quand les images changent, pour ne pas garder les anciennes en mémoire
  var IMG = (document.currentScript && document.currentScript.src || '').replace(/js\/[^/]*$/, '') + 'img/';
  var PHONE = Math.min(screen.width, screen.height) < 600;
  var BASE = IMG + (PHONE ? 'film-m/' : 'film/');   // images plus légères sur téléphone
  // Dès que le scroll s'arrête, l'image affichée est remplacée par sa version haute définition
  var HD = 'film-hd/', HD_WAIT = 130;
  var BG = '7,9,13';
  // Sur téléphone l'image est rognée : [avancement, point horizontal au centre, zoom]
  var FOCUS = [[0, 0.5, 1.3], [0.175, 0.5, 1.3], [0.246, 0.47, 1.5], [0.35, 0.47, 1.5], [0.46, 0.5, 1.5], [0.512, 0.5, 1.5], [0.56, 0.53, 1.3], [0.632, 0.53, 1.3], [0.675, 0.46, 1.55], [0.722, 0.46, 1.55], [0.85, 0.42, 1.35], [1, 0.3, 1.35]];

  function url(i, hd) { return (hd ? IMG + HD : BASE) + ('000' + i).slice(-4) + '.webp?v=' + V; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function focusAt(p) {
    for (var i = 1; i < FOCUS.length; i++) if (p <= FOCUS[i][0]) {
      var a = FOCUS[i - 1], b = FOCUS[i], t = (p - a[0]) / (b[0] - a[0]);
      t = t * t * (3 - 2 * t);
      return { x: a[1] + (b[1] - a[1]) * t, zoom: a[2] + (b[2] - a[2]) * t };
    }
    return { x: 0.5, zoom: 1.35 };
  }

  // Silhouettes de la voiture (blender/film-masque.py), seulement pour les images où un texte bouge
  var MASKS = [[0, 42], [120, 140]];
  function hasMask(i) { return MASKS.some(function (m) { return i >= m[0] && i <= m[1]; }); }

  // Voile qui garde les titres lisibles ; dessiné ici pour être identique sur le fond et sur la voiture
  function veil(c, w, h) {
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(' + BG + ',.72)'); g.addColorStop(0.26, 'rgba(' + BG + ',.35)'); g.addColorStop(0.46, 'rgba(' + BG + ',0)');
    g.addColorStop(0.86, 'rgba(' + BG + ',0)'); g.addColorStop(1, 'rgba(' + BG + ',1)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w * 0.15, h * 0.23); c.scale(w * 0.36, h * 0.24);
    g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(' + BG + ',.94)'); g.addColorStop(0.45, 'rgba(' + BG + ',.94)'); g.addColorStop(1, 'rgba(' + BG + ',0)');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  // front : boîte placée devant les textes, où l'on redessine la voiture seule
  function create(box, live, front) {
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var frames = [], ready = [], state = null, w = 0, h = 0, dpr = 1;
    var sharp = [], timer = 0;
    box.appendChild(canvas);
    var over = null, octx = null, masks = [], maskReady = [], overEmpty = true;
    if (front) { over = document.createElement('canvas'); octx = over.getContext('2d'); front.textContent = ''; front.appendChild(over); }

    function loadMask(i) {
      if (!front || masks[i] || !hasMask(i)) return;
      var m = masks[i] = new Image();
      m.onload = function () { maskReady[i] = true; if (state && Math.abs(i - state.p * (COUNT - 1)) < 2) { draw(); settle(); } };
      m.src = IMG + 'masque/' + ('000' + i).slice(-4) + '.webp';
    }

    function load(i, done) {
      if (frames[i]) { if (done) done(); return; }
      var im = frames[i] = new Image();
      loadMask(i);
      im.onload = function () {
        ready[i] = true;
        if (state && Math.abs(i - state.p * (COUNT - 1)) < 9) { draw(); settle(); }
        if (done) done();
      };
      im.onerror = function () { if (done) done(); };
      im.src = url(i);
    }
    // D'abord une image sur 8, puis sur 4, puis tout : le scroll répond vite, puis s'affine
    function preload() {
      var queue = [], seen = {};
      [8, 4, 2, 1].forEach(function (step) {
        for (var i = 0; i < COUNT; i += step) if (!seen[i]) { seen[i] = 1; queue.push(i); }
      });
      function next() { if (queue.length && canvas.isConnected) load(queue.shift(), next); }
      for (var n = 0; n < 6; n++) next();
    }
    function nearest(i) {
      for (var d = 0; d < COUNT; d++) { if (ready[i - d]) return i - d; if (ready[i + d]) return i + d; }
      return -1;
    }

    // Nombre de points du canevas : léger en mouvement, maximal à l'arrêt
    function density(d) {
      if (d === dpr && canvas.width === Math.round(w * d)) return;
      dpr = d;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (over) { over.width = canvas.width; over.height = canvas.height; }
    }
    function sharpen() {
      var i = Math.round(clamp(state.p) * (COUNT - 1)), im = new Image();
      function show() { if (state && Math.round(clamp(state.p) * (COUNT - 1)) === i && !timer) draw(im, i); }
      for (var k = 0; k < sharp.length; k++) if (sharp[k].i === i) { im = sharp[k].im; if (im.complete && im.naturalWidth) show(); return; }
      sharp.push({ i: i, im: im }); if (sharp.length > 6) sharp.shift();   // on n'en garde que quelques-unes en mémoire
      im.onload = show;
      im.src = url(i, true);
    }
    function settle() {
      if (!HD || !live) return;
      clearTimeout(timer);
      timer = setTimeout(function () { timer = 0; sharpen(); }, HD_WAIT);
    }

    function draw(hd, at) {
      var i = hd ? at : nearest(Math.round(clamp(state.p) * (COUNT - 1)));
      var normal = Math.min(window.devicePixelRatio || 1, 2);
      // à l'arrêt : toute la finesse de l'image HD, pour rester net quand on zoome avec les doigts (plafond de 8 millions de points)
      density(hd && w ? Math.max(normal, Math.min(hd.width / (w / h < 1.1 ? w * focusAt(state.p).zoom : Math.max(w, h * hd.width / hd.height)), 5, Math.sqrt(8e6 / (w * h)))) : normal);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'rgb(' + BG + ')';
      ctx.fillRect(0, 0, w, h);
      if (over && !overEmpty) { octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, over.width, over.height); overEmpty = true; }
      if (i < 0 || !w) return;
      var im = hd || frames[i], tall = w / h < 1.1, f = focusAt(state.p);
      // paysage : l'image remplit l'écran ; portrait : bande large, fondue en haut et en bas
      var iw = tall ? w * f.zoom : Math.max(w, h * im.width / im.height), ih = iw * im.height / im.width;
      var x = Math.min(0, Math.max(w - iw, w / 2 - iw * (tall ? f.x : 0.5))), y = tall ? h * 0.5 - ih / 2 : (h - ih) / 2;
      function paintFrame(c) {
        c.drawImage(im, x, y, iw, ih);
        if (tall) [[y - 1, 1], [y + ih + 1, -1]].forEach(function (e) {
          var g = c.createLinearGradient(0, e[0], 0, e[0] + e[1] * ih * 0.3);
          g.addColorStop(0, 'rgba(' + BG + ',1)'); g.addColorStop(1, 'rgba(' + BG + ',0)');
          c.fillStyle = g; c.fillRect(0, e[1] > 0 ? e[0] : e[0] - ih * 0.3, w, ih * 0.3);
        });
        if (live) veil(c, w, h);
      }
      paintFrame(ctx);
      if (over && state.cover && maskReady[i]) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintFrame(octx);
        octx.globalCompositeOperation = 'destination-in';
        octx.drawImage(masks[i], x, y, iw, ih);
        octx.globalCompositeOperation = 'source-over';
        overEmpty = false;
      }
    }
    function resize() {
      w = box.clientWidth; h = box.clientHeight;
      canvas.width = 0;
      if (state) { draw(); settle(); }
    }
    function render(s) {
      state = s;
      if (!live) load(Math.round(s.p * (COUNT - 1)));
      draw();
      settle();
    }
    resize();
    if (live) preload();
    // prêt quand la première image et sa silhouette sont affichables
    function isReady() { return !!(ready[0] && (!front || maskReady[0])); }
    return { render: render, resize: resize, ready: isReady };
  }
  return { create: create };
})();
