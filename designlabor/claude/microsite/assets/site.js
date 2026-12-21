/* EduKSX-Microsite (Claude-Designlabor, #247): Scroll- und Mausbewegung, Modulbühne, Filter, Demo. Ohne Bibliotheken. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  if (!root) return;
  var hero = document.getElementById('top');
  var chaps = [].slice.call(document.querySelectorAll('[data-ch]'));
  var tiles = [].slice.call(document.querySelectorAll('.tile'));
  var dots = [].slice.call(document.querySelectorAll('.dot'));
  var label = document.getElementById('stageLabel');
  var labels = ['01 · Grundlagen', '02 · Schulische Stammdaten', '03 · Dienste für Mitarbeitende', '04 · Planung und Abläufe', '05 · Zugänge', '06 · Projekte in Arbeit'];
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var active = -1, raf = 0;

  function setActive(a) {
    if (a === active) return;
    active = a;
    tiles.forEach(function (t) { t.classList.toggle('on', Number(t.dataset.g) === a); });
    dots.forEach(function (d) { d.classList.toggle('on', Number(d.dataset.i) === a); });
    chaps.forEach(function (c) { c.classList.toggle('on', Number(c.dataset.ch) === a); });
    if (label) label.textContent = labels[a];
  }

  function update() {
    raf = 0;
    var vh = window.innerHeight || 800, still = rm.matches, p = 0;
    if (hero && !still) {
      var h = hero.getBoundingClientRect();
      p = Math.min(1, Math.max(0, -h.top / (h.height * 0.75)));
    }
    root.style.setProperty('--p', p.toFixed(3));
    var rr = root.getBoundingClientRect();
    var g = Math.min(1, Math.max(0, -rr.top / Math.max(1, rr.height - vh)));
    root.style.setProperty('--g', g.toFixed(4));
    root.style.setProperty('--r', still ? '0' : g.toFixed(4));
    if (chaps.length) {
      var a = 0;
      chaps.forEach(function (el, i) { if (el.getBoundingClientRect().top < vh * 0.5) a = i; });
      setActive(a);
    }
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pointermove', function (e) {
    if (rm.matches) return;
    root.style.setProperty('--mx', (e.clientX / window.innerWidth * 2 - 1).toFixed(3));
    root.style.setProperty('--my', (e.clientY / window.innerHeight * 2 - 1).toFixed(3));
  }, { passive: true });
  function onRm() {
    if (rm.matches) { root.style.setProperty('--mx', '0'); root.style.setProperty('--my', '0'); }
    update();
  }
  if (rm.addEventListener) rm.addEventListener('change', onRm);

  // Karten, die sich zur Maus neigen
  [].forEach.call(document.querySelectorAll('.tiltcard'), function (el) {
    el.addEventListener('pointermove', function (e) {
      if (rm.matches) return;
      var b = el.getBoundingClientRect();
      el.style.setProperty('--tx', ((e.clientX - b.left) / b.width - 0.5).toFixed(3));
      el.style.setProperty('--ty', ((e.clientY - b.top) / b.height - 0.5).toFixed(3));
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--tx', '0'); el.style.setProperty('--ty', '0'); });
  });

  // Modulseite: Filter nach Bereich und Stand
  var grid = document.getElementById('mgrid');
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll('.mcard'));
    var count = document.getElementById('mcount');
    var fg = 'alle', fs = 'alle';
    var apply = function () {
      var n = 0;
      cards.forEach(function (c) {
        var show = (fg === 'alle' || c.dataset.group === fg) && (fs === 'alle' || c.dataset.status === fs);
        c.hidden = !show;
        if (show) n++;
      });
      if (count) count.textContent = n === 1 ? '1 Modul' : n + ' Module';
    };
    var bind = function (attr, set) {
      var btns = [].slice.call(document.querySelectorAll('[' + attr + ']'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          set(b.getAttribute(attr));
          apply();
        });
      });
    };
    bind('data-filter-group', function (v) { fg = v; });
    bind('data-filter-status', function (v) { fs = v; });
    apply();
  }

  // Glossary-Demo: Begriffe wechseln (nur ohne reduzierte Bewegung)
  var typed = document.querySelector('.typed');
  if (typed) {
    var words = typed.dataset.words.split('|');
    var items = [].slice.call(document.querySelectorAll('.demo-item'));
    var k = 0;
    setInterval(function () {
      if (rm.matches) return;
      k = (k + 1) % words.length;
      typed.textContent = words[k];
      items.forEach(function (it, i) { it.classList.toggle('on', i === k); });
    }, 2600);
  }

  // Mobiles Menü mit Escape schliessen
  var mnav = document.querySelector('.mnav');
  if (mnav) document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.open) { mnav.open = false; mnav.querySelector('summary').focus(); } });

  update();
})();
