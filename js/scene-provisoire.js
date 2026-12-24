/* VISUEL PROVISOIRE : voiture dessinée en SVG, à remplacer par les vraies images.
   Une scène = create(conteneur) qui renvoie { render(etat), resize() }.
   etat.k = [P, R, N, D], avancement de chaque étape de 0 à 1. */
window.MSHeroScene = (function () {
  var uid = 0;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(x, a, b) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function gearPath(r, teeth) {
    var d = '', n = teeth * 4;
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.82;
      d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1);
    }
    return d + 'Z';
  }
  function repeat(from, to, step, fn) { var s = ''; for (var x = from; x < to; x += step) s += fn(x); return s; }
  function palm(x, h) {
    var top = 700 - h, s = '<path d="M' + (x - 5) + ' 700Q' + (x + 4) + ' ' + (700 - h / 2) + ' ' + (x - 2) + ' ' + top + 'h6Q' + (x + 12) + ' ' + (700 - h / 2) + ' ' + (x + 7) + ' 700Z"/>';
    [[-70, 26], [-58, -14], [-26, -40], [26, -42], [60, -14], [72, 26]].forEach(function (f) {
      s += '<path d="M' + x + ' ' + top + 'q' + f[0] * .45 + ' ' + (f[1] - 26) + ' ' + f[0] + ' ' + f[1] + 'q' + -f[0] * .4 + ' ' + (-f[1] * .5 - 12) + ' ' + -f[0] + ' ' + -f[1] + 'Z"/>';
    });
    return s;
  }
  function wheel(x) {
    var sp = '';
    for (var i = 0; i < 10; i++) sp += '<path d="M-4 -14L-6 -45H6L4 -14Z" transform="rotate(' + i * 36 + ')"/>';
    return '<g transform="translate(' + x + ' 634)"><circle r="66" fill="#0a0c10" stroke="#222831" stroke-width="2"/><circle r="49" fill="#12161c" stroke="#59626e" stroke-width="3"/>' +
      '<g data-e="wheel" fill="#6d7783">' + sp + '</g><circle r="13" fill="#2a3038"/></g>';
  }

  var BODY = 'M374 646L366 596C361 566 364 534 382 514C404 502 436 498 474 496C552 444 634 418 734 417C832 416 898 442 966 494C1062 500 1156 514 1206 544C1234 562 1242 590 1238 622L1230 648L1143 652A83 83 0 0 0 977 652L618 652A83 83 0 0 0 452 652Z';
  var GLASS = 'M540 494C602 454 662 434 736 433C818 432 874 452 926 492Z';

  // Pièces de la boîte : position montée, écart une fois ouverte
  var PARTS = [
    { x: -72, dx: -150, dy: 0, d: 'M-20 -9H20V9H-20Z' },
    { x: -46, dx: -92, dy: -34, d: gearPath(25, 14), hub: 9 },
    { x: -14, dx: -42, dy: 24, d: gearPath(31, 18), hub: 12, bad: 1 },
    { x: 18, dx: 26, dy: -36, d: gearPath(27, 15), hub: 10 },
    { x: 48, dx: 82, dy: 20, d: gearPath(33, 22), hub: 17 },
    { x: 76, dx: 146, dy: -4, d: 'M-14 -30L14 -42V42L-14 30Z' }
  ];

  function markup(id) {
    var u = function (n) { return 'url(#' + n + id + ')'; };
    var parts = PARTS.map(function (p) {
      return '<g data-e="part"><path d="' + p.d + '" fill="#1b2635" stroke="#a9c4ea" stroke-width="1.6"/>' +
        (p.bad ? '<path data-e="bad" d="' + p.d + '" fill="#e5352b" stroke="#ffb3ad" stroke-width="1.6"/>' : '') +
        (p.hub ? '<circle r="' + p.hub + '" fill="#07090d" stroke="#a9c4ea" stroke-width="1.6"/>' : '') + '</g>';
    }).join('');
    return '<defs>' +
      '<linearGradient id="sky' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05080e"/><stop offset=".74" stop-color="#0a1322"/><stop offset="1" stop-color="#2c4f82"/></linearGradient>' +
      '<linearGradient id="wall' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07090d"/><stop offset="1" stop-color="#161c25"/></linearGradient>' +
      '<linearGradient id="car' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#727b87"/><stop offset=".38" stop-color="#434a54"/><stop offset=".55" stop-color="#4e5661"/><stop offset="1" stop-color="#1c2026"/></linearGradient>' +
      '<linearGradient id="beam' + id + '"><stop offset="0" stop-color="#eaf2ff" stop-opacity=".6"/><stop offset="1" stop-color="#eaf2ff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="scan' + id + '"><stop offset="0" stop-color="#5583c3" stop-opacity="0"/><stop offset="1" stop-color="#5583c3" stop-opacity=".55"/></linearGradient>' +
      '<radialGradient id="red' + id + '"><stop offset="0" stop-color="#ff3b30" stop-opacity=".85"/><stop offset="1" stop-color="#ff3b30" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="amb' + id + '"><stop offset="0" stop-color="#ff9d1c" stop-opacity=".9"/><stop offset="1" stop-color="#ff9d1c" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="clip' + id + '"><rect data-e="cliprect" x="300" y="380" width="0" height="320"/></clipPath></defs>' +
      '<g data-e="cam">' +
      // extérieur
      '<rect x="-4000" y="-2300" width="9600" height="3000" fill="' + u('sky') + '"/>' +
      '<rect x="-4000" y="700" width="9600" height="3000" fill="#0c0f14"/>' +
      '<g data-e="far" fill="#0c1628"><path d="' + repeat(-2400, 4800, 1200, function (x) { return 'M' + x + ' 700L' + (x + 180) + ' 610L' + (x + 380) + ' 648L' + (x + 640) + ' 580L' + (x + 900) + ' 650L' + (x + 1040) + ' 622L' + (x + 1200) + ' 700Z'; }) + '"/></g>' +
      '<g data-e="mid" fill="#04070d">' + repeat(-2100, 4900, 700, function (x) { return palm(x, 250) + palm(x + 190, 180) + palm(x + 480, 300); }) + '</g>' +
      '<g data-e="dash" fill="#8f9aa8">' + repeat(-2400, 4800, 240, function (x) { return '<rect x="' + x + '" y="764" width="120" height="7"/>'; }) + '</g>' +
      '<g data-e="lines" fill="#a9c8f5">' + repeat(0, 26, 1, function (i) { return [-1600, 0, 1600].map(function (o) { return '<rect x="' + (o + i * 617 % 1600) + '" y="' + (300 + i * 137 % 560) + '" width="' + (180 + i * 89 % 320) + '" height="2" opacity="' + (0.25 + i % 4 * 0.15) + '"/>'; }).join(''); }) + '</g>' +
      '<rect data-e="veil" x="-4000" y="-2300" width="9600" height="6000" fill="#06080b"/>' +
      // garage
      '<g data-e="garage"><rect x="-7000" y="-2300" width="8310" height="3000" fill="' + u('wall') + '"/><rect x="-7000" y="700" width="8310" height="3000" fill="#0d1116"/>' +
      '<path d="M-7000 700H1310" stroke="#2a3340" stroke-width="2"/>' +
      '<g fill="#10151c" stroke="#232c38" stroke-width="2"><rect x="120" y="520" width="170" height="180"/><path d="M120 565H290M120 610H290M120 655H290" /><rect x="60" y="360" width="290" height="14"/><rect x="90" y="318" width="46" height="42"/><rect x="150" y="300" width="34" height="60"/><rect x="205" y="326" width="70" height="34"/></g>' +
      '<rect data-e="lamp" x="960" y="300" width="270" height="7" rx="4" fill="#cfe0fa"/>' +
      '<rect x="1284" y="-2300" width="26" height="2650" fill="#232c38"/></g>' +
      '<g data-e="doorwrap"><g data-e="door"><rect x="1290" y="350" width="14" height="350" fill="#465467"/><path d="' + repeat(385, 700, 35, function (y) { return 'M1290 ' + y + 'h14'; }) + '" stroke="#1b2430" stroke-width="3"/></g><rect x="1280" y="300" width="34" height="56" fill="#232c38"/></g>' +
      // voiture
      '<g data-e="car"><ellipse cx="800" cy="702" rx="470" ry="13" fill="#000" opacity=".6"/>' +
      '<path data-e="beam" d="M1222 566L1500 520V640L1226 582Z" fill="' + u('beam') + '"/>' +
      '<path d="M452 654A83 83 0 0 1 618 654ZM977 654A83 83 0 0 1 1143 654Z" fill="#040507"/><g data-e="body"><path d="' + BODY + '" fill="' + u('car') + '"/><path d="' + GLASS + '" fill="#0b1017"/><path d="M728 433V492M664 646C650 600 652 540 664 496M880 646C900 590 906 540 902 494" stroke="#1a1e24" stroke-width="3" fill="none"/><path d="M384 548C640 520 960 522 1210 556" stroke="#8b95a2" stroke-width="2" fill="none" opacity=".6"/><path d="M690 548h34M842 548h34" stroke="#8b95a2" stroke-width="4"/><path data-e="dark" d="' + BODY + '" fill="#05070a"/></g>' +
      '<path data-e="shell" d="' + BODY + GLASS + '" fill="rgba(85,131,195,.07)" stroke="#5583c3" stroke-width="2"/>' +
      '<g data-e="engine" fill="none" stroke="#5583c3" stroke-width="1.6"><path d="M970 566h92v72h-92zM982 548h68v18M993 566v72M1016 566v72M1039 566v72M535 634H760"/></g>' +
      '<path d="M1186 552C1206 552 1224 562 1230 578L1200 572Z" fill="#59626e"/><path data-e="lamp1" d="M1186 552C1206 552 1224 562 1230 578L1200 572Z" fill="#fff"/><path d="M368 548L402 540V556L367 566Z" fill="#6d1a18"/>' +
      '<path data-e="tail" d="M368 548L402 540V556L367 566Z" fill="#ff3b30"/>' +
      wheel(535) + wheel(1060) +
      '<g clip-path="' + u('clip') + '"><path data-e="outline" d="' + BODY + GLASS + '" fill="none" stroke="#7fa8e0" stroke-width="2.5"/></g>' +
      '<circle data-e="redglow" r="120" fill="' + u('red') + '"/>' +
      '<g data-e="box">' + parts + '</g>' +
      // voyant orange (témoin moteur)
      '<g data-e="amber"><circle cx="934" cy="478" r="80" fill="' + u('amb') + '"/><path d="M914 470h8v-7h22v7h7l5 5v16h-28l-6-6h-8zM926 463v-6h14v6M908 472v12" fill="none" stroke="#ffc46b" stroke-width="3.5" stroke-linejoin="round"/></g>' +
      '<g data-e="scan"><rect x="-190" y="330" width="190" height="370" fill="' + u('scan') + '"/><rect x="-2" y="330" width="4" height="370" fill="#cfe1ff"/></g>' +
      '</g></g>';
  }

  function create(box) {
    var id = ++uid;
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' + markup(id) + '</svg>';
    var svg = box.firstChild, e = {}, all = {};
    svg.querySelectorAll('[data-e]').forEach(function (n) {
      var k = n.getAttribute('data-e'); e[k] = e[k] || n; (all[k] = all[k] || []).push(n);
    });
    function op(n, v) { n.setAttribute('opacity', v.toFixed(3)); n.style.display = v < 0.004 ? 'none' : ''; }
    function tr(n, v) { n.setAttribute('transform', v); }

    function resize() {
      var a = (box.clientWidth || 16) / (box.clientHeight || 9), h = 900, w = h * a, ground = 0.78;
      if (w < 1000) { w = 1000; h = w / a; ground = Math.max(0.6, 0.78 - (h - 900) / 6000); } // mobile : voiture entière
      svg.setAttribute('viewBox', (800 - w / 2) + ' ' + (700 - h * ground) + ' ' + w + ' ' + h);
    }

    function render(s) {
      var P = s.k[0], R = s.k[1], N = s.k[2], D = s.k[3];
      // caméra : lente approche, puis zoom sur la boîte pendant la réparation
      var zoom = mix(1.1, 1, seg(P, 0, 1)) + 0.65 * (seg(N, 0, .22) - seg(N, .74, 1));
      tr(e.cam, 'translate(870 610) scale(' + zoom.toFixed(4) + ') translate(-870 -610)');

      // P : voyant orange
      op(e.amber, (0.72 + 0.28 * Math.cos(P * Math.PI * 6)) * (1 - seg(R, .55, .8)));
      op(e.dark, mix(.62, .1, Math.max(seg(R, 0, .3) * .5, seg(D, 0, .15))));
      op(e.lamp, mix(.1, 1, seg(N, 0, .2)));

      // R : balayage bleu
      var sx = mix(300, 1330, clamp((R - .06) / .64));
      tr(e.scan, 'translate(' + sx.toFixed(1) + ' 0)');
      op(e.scan, seg(R, .02, .08) * (1 - seg(R, .66, .74)));
      e.cliprect.setAttribute('width', (sx - 300).toFixed(1));
      op(e.outline, seg(R, .02, .08) * (1 - seg(R, .8, 1)));
      var found = clamp((sx - 830) / 90), fixed = seg(N, .46, .58);
      op(e.redglow, found * (1 - fixed));

      // N : carrosserie transparente, boîte ouverte puis remontée
      var ghost = seg(N, 0, .16) - seg(N, .82, 1);
      var open = seg(N, .14, .4) - seg(N, .6, .82);
      op(e.body, 1 - ghost); op(e.shell, ghost); op(e.engine, ghost * .8);
      op(e.box, Math.max(found * (1 - seg(D, 0, .06)) * (N > 0 ? Math.max(ghost, 1 - seg(N, .5, .51)) : 1), ghost));
      op(e.bad, 1 - fixed);
      tr(e.redglow, 'translate(' + (856 - 42 * open).toFixed(1) + ' ' + (602 + 24 * open).toFixed(1) + ')');
      op(e.doorwrap, 1 - ghost * .85);
      all.part.forEach(function (n, i) {
        var q = PARTS[i];
        tr(n, 'translate(' + (870 + q.x + q.dx * open).toFixed(1) + ' ' + (602 + q.dy * open).toFixed(1) + ') rotate(' + (q.hub ? N * 200 * (i % 2 ? 1 : -1) : 0).toFixed(1) + ')');
      });

      // D : phares, porte, route. La distance est l'intégrale de la vitesse, donc roues et décor sont cohérents
      var t = s.drive, run = 5200 * (t < 1 ? t * t / 2 : t - .5), v = clamp(t);
      op(e.beam, seg(D, .03, .1) * .8); op(e.lamp1, seg(D, .02, .08)); op(e.tail, seg(D, .02, .08));
      tr(e.door, 'translate(0 ' + (-350 * seg(D, .12, .34)).toFixed(1) + ')');
      tr(e.garage, 'translate(' + (-run).toFixed(1) + ' 0)');
      tr(e.doorwrap, 'translate(' + (-run).toFixed(1) + ' 0)');
      op(e.veil, 1 - seg(D, .12, .34));
      e.door.style.display = D >= .34 ? 'none' : '';
      tr(e.far, 'translate(' + (-(run * .08) % 1200).toFixed(1) + ' 0)');
      tr(e.mid, 'translate(' + (-(run * .45) % 700).toFixed(1) + ' 0)');
      tr(e.dash, 'translate(' + (-run % 240).toFixed(1) + ' 0)');
      tr(e.lines, 'translate(' + (-(run * 1.4) % 1600).toFixed(1) + ' 0)');
      op(e.lines, seg(v, .35, 1));
      all.wheel.forEach(function (n) { tr(n, 'rotate(' + (run / 66 * 57.3 % 360).toFixed(1) + ')'); });
      tr(e.car, 'translate(' + (60 * v * v).toFixed(1) + ' 0)');
    }
    resize();
    return { render: render, resize: resize };
  }
  return { create: create };
})();
