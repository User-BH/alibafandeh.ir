(function () {
  'use strict';

  var html = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var intro = null;

  /* ---------- Print / PDF ---------- */
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () { window.print(); });
  });
  window.addEventListener('beforeprint', function () { if (intro) intro.progress(1); });

  /* ---------- Sticky bar hairline ---------- */
  var topbar = document.querySelector('.topbar');
  function onScroll() { topbar.classList.toggle('is-stuck', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Project flow diagram: connector lines drawn from the real node positions ---------- */
  var flow = document.querySelector('.flow');
  var flowPaths = [];
  var NS = 'http://www.w3.org/2000/svg';
  function drawFlow() {
    if (!flow) return;
    var svg = flow.querySelector('.flow-lines');
    var core = flow.querySelector('.flow-core');
    var box = flow.getBoundingClientRect();
    var c = core.getBoundingClientRect();
    var cx = c.left + c.width / 2 - box.left, cy = c.top + c.height / 2 - box.top, r = c.width / 2 + 10;
    var vertical = getComputedStyle(flow).gridTemplateColumns.split(' ').length < 3;
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    flowPaths = [];
    flow.querySelectorAll('.node').forEach(function (n) {
      var b = n.getBoundingClientRect();
      var nx = b.left + b.width / 2 - box.left, ny = b.top + b.height / 2 - box.top;
      var x1, y1;
      if (vertical) { x1 = nx; y1 = ny < cy ? b.bottom - box.top : b.top - box.top; }
      else { y1 = ny; x1 = nx < cx ? b.right - box.left : b.left - box.left; }
      var ang = Math.atan2(y1 - cy, x1 - cx);
      var x2 = cx + r * Math.cos(ang), y2 = cy + r * Math.sin(ang);
      var into = !n.classList.contains('out');
      var a = into ? [x1, y1] : [x2, y2], z = into ? [x2, y2] : [x1, y1];
      var d = vertical
        ? 'M' + a[0] + ' ' + a[1] + ' C' + a[0] + ' ' + (a[1] + z[1]) / 2 + ' ' + z[0] + ' ' + (a[1] + z[1]) / 2 + ' ' + z[0] + ' ' + z[1]
        : 'M' + a[0] + ' ' + a[1] + ' C' + (a[0] + z[0]) / 2 + ' ' + a[1] + ' ' + (a[0] + z[0]) / 2 + ' ' + z[1] + ' ' + z[0] + ' ' + z[1];
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
      flowPaths.push(path);
    });
  }
  if (flow) {
    drawFlow();
    var flowTimer;
    window.addEventListener('resize', function () { clearTimeout(flowTimer); flowTimer = setTimeout(drawFlow, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawFlow);
  }

  /* ---------- Image viewer ---------- */
  var viewer = document.getElementById('viewer');
  var viewerImg = viewer.querySelector('img');
  var lastTrigger = null;
  document.querySelectorAll('[data-zoom]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lastTrigger = btn;
      viewerImg.src = btn.getAttribute('data-zoom');
      viewerImg.width = +btn.getAttribute('data-w');
      viewerImg.height = +btn.getAttribute('data-h');
      if (typeof viewer.showModal === 'function') viewer.showModal(); else viewer.setAttribute('open', '');
      if (window.gsap && !reduceMotion) {
        gsap.fromTo(viewerImg, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out' });
      }
    });
  });
  function closeViewer() {
    if (viewer.open) viewer.close();
  }
  viewer.querySelector('[data-close]').addEventListener('click', closeViewer);
  viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
  viewer.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus(); });

  /* ---------- Motion ---------- */
  function start() {
    if (reduceMotion || !window.gsap) return;
    var gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    html.classList.add('motion');

    var isFa = function () { return html.lang === 'fa'; };

    // Pause decorative loops outside the viewport or while the tab is hidden.
    function visibleLoop(element, timeline) {
      if (!element) return timeline;
      var visible = true;
      function sync() { timeline.paused(!visible || document.hidden); }
      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting; sync();
        });
        observer.observe(element);
      }
      document.addEventListener('visibilitychange', sync);
      sync();
      return timeline;
    }
    function inView(element) {
      var rect = element.getBoundingClientRect();
      return !document.hidden && rect.bottom > 0 && rect.top < window.innerHeight;
    }

    /* Hero: one orchestrated entrance */
    var links = gsap.utils.toArray('.net .lk');
    links.forEach(function (l) {
      var len = Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value);
      l.style.strokeDasharray = len;
      l.style.strokeDashoffset = len;
    });
    var portraitImgs = gsap.utils.toArray('.p-layer img');
    gsap.set(portraitImgs, { xPercent: -50, x: 0, yPercent: 42 });

    var typeTargets = gsap.utils.toArray('[data-type]');
    var typeFull = typeTargets.map(function (el) { return el.textContent; });
    var activeType = typeTargets[0];
    var activeFull = activeType ? activeType.textContent : '';
    var role = document.querySelector('.role');
    var typer = { n: 0 };

    var name = document.querySelector('.name');
    var reveal = [document.querySelector('.now'), document.querySelector('.contact'), document.querySelector('.hero-actions')].filter(Boolean);

    intro = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: finishIntro
    });
    intro
      .from('.disc', { scale: 0.55, opacity: 0, duration: 0.9, ease: 'back.out(1.4)' }, 0)
      .from('.orbit', { opacity: 0, scale: 0.85, duration: 1, transformOrigin: '340px 370px' }, 0.2)
      .to(links, { strokeDashoffset: 0, duration: 0.8, stagger: 0.05, ease: 'power1.inOut' }, 0.35)
      .from('.net .nd', { scale: 0, transformOrigin: '50% 50%', duration: 0.45, stagger: 0.05, ease: 'back.out(2.5)' }, 0.6)
      .from('.net .tags text', { opacity: 0, y: 6, duration: 0.5, stagger: 0.08 }, 1.2)
      .to(portraitImgs, { yPercent: 0, duration: 1.1, ease: 'power4.out' }, 0.45)
      .fromTo(name,
        { clipPath: isFa() ? 'inset(-20% 0 -20% 100%)' : 'inset(-20% 100% -20% 0)' },
        { clipPath: 'inset(-20% 0% -20% 0%)', duration: 0.9, ease: 'power2.inOut', clearProps: 'clipPath' }, 0.7)
      .add(function () { role.classList.add('typing'); }, 1.45)
      .fromTo(typer, { n: 0 }, {
        n: activeFull.length, duration: Math.min(1.4, activeFull.length * 0.045), ease: 'none',
        onUpdate: function () { if (activeType) activeType.textContent = activeFull.slice(0, Math.round(typer.n)); }
      }, 1.45)
      .from(reveal, { opacity: 0, y: 14, duration: 0.6, stagger: 0.12 }, 2.0);

    if (activeType) activeType.textContent = '';

    function finishIntro() {
      typeTargets.forEach(function (el, i) { el.textContent = typeFull[i]; });
      setTimeout(function () { role.classList.remove('typing'); }, 1600);
      ambient();
    }

    /* Slow ambient motion around the portrait: the orbit turns, packets travel along links */
    var ambientStarted = false;
    function ambient() {
      if (ambientStarted) return;
      ambientStarted = true;
      visibleLoop(document.querySelector('.stage'), gsap.to('.orbit', { rotation: 360, svgOrigin: '340 370', duration: 90, ease: 'none', repeat: -1 }));
      gsap.utils.toArray('.net .pk').forEach(function (pk, i) {
        var a = pk.getAttribute('data-from').split(',').map(Number);
        var b = pk.getAttribute('data-to').split(',').map(Number);
        gsap.set(pk, { attr: { cx: a[0], cy: a[1] } });
        visibleLoop(document.querySelector('.stage'), gsap.timeline({ repeat: -1, repeatDelay: 2.5 + i * 0.9, delay: i * 1.1 }))
          .to(pk, { opacity: 1, duration: 0.2 })
          .to(pk, { attr: { cx: b[0], cy: b[1] }, duration: 1.6, ease: 'power1.inOut' }, 0)
          .to(pk, { opacity: 0, duration: 0.25 }, 1.4);
      });
    }

    if (!window.ScrollTrigger) return;

    /* Experience: the line fills as you read down; each role lights up when reached */
    gsap.fromTo('.tl-progress', { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 70%', scrub: 0.4 }
    });
    gsap.utils.toArray('.job').forEach(function (job) {
      ScrollTrigger.create({
        trigger: job, start: 'top 72%',
        onEnter: function () { job.classList.add('is-lit'); },
        onLeaveBack: function () { job.classList.remove('is-lit'); }
      });
    });

    /* Award: medal turns in, then the ceremony photo, certificate and trophy land in turn */
    var awardTl = gsap.timeline({
      scrollTrigger: { trigger: '.award', start: 'top 62%', once: true }
    });
    awardTl
      .from('.medal', { scale: 0.4, rotation: -120, opacity: 0, duration: 0.8, ease: 'back.out(1.6)' })
      .to('.medal .shine', { xPercent: 240, duration: 0.9, ease: 'power2.inOut' }, 0.5)
      .from('.shot-photo', { y: 60, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.1)
      .from('.shot-cert', {
        xPercent: function () { return isFa() ? 35 : -35; },
        yPercent: -30, rotation: 0, opacity: 0, duration: 1, ease: 'power3.out'
      }, 0.45)
      .from('.shot-trophy', { y: 50, scale: 0.85, opacity: 0, duration: 0.8, ease: 'back.out(1.5)' }, 0.85);

    /* Project: inputs arrive, lines draw into the core, results come out; then data keeps flowing */
    if (flow) {
      var flowStarted = false;
      ScrollTrigger.create({
        trigger: flow, start: 'top 75%', once: true,
        onEnter: function () {
          if (flowStarted) return; flowStarted = true;
          drawFlow();
          var ins = flowPaths.slice(0, 3), outs = flowPaths.slice(3);
          flowPaths.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
          gsap.timeline({ onComplete: flowPackets })
            .from('.flow-in .node', { opacity: 0, y: 14, duration: 0.5, stagger: 0.12, ease: 'power2.out' })
            .to(ins, { strokeDashoffset: 0, duration: 0.6, stagger: 0.1, ease: 'power1.inOut' }, '-=0.2')
            .from('.flow-core', { scale: 0.6, opacity: 0, duration: 0.6, ease: 'back.out(1.8)' }, '-=0.3')
            .to(outs, { strokeDashoffset: 0, duration: 0.6, stagger: 0.1, ease: 'power1.inOut' }, '-=0.1')
            .from('.flow-out .node', { opacity: 0, y: 14, duration: 0.5, stagger: 0.12, ease: 'power2.out' }, '-=0.4');
        }
      });
      function flowPackets() {
        flowPaths.forEach(function (p) { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; });
        visibleLoop(flow, gsap.to('.core-ring', { rotation: 360, duration: 24, ease: 'none', repeat: -1 }));
        var svg = flow.querySelector('.flow-lines');
        function run(i) {
          if (!inView(flow)) return;
          var path = flowPaths[i]; if (!path || !path.isConnected) { path = flowPaths[i]; }
          if (!path) return;
          var dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 3.5); svg.appendChild(dot);
          var st = { t: 0 }, L = path.getTotalLength();
          gsap.to(st, { t: 1, duration: 1.1, ease: 'power1.inOut',
            onUpdate: function () { var pt = path.getPointAtLength(st.t * L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); },
            onComplete: function () { dot.remove(); } });
        }
        (function cycle() {
          [0, 1, 2].forEach(function (i, k) { gsap.delayedCall(k * 0.25, function () { run(i); }); });
          gsap.delayedCall(1.4, function () { [3, 4, 5].forEach(function (i, k) { gsap.delayedCall(k * 0.25, function () { run(i); }); }); });
          gsap.delayedCall(5, cycle);
        })();
      }
    }

    /* Insurance tool: two spreadsheets feed the matcher; checks tick, the name score counts up, files come out */
    var ins = document.querySelector('.ins-svg');
    if (ins) {
      var pct = ins.querySelector('.ins-num'), pctFa = pct && pct.getAttribute('data-fa') === '1', pctObj = { n: 0 };
      var fmtP = function (n) { n = String(Math.round(n)); return pctFa ? n.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : n; };
      var inLinks = ins.querySelectorAll('.in-link'), outLinks = ins.querySelectorAll('.out-link');
      gsap.timeline({ scrollTrigger: { trigger: ins, start: 'top 80%', once: true }, onComplete: insFlow })
        .from(ins.querySelectorAll('.in-sheet'), { x: html.dir === 'rtl' ? 36 : -36, opacity: 0, duration: 0.55, stagger: 0.15, ease: 'power3.out' })
        .from(inLinks, { opacity: 0, duration: 0.4 }, 0.35)
        .from(ins.querySelector('.ins-mid'), { opacity: 0, scale: 0.92, transformOrigin: '50% 50%', duration: 0.5, ease: 'power2.out' }, 0.45)
        .from(ins.querySelectorAll('.ins-row'), { opacity: 0, y: 6, duration: 0.35, stagger: 0.22 }, 0.8)
        .from(ins.querySelectorAll('.ins-tick'), { scale: 0, transformOrigin: '50% 50%', duration: 0.4, stagger: 0.22, ease: 'back.out(3)' }, 0.85)
        .fromTo(pctObj, { n: 0 }, { n: 92, duration: 0.9, ease: 'power2.out', onUpdate: function () { if (pct) pct.textContent = fmtP(pctObj.n); } }, 1.25)
        .from(outLinks, { opacity: 0, duration: 0.4 }, 1.9)
        .from(ins.querySelectorAll('.ins-file'), { x: html.dir === 'rtl' ? -24 : 24, opacity: 0, duration: 0.45, stagger: 0.12, ease: 'back.out(1.8)' }, 2);
      function insFlow() {
        var NS3 = 'http://www.w3.org/2000/svg';
        function travel(path, delay) {
          gsap.delayedCall(delay, function () {
            if (!inView(ins)) return;
            var dot = document.createElementNS(NS3, 'circle'); dot.setAttribute('r', 3.2); dot.setAttribute('class', 'sr-dot');
            ins.insertBefore(dot, ins.querySelector('.in-sheet'));
            var L = path.getTotalLength(), st = { t: 0 };
            gsap.to(st, { t: 1, duration: 1, ease: 'power1.inOut',
              onUpdate: function () { var pt = path.getPointAtLength(st.t * L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); },
              onComplete: function () { dot.remove(); } });
          });
        }
        (function cycle() {
          inLinks.forEach(function (pth, i) { travel(pth, i * 0.3); });
          outLinks.forEach(function (pth, i) { travel(pth, 1.1 + i * 0.25); });
          gsap.delayedCall(3.6, cycle);
        })();
      }
    }

    /* Cheque tool: cheques land on a beam; the fulcrum slides to the balance point (the maturity day) */
    var cq = document.querySelector('.cq-svg');
    if (cq) {
      var beam = cq.querySelector('.cq-beam'), ful = cq.querySelector('.cq-fulcrum'), num = cq.querySelector('.cq-num');
      var fFrom = +ful.getAttribute('data-from'), fTo = +ful.getAttribute('data-to');
      var pivot = beam.getAttribute('data-pivot');
      var target = +num.getAttribute('data-to'), faNum = num.getAttribute('data-fa') === '1';
      var fmtN = function (n) { n = String(Math.round(n)); return faNum ? n.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) : n; };
      var counter = { n: 0 };
      gsap.timeline({ scrollTrigger: { trigger: cq, start: 'top 80%', once: true } })
        .from(cq.querySelectorAll('.cq-chq'), { scaleY: 0, transformOrigin: '50% 100%', duration: 0.6, stagger: 0.12, ease: 'back.out(1.6)' })
        .fromTo(beam, { rotation: html.dir === 'rtl' ? -7 : 7, svgOrigin: pivot }, { rotation: 0, svgOrigin: pivot, duration: 1.5, ease: 'elastic.out(1, 0.45)' }, 0.75)
        .fromTo(ful, { x: fFrom }, { x: fTo, duration: 1.3, ease: 'power3.inOut' }, 0.75)
        .fromTo(counter, { n: 0 }, { n: target, duration: 1.3, ease: 'power3.inOut', onUpdate: function () { num.textContent = fmtN(counter.n); } }, 0.75)
        .from(cq.querySelector('.cq-mark'), { opacity: 0, duration: 0.4 }, 2);
    }

    /* Sales tool: two regional sheets feed one A4 report; rows fill in as stacked bars */
    var sr = document.querySelector('.sr-svg');
    if (sr) {
      var srPaths = sr.querySelectorAll('.sr-path');
      gsap.timeline({ scrollTrigger: { trigger: sr, start: 'top 80%', once: true }, onComplete: srFlow })
        .from(sr.querySelectorAll('.sr-sheet'), { x: html.dir === 'rtl' ? 40 : -40, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out' })
        .from(srPaths, { opacity: 0, duration: 0.5 }, 0.4)
        .from(sr.querySelector('.sr-page'), { opacity: 0, scale: 0.94, transformOrigin: '50% 50%', duration: 0.5, ease: 'power2.out' }, 0.5)
        .from(sr.querySelectorAll('.sr-label'), { opacity: 0, duration: 0.3, stagger: 0.08 }, 0.9)
        .from(sr.querySelectorAll('.sr-row .sr-seg'), { scaleX: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' }, 1)
        .from(sr.querySelector('.sr-badge'), { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2.5)' }, '-=0.1');
      function srFlow() {
        var NS2 = 'http://www.w3.org/2000/svg';
        (function cycle() {
          srPaths.forEach(function (path, i) {
            gsap.delayedCall(i * 0.5, function () {
              if (!inView(sr)) return;
              var dot = document.createElementNS(NS2, 'circle'); dot.setAttribute('r', 3.5); dot.setAttribute('class', 'sr-dot');
              sr.insertBefore(dot, sr.querySelector('.sr-sheet'));
              var L = path.getTotalLength(), st = { t: 0 };
              gsap.to(st, { t: 1, duration: 1.2, ease: 'power1.inOut',
                onUpdate: function () { var pt = path.getPointAtLength(st.t * L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); },
                onComplete: function () { dot.remove(); } });
            });
          });
          gsap.delayedCall(3.2, cycle);
        })();
      }
    }

    /* About: the standing photo drifts slightly slower than the page */
    gsap.fromTo('.about-figure img', { y: 36 }, {
      y: -24, ease: 'none',
      scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  // The print-only photo is hidden on screen, so lazy loading never fetches it.
  // Load it once the page is idle so printing / saving as PDF includes the photo.
  const loadPrintPhoto = () => document.querySelectorAll('img.print-photo').forEach(img => { img.loading = 'eager'; });
  window.addEventListener('load', loadPrintPhoto, { once: true });
  window.addEventListener('beforeprint', loadPrintPhoto);
})();

/* Light / dark switch: remembers the visitor's choice, otherwise follows the device setting */
(function () {
  var root = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  var colors = { light: '#F7F7F4', dark: '#1D2923' };
  var buttons = document.querySelectorAll('[data-theme-toggle]');
  function apply(t) {
    root.setAttribute('data-theme', t);
    if (meta) meta.setAttribute('content', colors[t]);
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); });
  }
  apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var follow = function (e) {
      var saved = null; try { saved = localStorage.getItem('theme'); } catch (err) {}
      if (saved !== 'light' && saved !== 'dark') apply(e.matches ? 'dark' : 'light');
    };
    if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
  }
})();

/* Accessible back-to-top control, independent of GSAP. */
(function () {
  var button = document.querySelector('[data-back-to-top]');
  if (!button) return;
  function update() { button.hidden = window.scrollY < 450; }
  window.addEventListener('scroll', update, { passive: true });
  button.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  update();
})();
