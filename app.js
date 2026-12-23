(function () {
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = matchMedia('(max-width: 60rem)');

  /* header and menu */
  var bar = $('.bar'), nav = $('#nav'), menu = $('#menu');
  function setMenu(open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); }
  menu.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* route map: three lines leave one switch */
  var router = $('#router'), map = $('#map'), step = -1, raf = 0, token, paths;
  var colors = ['var(--blue)', 'var(--amber)', 'var(--coral)'];
  var names = [['Bot', 'Scheduled', 'Done'], ['Bot', 'ML decides', 'Human review'], ['Planner', 'Executor', 'Audit log']];

  function layout() {
    if (narrow.matches) {
      var xs = [60, 180, 300];
      return { w: 360, h: 448, sw: [180, 110], inn: 'M180 24V110', label: [196, 30, 'start'],
        d: xs.map(function (x) { return x === 180 ? 'M180 110V400' : 'M180 110L' + x + ' 190V400'; }),
        stops: xs.map(function (x) { return [[x, 230], [x, 315], [x, 400]]; }), text: function (p) { return [p[0], p[1] + 34, 'middle']; } };
    }
    var ys = [70, 200, 330];
    return { w: 1100, h: 390, sw: [250, 200], inn: 'M40 200H250', label: [40, 170, 'start'],
      d: ys.map(function (y) { return y === 200 ? 'M250 200H1040' : 'M250 200L380 ' + y + 'H1040'; }),
      stops: ys.map(function (y) { return [[500, y], [760, y], [1020, y]]; }), text: function (p) { return [p[0], p[1] - 24, 'middle']; } };
  }

  function draw() {
    var L = layout();
    var svg = '<svg viewBox="0 0 ' + L.w + ' ' + L.h + '"><path class="track" d="' + L.inn + '"/>';
    L.d.forEach(function (d) { svg += '<path class="track" d="' + d + '"/>'; });
    L.d.forEach(function (d, i) { svg += '<path class="live" pathLength="1" style="stroke:' + colors[i] + '" d="' + d + '"/>'; });
    L.stops.forEach(function (line, i) {
      svg += '<g class="line" style="--c:' + colors[i] + '">';
      line.forEach(function (p, j) {
        var t = L.text(p);
        svg += '<circle class="stop" cx="' + p[0] + '" cy="' + p[1] + '" r="11"/><text x="' + t[0] + '" y="' + t[1] + '" text-anchor="' + t[2] + '">' + names[i][j] + '</text>';
      });
      svg += '</g>';
    });
    svg += '<text x="' + L.label[0] + '" y="' + L.label[1] + '" text-anchor="' + L.label[2] + '">Your process</text>';
    svg += '<circle class="switch" cx="' + L.sw[0] + '" cy="' + L.sw[1] + '" r="24"/><line class="arm" x1="' + L.sw[0] + '" y1="' + L.sw[1] + '" x2="' + (L.sw[0] + 15) + '" y2="' + L.sw[1] + '" style="transform-origin:' + L.sw[0] + 'px ' + L.sw[1] + 'px"/>';
    svg += '<circle class="token" r="13" cx="0" cy="0"/></svg>';
    map.innerHTML = svg;
    token = map.querySelector('.token');
    paths = $$('#map .live');
    var s = step; step = -1; show(s < 0 ? 0 : s);
  }

  /* the token runs in along the entry line, then out along the chosen route */
  function run(i) {
    cancelAnimationFrame(raf);
    var inn = map.querySelector('.track'), out = paths[i];
    var a = inn.getTotalLength(), b = out.getTotalLength();
    function place(k) {
      var s = k * (a + b), p = s < a ? inn.getPointAtLength(s) : out.getPointAtLength(s - a);
      token.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
    }
    if (still.matches) return place(1);
    var t0 = performance.now();
    (function frame(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / 1400));
      place(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(frame);
    })(t0);
  }

  function show(i) {
    if (i === step) return;
    step = i;
    router.dataset.step = i;
    paths.forEach(function (p, j) { p.classList.toggle('on', j === i); });
    $$('#map .line').forEach(function (g, j) { g.classList.toggle('lit', j === i); });
    var angle = narrow.matches ? [130, 90, 50][i] : [-45, 0, 45][i];
    map.querySelector('.arm').style.transform = 'rotate(' + angle + 'deg)';
    $$('.switches button').forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
    $$('[data-case]').forEach(function (c, j) { c.classList.toggle('on', j === i); });
    run(i);
  }

  /* pin only when the screen is tall enough to hold the whole map */
  function pinnable() { return !still.matches && innerHeight >= (narrow.matches ? 700 : 540); }
  function progress() {
    var r = router.getBoundingClientRect(), span = r.height - (innerHeight - 72);
    return Math.min(1, Math.max(0, (72 - r.top) / span));
  }
  function onScroll() {
    bar.classList.toggle('solid', scrollY > 8);
    if (router.classList.contains('on')) show(Math.min(2, Math.floor(progress() * 3)));
  }
  $$('.switches button').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.dataset.go;
      if (!router.classList.contains('on')) return show(i);
      var span = router.offsetHeight - (innerHeight - 72);
      scrollTo({ top: router.offsetTop - 72 + span * (i + .5) / 3 });
    });
  });
  function setup() { router.classList.toggle('on', pinnable()); draw(); onScroll(); }
  addEventListener('scroll', onScroll, { passive: true });
  narrow.addEventListener('change', setup);
  still.addEventListener('change', setup);
  addEventListener('resize', function () { if (router.classList.contains('on') !== pinnable()) setup(); });
  setup();

  /* work filter */
  var filters = $('#filters');
  filters.hidden = false;
  filters.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('#filters button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    $$('.work li').forEach(function (li) { li.hidden = b.dataset.f !== 'all' && li.dataset.a !== b.dataset.f; });
  });

  /* brief form */
  var form = $('#brief'), msg = $('#msg'), need = ['type', 'details', 'name', 'email'];
  need.forEach(function (n) { form.elements[n].addEventListener('input', function () { this.classList.remove('invalid'); }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    if (d.get('website')) return;
    var bad = need.filter(function (n) { return !String(d.get(n) || '').trim(); });
    var em = String(d.get('email') || '').trim();
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) bad.push('email');
    need.forEach(function (n) { form.elements[n].classList.toggle('invalid', bad.indexOf(n) > -1); });
    if (bad.length) {
      msg.className = 'err';
      msg.textContent = 'Please check the highlighted fields.';
      form.elements[bad[0]].focus();
      return;
    }
    var body = ['Type: ' + d.get('type'), 'Timeline: ' + d.get('timeline'), 'Budget: ' + d.get('budget'), 'Name: ' + d.get('name'), 'Email: ' + em, 'Company: ' + (d.get('company') || '-'), 'Time zone: ' + (d.get('zone') || '-'), '', 'Process:', d.get('details')].join('\n');
    msg.className = '';
    msg.textContent = 'Opening your email app. If nothing happens, email k3foru@gmail.com.';
    location.href = 'mailto:k3foru@gmail.com?subject=' + encodeURIComponent('Project brief from ' + d.get('name')) + '&body=' + encodeURIComponent(body);
  });
})();
