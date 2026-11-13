(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Things that never need GSAP ---------- */
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  var burger = $('#burger'), links = $('#navLinks');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // Sticky nav background (passive, cheap)
  var nav = $('#nav'), stuck = false;
  window.addEventListener('scroll', function () {
    var s = window.scrollY > 40;
    if (s !== stuck) { stuck = s; nav.classList.toggle('is-stuck', s); }
  }, { passive: true });

  // Videos only play while visible (saves battery/CPU on Android)
  if ('IntersectionObserver' in window && !reduce) {
    var vio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 });
    var rv = $('#reelVideo'); if (rv) vio.observe(rv);
    $$('video[data-lazyplay]').forEach(function (v) { vio.observe(v); });
  }

  // AI content lab: show the first 6 clips, the rest on tap (keeps phones fast)
  (function () {
    var cards = $$('#ailab .d-card'), LIMIT = 6;
    if (cards.length <= LIMIT) return;
    var extra = cards.slice(LIMIT);
    extra.forEach(function (c) { c.hidden = true; });
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-ghost more-clips';
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = 'Show ' + extra.length + ' more clips';
    btn.addEventListener('click', function () {
      extra.forEach(function (c) { c.hidden = false; c.style.opacity = 1; c.style.transform = 'none'; });
      btn.hidden = true; btn.setAttribute('aria-expanded', 'true');
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
    });
    var wrap = $('#ailab .d-row').parentNode;
    var box = document.createElement('div'); box.className = 'more-wrap'; box.appendChild(btn);
    wrap.appendChild(box);
  })();

  // Certificates: click to enlarge
  (function () {
    var open = $('#certOpen'), box = $('#certBox'), close = $('#certClose');
    if (!open || !box || !box.showModal) return;
    open.addEventListener('click', function () { box.showModal(); });
    close.addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('close', function () { open.focus(); });
  })();

  function hidePreloader() {
    var pl = $('#preloader'); if (pl) pl.style.display = 'none';
  }

  /* ---------- Graceful fallback if GSAP is missing ---------- */
  function boot(tries) {
    if (window.gsap && window.ScrollTrigger) return initMotion();
    if (tries < 40) return setTimeout(function () { boot(tries + 1); }, 100);
    root.classList.add('no-gsap');
    hidePreloader();
    $$('.reveal-words .w').forEach(function (w) { w.style.opacity = 1; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(0); });
  else boot(0);

  /* ---------- Motion ---------- */
  function initMotion() {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true }); // stops Android address-bar jumps
    gsap.defaults({ ease: 'power3.out' });

    if (reduce) { hidePreloader(); return; }

    // Split big paragraph into words (no plugin needed)
    $$('.reveal-words').forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    });

    // Hero name -> characters (no plugin needed)
    $$('.hero-type .line span').forEach(function (el) {
      var t = el.textContent;
      el.innerHTML = t.split('').map(function (ch) { return '<span class="ch" style="display:inline-block;will-change:transform">' + ch + '</span>'; }).join('');
    });

    /* 1. Cinematic opening */
    var count = { v: 0 }, plCount = $('#plCount');
    gsap.set('.hero-type .ch', { yPercent: 115, rotate: 7 });
    gsap.set('.hp-ring', { opacity: 0, scale: 0.94, transformOrigin: '50% 100%' });
    gsap.set('.hero-seal', { opacity: 0, scale: 0.5 });
    gsap.set('.hp-frame', { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set('.hp-frame img', { scale: 1.25 });
    gsap.set('.hero-copy > *', { y: 30, opacity: 0 });
    gsap.set('.nav', { yPercent: -100, opacity: 0 });
    gsap.set('.scroll-cue', { opacity: 0 });

    var intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
    intro
      .from('.pl-name span', { yPercent: 110, stagger: 0.12, duration: 0.7 })
      .to(count, { v: 100, duration: 1.1, ease: 'power1.inOut', onUpdate: function () { plCount.textContent = Math.round(count.v); } }, 0.2)
      .to('.pl-inner', { opacity: 0, y: -20, duration: 0.4 }, '>0.1')
      .to('#preloader', { yPercent: -100, duration: 0.9, ease: 'power4.inOut', onComplete: hidePreloader }, '>-0.1')
      .to('.hero-type .ch', { yPercent: 0, rotate: 0, duration: 1.1, stagger: 0.05, ease: 'power4.out' }, '-=0.4')
      .to('.hero-type .l1 .ch', { color: '#e0b13a', duration: 0.3, stagger: 0.07, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '-=0.5')
      .to('.hp-frame', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut' }, '-=1.0')
      .to('.hp-frame img', { scale: 1, duration: 1.6 }, '<')
      .to('.hp-ring', { opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out' }, '-=0.6')
      .to('.hero-seal', { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.7)' }, '-=0.5')
      .to('.hero-copy > *', { y: 0, opacity: 1, stagger: 0.1, duration: 0.8 }, '-=0.7')
      .to('.nav', { yPercent: 0, opacity: 1, duration: 0.7 }, '-=0.6')
      .to('.scroll-cue', { opacity: 1, duration: 0.6 }, '<')
      .add(function () { gsap.to('.hp-ring', { opacity: 0.5, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }); });

    /* Scroll progress + active nav link */
    gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { scrub: 0.3, start: 0, end: 'max' } });
    $$('main section[id]').forEach(function (sec) {
      var link = $('.nav-links a[data-sec="' + sec.id + '"]');
      if (!link) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (s) { if (s.isActive) { $$('.nav-links a').forEach(function (a) { a.classList.remove('is-active'); }); link.classList.add('is-active'); } }
      });
    });

    /* 2. Hero parallax: type drifts, portrait lags */
    var heroST = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero-type .l1', { xPercent: -12, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero-type .l2', { xPercent: 12, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero-portrait', { yPercent: 12, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero-copy', { y: -60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '40% top', end: 'bottom top', scrub: true } });

    /* About: scrubbed word reveal, tilt-in card, count-up stats */
    gsap.to('.reveal-words .w', {
      opacity: 1, stagger: 0.12, ease: 'none',
      scrollTrigger: { trigger: '.reveal-words', start: 'top 82%', end: 'bottom 45%', scrub: true }
    });
    gsap.from('.about-card', { y: 90, rotate: 8, opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.about-card', start: 'top 88%' } });
    $$('[data-count]').forEach(function (el) {
      var o = { v: 0 }, end = +el.dataset.count, suf = el.dataset.suffix || '';
      el.textContent = '0' + suf;
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(o, { v: end, duration: 1.4, onUpdate: function () { el.textContent = Math.round(o.v) + suf; } }); }
      });
    });
    gsap.from('.stats > div', { y: 40, opacity: 0, stagger: 0.12, duration: 0.8, scrollTrigger: { trigger: '.stats', start: 'top 88%' } });

    /* Reel: pinned, mask opens to full-bleed */
    var reelTL = gsap.timeline({
      scrollTrigger: { trigger: '#reel', start: 'top top', end: '+=100%', pin: '.reel-pin', scrub: true, anticipatePin: 1 }
    });
    reelTL
      .fromTo('.reel-media', { clipPath: window.innerWidth < 900 ? 'inset(10% 8% round 22px)' : 'inset(14% 30% round 28px)' }, { clipPath: 'inset(0% 0% round 0px)', ease: 'none', duration: 1 }, 0)
      .fromTo('.reel-media video', { scale: 1.2 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .fromTo('.reel-text', { y: 80, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', duration: 0.6 }, 0.4);

    /* Section headings */
    $$('.h2, .contact-title, .eyebrow').forEach(function (el) {
      if (el.closest('.hero') || (el.closest('.about') && el.classList.contains('eyebrow'))) return;
      gsap.from(el, { y: 50, opacity: 0, duration: 1, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    /* 3. Responsive scenes */
    var mm = gsap.matchMedia();

    // Desktop: services scroll sideways while pinned
    mm.add('(min-width: 901px)', function () {
      var track = $('.svc-track'), vp = $('.svc-viewport');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 40); };
      gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: vp, start: 'center center', end: function () { return '+=' + dist(); }, pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true }
      });

      // AFK: sticky visuals swap as chapters pass
      var imgs = $$('.afk-img');
      $$('.chap').forEach(function (chap) {
        var i = +chap.dataset.i;
        ScrollTrigger.create({
          trigger: chap, start: 'top 55%', end: 'bottom 55%',
          onToggle: function (s) { if (s.isActive) imgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); }); }
        });
        gsap.from(chap.children, { y: 40, opacity: 0, stagger: 0.1, duration: 0.8, scrollTrigger: { trigger: chap, start: 'top 70%' } });
      });
    });

    // Mobile: simple, cheap reveals (no pinning of long sections)
    mm.add('(max-width: 900px)', function () {
      gsap.from('.svc', { y: 50, opacity: 0, duration: 0.8, stagger: 0.12, scrollTrigger: { trigger: '.svc-track', start: 'top 85%' } });
      $$('.chap').forEach(function (chap) {
        gsap.from(chap.children, { y: 36, opacity: 0, stagger: 0.08, duration: 0.7, scrollTrigger: { trigger: chap, start: 'top 85%' } });
      });
    });

    ScrollTrigger.batch('.reel-grid li', {
      start: 'top 92%', once: true,
      onEnter: function (b) { gsap.from(b, { y: 70, opacity: 0, stagger: 0.12, duration: 0.8, overwrite: true }); }
    });

    ScrollTrigger.batch('.proof-card', {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.from(b, { y: 60, opacity: 0, stagger: 0.12, duration: 0.8, overwrite: true }); }
    });

    ScrollTrigger.batch('.brand', {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.from(b, { y: 60, opacity: 0, stagger: 0.12, duration: 0.8, overwrite: true }); }
    });

    ScrollTrigger.batch('.d-card, .chips2 li', {
      start: 'top 92%', once: true,
      onEnter: function (b) { gsap.from(b, { y: 50, opacity: 0, stagger: 0.08, duration: 0.7, overwrite: true }); }
    });

    /* Experience timeline draws itself */
    gsap.from('.tl-line', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 70%', scrub: true } });
    $$('.tl-item').forEach(function (it) {
      gsap.from(it, { x: 40, opacity: 0, duration: 0.9, scrollTrigger: { trigger: it, start: 'top 85%' } });
    });

    /* Certificates, why-hire, more-work */
    gsap.from('.cert-list li', { x: -40, opacity: 0, stagger: 0.1, duration: 0.7, scrollTrigger: { trigger: '.cert-list', start: 'top 85%' } });
    gsap.from('.certs-fig img', { y: 80, rotate: -3, opacity: 0, duration: 1.1, scrollTrigger: { trigger: '.certs-fig', start: 'top 85%' } });
    gsap.to('.certs-fig img', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.certs', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.why-list li', { y: 30, opacity: 0, scale: 0.92, stagger: 0.07, duration: 0.6, scrollTrigger: { trigger: '.why-list', start: 'top 88%' } });
    ScrollTrigger.batch('.more-card', {
      start: 'top 92%', once: true,
      onEnter: function (b) { gsap.from(b, { y: 40, opacity: 0, stagger: 0.08, duration: 0.7, overwrite: true }); }
    });


    /* Extras: hero particles, magnetic buttons, card tilt, contact light sweep */
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var bg = $('.hero-bg');
    if (bg) {
      var n = window.innerWidth < 900 ? 8 : 16;
      for (var i = 0; i < n; i++) {
        var d = document.createElement('span'); d.className = 'fx'; d.setAttribute('aria-hidden', 'true');
        d.style.left = (Math.random() * 100) + '%';
        d.style.setProperty('--d', (9 + Math.random() * 9).toFixed(1) + 's');
        d.style.setProperty('--dl', (-Math.random() * 12).toFixed(1) + 's');
        d.style.setProperty('--x', (Math.random() * 80 - 40).toFixed(0) + 'px');
        var sz = (2 + Math.random() * 2.5).toFixed(1) + 'px'; d.style.width = d.style.height = sz;
        bg.appendChild(d);
      }
    }
    ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom top',
      onToggle: function (s) { $('#hero').classList.toggle('fx-off', !s.isActive); } });

    if (fine) {
      $$('.btn').forEach(function (b) {
        var qx = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3.out' });
        var qy = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3.out' });
        b.addEventListener('pointermove', function (e) {
          var r = b.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.28);
          qy((e.clientY - (r.top + r.height / 2)) * 0.28);
        });
        b.addEventListener('pointerleave', function () { qx(0); qy(0); });
      });
      $$('.svc').forEach(function (c) {
        c.addEventListener('pointermove', function (e) {
          var r = c.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
          gsap.to(c, { rotateY: px * 10, rotateX: -py * 10, transformPerspective: 800, duration: 0.4, overwrite: 'auto' });
        });
        c.addEventListener('pointerleave', function () { gsap.to(c, { rotateX: 0, rotateY: 0, duration: 0.6 }); });
      });
    }

    var ct = $('.contact');
    if (ct) {
      var sw = document.createElement('div'); sw.className = 'sweep'; sw.setAttribute('aria-hidden', 'true'); ct.insertBefore(sw, ct.firstChild);
      var em = $('.contact-title em');
      ScrollTrigger.create({ trigger: ct, start: 'top 60%', once: true, onEnter: function () {
        gsap.fromTo(sw, { x: 0, opacity: 0 }, { x: window.innerWidth * 1.9, opacity: 1, duration: 2.2, ease: 'power2.inOut', onComplete: function () { sw.style.opacity = 0; } });
        if (em) gsap.fromTo(em, { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 2.4, ease: 'power2.inOut', delay: 0.2 });
      } });
    }

    // Fonts/images change heights: refresh once everything is loaded
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
