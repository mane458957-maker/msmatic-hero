/* Scène réaliste : une suite d'images calculées dans Blender, avancée par le scroll.
   Pour passer à la qualité finale : remplacer les fichiers de img/film/ (1600 px) et img/film-m/ (1000 px, téléphones), puis ajuster COUNT. */
window.MSHeroScene = (function () {
  var COUNT = 161;
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/[^/]*$/, '') + 'img/' + (Math.min(screen.width, screen.height) < 600 ? 'film-m/' : 'film/');   // images plus légères sur téléphone
  var BG = '7,9,13';
  // Sur téléphone l'image est rognée : [avancement, point horizontal au centre, zoom]
  var FOCUS = [[0, 0.5, 1.3], [0.175, 0.5, 1.3], [0.246, 0.47, 1.5], [0.35, 0.47, 1.5], [0.46, 0.5, 1.5], [0.512, 0.5, 1.5], [0.56, 0.5, 1.3], [0.632, 0.5, 1.3], [0.675, 0.46, 1.55], [0.722, 0.46, 1.55], [0.85, 0.42, 1.35], [1, 0.3, 1.35]];

  function url(i) { return BASE + ('000' + i).slice(-4) + '.webp'; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function focusAt(p) {
    for (var i = 1; i < FOCUS.length; i++) if (p <= FOCUS[i][0]) {
      var a = FOCUS[i - 1], b = FOCUS[i], t = (p - a[0]) / (b[0] - a[0]);
      t = t * t * (3 - 2 * t);
      return { x: a[1] + (b[1] - a[1]) * t, zoom: a[2] + (b[2] - a[2]) * t };
    }
    return { x: 0.5, zoom: 1.35 };
  }

  function create(box, live) {
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var frames = [], ready = [], state = null, w = 0, h = 0, dpr = 1;
    box.appendChild(canvas);

    function load(i, done) {
      if (frames[i]) { if (done) done(); return; }
      var im = frames[i] = new Image();
      im.onload = function () {
        ready[i] = true;
        if (state && Math.abs(i - state.p * (COUNT - 1)) < 9) draw();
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

    function draw() {
      var i = nearest(Math.round(clamp(state.p) * (COUNT - 1)));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'rgb(' + BG + ')';
      ctx.fillRect(0, 0, w, h);
      if (i < 0 || !w) return;
      var im = frames[i], tall = w / h < 1.1, f = focusAt(state.p);
      // paysage : l'image remplit l'écran ; portrait : bande large, fondue en haut et en bas
      var iw = tall ? w * f.zoom : Math.max(w, h * im.width / im.height), ih = iw * im.height / im.width;
      var x = Math.min(0, Math.max(w - iw, w / 2 - iw * (tall ? f.x : 0.5))), y = tall ? h * 0.5 - ih / 2 : (h - ih) / 2;
      ctx.drawImage(im, x, y, iw, ih);
      if (tall) [[y - 1, 1], [y + ih + 1, -1]].forEach(function (e) {
        var g = ctx.createLinearGradient(0, e[0], 0, e[0] + e[1] * ih * 0.3);
        g.addColorStop(0, 'rgba(' + BG + ',1)'); g.addColorStop(1, 'rgba(' + BG + ',0)');
        ctx.fillStyle = g; ctx.fillRect(0, e[1] > 0 ? e[0] : e[0] - ih * 0.3, w, ih * 0.3);
      });
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth; h = box.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (state) draw();
    }
    function render(s) {
      state = s;
      if (!live) load(Math.round(s.p * (COUNT - 1)));
      draw();
    }
    resize();
    if (live) preload();
    return { render: render, resize: resize };
  }
  return { create: create };
})();
