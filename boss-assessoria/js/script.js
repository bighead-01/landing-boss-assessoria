/* =========================================================
   Boss Assessoria – roteiro da página
   1. Base: vídeo, topo, perguntas, medição.
      Funciona mesmo se o GSAP não carregar.
   2. Cinema: carregamento, abertura e cenas ao rolar (GSAP).
   ========================================================= */
(function () {
  'use strict';

  /* Medição (opcional): cole os códigos entre as aspas. Vazio = nada é medido. */
  var CONFIG = { metaPixelId: '', googleTagId: '' };

  var d = document;
  var h = d.documentElement;
  window.__bossReady = true;

  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia(q); };
  var calm = mq('(prefers-reduced-motion: reduce)').matches;
  var finePointer = mq('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap;

  d.addEventListener('touchstart', function () {}, { passive: true });

  /* ================= 1. BASE ================= */

  var hero = $('.hero');
  var video = $('.hero__video');
  var mqDesktop = mq('(min-width: 600px)');
  var heroOnScreen = true;

  function play() { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
  function setVideo() {
    if (!video || calm || (navigator.connection || {}).saveData) return;
    var src = video.getAttribute(mqDesktop.matches ? 'data-src-desktop' : 'data-src-mobile');
    if (video.getAttribute('data-current') === src) return;
    hero.classList.remove('video-on');
    video.setAttribute('data-current', src);
    video.src = src;
    if (heroOnScreen) play();
  }
  if (video) {
    video.addEventListener('playing', function () { hero.classList.add('video-on'); });
    mqDesktop.addEventListener('change', setVideo);
    new IntersectionObserver(function (e) {
      heroOnScreen = e[0].isIntersecting;
      if (video.getAttribute('data-current')) { if (heroOnScreen) play(); else video.pause(); }
    }).observe(hero);
  }

  var bar = $('.topbar');
  function onScroll() { bar.classList.toggle('is-scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Perguntas: abrem com mola e nunca ignoram um clique */
  $$('.faq__item').forEach(function (item) {
    var summary = $('summary', item), answer = $('.faq__answer', item), anim = null;
    summary.addEventListener('click', function (e) {
      if (calm || !answer.animate) return;
      e.preventDefault();
      var closing = item.open && !item.classList.contains('is-closing');
      var from = item.open ? answer.getBoundingClientRect().height : 0;
      if (anim) { anim.onfinish = null; anim.cancel(); }
      if (!closing) { item.classList.remove('is-closing'); item.open = true; }
      else item.classList.add('is-closing');
      var to = closing ? 0 : answer.offsetHeight;
      anim = answer.animate(
        [{ height: from + 'px' }, { height: to + 'px' }],
        { duration: closing ? 220 : 420, easing: closing ? 'ease-out' : 'cubic-bezier(.34,1.4,.64,1)' }
      );
      anim.onfinish = function () {
        anim = null;
        if (closing) { item.open = false; item.classList.remove('is-closing'); }
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      };
    });
  });

  /* Fluxo: desenha as linhas entre as peças e a logo. Funciona mesmo sem animação. */
  var flux = { root: $('.flux'), lanes: [], down: false };
  (function () {
    var root = flux.root, svg = $('.flux__lines'), logo = $('.flux__logo'), grad = $('#flux-g');
    var NS = 'http://www.w3.org/2000/svg';
    $$('.flux__chips li').forEach(function (el) {
      var path = d.createElementNS(NS, 'path');
      path.setAttribute('pathLength', 1);
      svg.appendChild(path);
      flux.lanes.push({ el: el, path: path, out: !!el.closest('.flux__stage--out') });
    });
    /* posição sem contar os transforms da entrada */
    function place(el) {
      var x = el.offsetWidth / 2, y = el.offsetHeight / 2;
      for (var n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return { x: x, y: y };
    }
    flux.draw = function () {
      var c = place(logo), first = place(flux.lanes[0].el), top = Infinity;
      if (!root.offsetWidth) return;
      flux.core = c;
      flux.down = first.y < c.y - logo.offsetHeight / 2;
      flux.lanes.forEach(function (l) { l.p = place(l.el); l.r = l.el.offsetWidth / 2; if (l.out) top = Math.min(top, l.p.y - l.r - 8); });
      flux.lanes.forEach(function (l) {
        var p = l.p, m;
        if (flux.down) {
          /* a segunda fileira é alcançada pelo vão entre as peças da primeira */
          m = (c.y + top) / 2;
          l.d = l.out ? 'M' + [c.x, c.y] + 'C' + [c.x, m, p.x, m, p.x, top] + 'L' + [p.x, p.y]
            : 'M' + [p.x, p.y] + 'C' + [p.x, (p.y + c.y) / 2 + 20, c.x, (p.y + c.y) / 2, c.x, c.y];
        } else {
          m = (p.x + c.x) / 2;
          l.d = l.out ? 'M' + [c.x, c.y] + 'C' + [m, c.y, m, p.y, p.x, p.y] : 'M' + [p.x, p.y] + 'C' + [m, p.y, m, c.y, c.x, c.y];
        }
        l.path.setAttribute('d', l.d);
      });
      var last = flux.lanes[flux.lanes.length - 1].p;
      [['x1', flux.down ? 0 : first.x], ['y1', flux.down ? first.y : 0], ['x2', flux.down ? 0 : last.x], ['y2', flux.down ? last.y : 0]].forEach(function (a) { grad.setAttribute(a[0], a[1]); });
      if (flux.onDraw) flux.onDraw();
    };
    flux.draw();
    if (window.ResizeObserver) new ResizeObserver(flux.draw).observe(root);
    else window.addEventListener('resize', flux.draw);
  })();

  /* Medição e cookies */
  var tagsLoaded = false;
  function loadTags() {
    if (tagsLoaded) return;
    tagsLoaded = true;
    if (CONFIG.googleTagId) {
      var s = d.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.googleTagId);
      d.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.googleTagId);
    }
    if (CONFIG.metaPixelId) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', CONFIG.metaPixelId);
      window.fbq('track', 'PageView');
    }
  }
  if (CONFIG.metaPixelId || CONFIG.googleTagId) {
    var banner = $('#cookie'), consent = null;
    try { consent = localStorage.getItem('boss_cookies'); } catch (e) {}
    if (consent === 'aceitar') loadTags();
    else if (!consent && banner) {
      banner.hidden = false;
      banner.addEventListener('click', function (e) {
        var b = e.target.closest('[data-consent]');
        if (!b) return;
        try { localStorage.setItem('boss_cookies', b.getAttribute('data-consent')); } catch (err) {}
        banner.hidden = true;
        if (b.getAttribute('data-consent') === 'aceitar') loadTags();
      });
    }
  }
  d.addEventListener('click', function (e) {
    if (!tagsLoaded || !e.target.closest('a[href^="https://wa.me/"]')) return;
    if (window.gtag) window.gtag('event', 'generate_lead', { method: 'whatsapp' });
    if (window.fbq) window.fbq('track', 'Contact');
  });

  /* ================= 2. CINEMA ================= */

  if (calm || !G || !window.ScrollTrigger) {
    h.classList.remove('loading');
    setVideo();
    return;
  }

  var ST = window.ScrollTrigger;
  var Split = window.SplitText;
  var Morph = window.MorphSVGPlugin;
  G.registerPlugin.apply(G, [ST, Split, Morph].filter(Boolean));
  G.defaults({ ease: 'power3.out', duration: 0.8 });

  var WIDE = '(min-width: 900px) and (min-height: 560px)';
  var COMPACT = '(max-width: 899px), (max-height: 559px)';
  var lerp = G.utils.interpolate;
  var clamp01 = G.utils.clamp(0, 1);
  var once = function (trigger, start) { return { trigger: trigger, start: start || 'top 82%', once: true }; };
  function split(el, type) {
    if (!Split) return { words: [el], chars: [el] };
    var chars = type === 'chars';
    return Split.create(el, { type: chars ? 'words,chars' : 'words', aria: chars || /^H/.test(el.tagName) ? 'auto' : 'none' });
  }

  /* ---------- Brilho: partículas tiradas da própria logo ----------
     draw(p): p = 0 espalhado, p = 1 formando a logo; burst empurra tudo para fora. */
  function Glitter(canvas, img, count) {
    var W = 216, H = 152, s = d.createElement('canvas');
    s.width = W; s.height = H;
    var sx = s.getContext('2d', { willReadFrequently: true });
    sx.drawImage(img, 0, 0, W, H);
    var data = sx.getImageData(0, 0, W, H).data, spots = [];   // falha em file://, quem chama trata
    for (var i = 0; i < W * H; i++) if (data[i * 4 + 3] > 150) spots.push(i);
    G.utils.shuffle(spots);
    var up = function (v) { return Math.min(255, v * 1.25 + 30) | 0; };
    this.list = spots.slice(0, count).map(function (n) {
      var a = Math.random() * 6.283, o = n * 4;
      return {
        x: (n % W) / W - 0.5, y: (Math.floor(n / W) / H - 0.5) * H / W,
        a: a, r: 0.35 + Math.random() * 1.1, wait: Math.random() * 0.45, k: Math.random() * 6.283,
        size: Math.random() < 0.06 ? 2.6 : 0.8 + Math.random() * 0.9,
        color: Math.random() < 0.1 ? '#FF5A3C' : Math.random() < 0.18 ? '#FFD98E' : 'rgb(' + up(data[o]) + ',' + up(data[o + 1]) + ',' + up(data[o + 2]) + ')'
      };
    });
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.size();
  }
  Glitter.prototype.size = function () {
    var q = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = this.c.offsetWidth; this.h = this.c.offsetHeight;
    this.c.width = this.w * q; this.c.height = this.h * q;
    this.x.setTransform(q, 0, 0, q, 0, 0);
  };
  Glitter.prototype.draw = function (p, box, burst, t) {
    var x = this.x, spread = Math.max(this.w, this.h) * 0.75;
    x.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.list.length; i++) {
      var g = this.list[i];
      var e = clamp01((p - g.wait) / 0.55);
      e = 1 - Math.pow(1 - e, 3);
      var ang = g.a + (1 - e) * 2.4, far = (1 - e) * g.r * spread + burst * g.r * spread;
      var px = box.x + g.x * box.w * e + Math.cos(ang) * far;
      var py = box.y + g.y * box.w * e + Math.sin(ang) * far;
      x.globalAlpha = (0.45 + 0.55 * Math.abs(Math.sin(t * 3 + g.k))) * (0.25 + 0.75 * e) * (1 - burst);
      x.fillStyle = g.color;
      x.fillRect(px, py, g.size, g.size);
    }
    x.globalAlpha = 1;
  };

  /* ---------- Carregamento ----------
     O brilho gira e se junta na logo > um reflexo passa por ela > a logo voa
     para o topo enquanto a tela se abre em círculo a partir dela. */
  var pre = $('#preloader');
  function preload(ready, open) {
    if (!h.classList.contains('loading')) { open(false); return; }
    var logo = $('.pre__logo'), img = $('img', logo), veil = $('.pre__veil'), home = $('.topbar .brand img');
    var state = { p: 0, burst: 0 }, dust = null, leaving = false, formed = false, isReady = false;
    var meter = window.__meter;
    var box = { x: innerWidth / 2, y: innerHeight / 2, w: logo.offsetWidth };
    var paint = function (t) { if (dust) dust.draw(state.p, box, state.burst, t); };
    G.ticker.add(paint);

    function finish() {
      open(true);
      G.ticker.remove(paint);
      h.classList.remove('loading');
      if (pre) pre.remove();
      pre = null;
    }
    function leave() {
      if (leaving) return;
      leaving = true;
      meter.fill();
      intro.kill();
      G.set(logo, { opacity: 1 });
      pre.classList.add('is-opening');
      var from = logo.getBoundingClientRect(), to = home.getBoundingClientRect();
      var reach = Math.hypot(innerWidth, innerHeight) / 2 + 80;
      G.timeline({ onComplete: finish })
        .to(state, { burst: 1, duration: 0.8, ease: 'power2.out' }, 0)
        .to('.pre__meter', { opacity: 0, y: 16, duration: 0.25, ease: 'power2.in' }, 0)
        .fromTo(veil, { '--iris': '0px' }, { '--iris': reach + 'px', duration: 0.95, ease: 'power3.inOut' }, 0)
        .fromTo('.pre__ring', { scale: 0.1, opacity: 1 }, { scale: reach / 100, duration: 0.95, ease: 'power3.inOut' }, 0)
        .to('.pre__ring', { opacity: 0, duration: 0.3 }, 0.6)
        .to(logo, {
          x: to.left + to.width / 2 - from.left - from.width / 2,
          y: to.top + to.height / 2 - from.top - from.height / 2,
          scale: to.width / from.width, duration: 0.95, ease: 'power3.inOut'
        }, 0)
        .add(function () { open(true); }, 0.3);
      setTimeout(function () { if (pre) finish(); }, 1100);
    }
    function maybe() { if (formed && isReady) leave(); }

    var intro = G.timeline({ onComplete: function () { formed = true; maybe(); } });
    var begin = function () {
      if (leaving) return;
      G.to('.pre__spark', { scale: 0, duration: 0.4, overwrite: true });
      $('.pre__spark').style.animation = 'none';
      try { dust = new Glitter($('.pre__dust'), img, innerWidth < 700 ? 1500 : 3200); } catch (e) { dust = null; }
      if (dust) {
        intro.to(state, { p: 1, duration: 1.15, ease: 'power1.inOut' }, 0)
          .to(logo, { opacity: 1, duration: 0.25, ease: 'none' }, 0.95);
      } else {
        intro.fromTo(logo, { opacity: 0, scale: 1.7, filter: 'blur(18px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1 }, 0);
      }
      intro.fromTo('.pre__glint', { '--glint': '-100%' }, { '--glint': '100%', duration: 0.5, ease: 'power1.inOut' }, 1.05);
    };
    if (img.complete && img.naturalWidth) begin();
    else { img.addEventListener('load', begin); img.addEventListener('error', function () { formed = true; maybe(); }); }

    /* só sai depois de o 100 ficar um instante na tela */
    ready.then(function () { meter.hit('cenas'); return meter.done; }).then(function () { setTimeout(function () { isReady = true; maybe(); }, 220); });
    meter.done.then(function () { G.fromTo('.pre__num', { scale: 1.25, color: '#FFF1CF' }, { scale: 1, color: '#E3B45C', duration: 0.4, ease: 'back.out(2)' }); });
    /* nunca segura a pessoa: em 1,6 s o contador corre até 100 e, em 2,1 s, a saída começa, pronta ou não */
    var left = Math.max(0, 1600 - performance.now());
    setTimeout(meter.rush, left);
    setTimeout(leave, left + 500);
  }

  /* ---------- Cena 1: abertura ---------- */
  var opening;
  function buildOpening() {
    var chars = split($('.hero__title'), 'chars').chars;
    opening = G.timeline({ paused: true })
      .from('.hero__media picture, .hero__video', { scale: 1.3, duration: 2, ease: 'power2.out' }, 0)
      .from(chars, { yPercent: 120, rotationX: -100, rotation: function () { return G.utils.random(-14, 14); }, autoAlpha: 0, transformOrigin: '50% 100%', duration: 0.9, ease: 'back.out(1.8)', stagger: 0.016 }, 0.1)
      .from('.hero .eyebrow', { x: -40, autoAlpha: 0 }, 0.3)
      .from('.topbar .brand__name', { y: -40, autoAlpha: 0, stagger: 0.1 }, 0.45)
      .from('.hero__lead', { y: 34, autoAlpha: 0 }, 0.75)
      .from('.hero .cta', { y: 60, scale: 0.7, autoAlpha: 0, duration: 1.2, ease: 'elastic.out(1, 0.6)' }, 0.9);
  }

  /* ---------- Cenas ao rolar (na ordem da página) ---------- */
  function scenes() {
    var mm = G.matchMedia();
    G.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

    /* Abertura: a imagem recua e vira um quadro de cinema */
    mm.add(WIDE, function () {
      G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: '+=75%', pin: true, scrub: 0.6, refreshPriority: 3 } })
        .fromTo('.hero__frame', { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(12% 9% 12% 9% round 28px)', duration: 1 }, 0)
        .fromTo('.hero__media', { scale: 1, xPercent: 0, yPercent: 0, transformOrigin: '50% 0%' }, { scale: 1.24, xPercent: -15, yPercent: 7, duration: 1 }, 0)
        .fromTo('.hero__title', { x: 0 }, { x: function () { return -innerWidth * 0.3; }, duration: 0.7 }, 0)
        .fromTo('.hero__foot', { y: 0 }, { y: 160, duration: 0.6 }, 0)
        .fromTo('.hero__content', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.45 }, 0.12)
        .fromTo('.hero__shade', { opacity: 1 }, { opacity: 0.25, duration: 0.7 }, 0.3);
    });
    mm.add(COMPACT, function () {
      var out = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
      G.fromTo('.hero__media', { yPercent: 0, scale: 1 }, { yPercent: 20, scale: 1.12, ease: 'none', scrollTrigger: out });
      G.fromTo('.hero__title', { xPercent: 0, rotation: 0 }, { xPercent: -16, rotation: -4, ease: 'none', scrollTrigger: out });
      G.fromTo('.hero__sparks', { yPercent: 0 }, { yPercent: -35, ease: 'none', scrollTrigger: out });
    });

    /* Faixa: acelera e inclina com a velocidade da rolagem */
    var loop = G.to('.marquee__track', { x: function () { return -($('.marquee__track').scrollWidth + 28.8) / 2; }, duration: 24, ease: 'none', repeat: -1 });
    var skew = G.quickTo('.marquee__track', 'skewX', { duration: 0.5 });
    ST.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { loop.paused(!s.isActive); },
      onUpdate: function (s) {
        var v = s.getVelocity();
        skew(G.utils.clamp(-14, 14, v / -160));
        G.fromTo(loop, { timeScale: G.utils.clamp(1, 7, Math.abs(v) / 220) }, { timeScale: 1, duration: 1.1, overwrite: true, onComplete: skew, onCompleteParams: [0] });
      }
    });

    heads('.own__head');
    showcase(mm);
    $$('.kind').forEach(function (k) {
      G.timeline({ scrollTrigger: once(k) })
        .from($('.kind__icon', k), { scale: 0, rotation: -200, duration: 1.1, ease: 'elastic.out(1, 0.6)' })
        .from(split($('h3', k), 'chars').chars, { y: 40, rotation: 12, autoAlpha: 0, stagger: 0.02, ease: 'back.out(2)' }, 0.1)
        .from($('p', k), { y: 24, autoAlpha: 0 }, 0.35);
    });
    G.from('.benefits li', { x: 70, autoAlpha: 0, stagger: 0.1, ease: 'back.out(1.4)', scrollTrigger: once('.benefits') });
    G.from('.benefits svg', { rotation: -180, scale: 0, duration: 1, ease: 'back.out(2.2)', stagger: 0.1, delay: 0.15, scrollTrigger: once('.benefits') });

    /* Comparação: um lado é riscado, o outro avança */
    G.timeline({ scrollTrigger: once('.vs', 'top 68%') })
      .from('.vs__col--before', { rotationY: 50, x: -50, autoAlpha: 0, transformOrigin: '100% 50%', duration: 0.9 })
      .from('.vs__col--before li', { x: -24, autoAlpha: 0, stagger: 0.07 }, 0.3)
      .from('.vs__badge', { scale: 0, rotation: -540, duration: 0.9, ease: 'back.out(2.2)' }, 0.6)
      .to('.vs__col--before', { '--strike': 1, duration: 0.7, ease: 'power2.inOut' }, 1)
      .from('.vs__col--after', { rotationY: -50, x: 50, scale: 0.8, autoAlpha: 0, transformOrigin: '0% 50%', duration: 1.3, ease: 'elastic.out(1, 0.7)' }, 1.05)
      .from('.vs__col--after li', { x: 30, autoAlpha: 0, stagger: 0.09 }, 1.3)
      .from('.vs__col--after li svg', { scale: 0, rotation: -120, duration: 0.9, ease: 'back.out(3)', stagger: 0.09 }, 1.35);

    services(mm);
    about(mm);
    heads('.how .head');
    route();
    heads('.faq__head');
    G.from('.faq__item', { y: 40, autoAlpha: 0, stagger: 0.06, scrollTrigger: once('.faq__list') });
    ending();
  }

  /* Títulos: cada palavra gira até o lugar */
  function heads(sel) {
    var head = $(sel), t = G.timeline({ scrollTrigger: once(head) });
    t.from($('.eyebrow', head), { x: -40, autoAlpha: 0 })
      .from(split($('h2', head)).words, { yPercent: 100, rotationX: -90, autoAlpha: 0, stagger: 0.055, transformOrigin: '50% 100%', ease: 'back.out(1.6)' }, 0.1);
    if ($('.lead', head)) t.from($('.lead', head), { y: 30, autoAlpha: 0 }, 0.45);
  }

  /* ---------- Vitrine: um site de demonstração rolando dentro da janela ----------
     A página de dentro anda sozinha, de parada em parada, como alguém navegando.
     As cenas dela seguem a posição dessa rolagem, e a janela inclina com a velocidade.
     Só roda enquanto está na tela. */
  function showcase(mm) {
    var root = $('.own__visual'), view = $('.demo__view', root), page = $('.cv', root), thumb = $('.demo__thumb', root);
    var state = { y: 0 }, lastY = 0, vh = 0, max = 0, run = null, on = false, acts = [];

    /* Entrada: a janela chega girada e se endireita conforme a pessoa rola */
    function enter(trigger) {
      G.from('.demo', { rotationY: -34, rotationX: 16, rotation: -6, scale: 0.8, ease: 'power2.out', scrollTrigger: trigger });
    }
    mm.add(WIDE, function () { enter({ trigger: root, start: 'top 90%', end: 'top 30%', scrub: 0.8 }); });
    mm.add(COMPACT, function () { enter({ trigger: root, start: 'top 95%', end: 'top 40%', scrub: 0.6 }); });

    /* Cena interna: vai de 0 a 1 enquanto o topo do elemento sobe de a até b (1 = base da janela, 0 = topo) */
    function act(el, a, b, fill) {
      if (typeof el === 'string') el = $(el, root);
      var t = G.timeline({ paused: true, defaults: { ease: 'none', duration: 1 } });
      fill(t, el);
      acts.push({ el: el, a: a, b: b, t: t });
    }
    act('.cv-hero', 0, -1, function (t) {
      t.fromTo('.cv-hero__text', { y: 0, opacity: 1 }, { y: 90, opacity: 0 }, 0)
        .fromTo('.cv-orb', { y: 0, scale: 1 }, { y: 70, scale: 1.35 }, 0);
    });
    $$('.cv-day__card', root).forEach(function (card, i) {
      act(card, 1.05, 0.62, function (t) {
        t.fromTo(card, { y: 70 + i * 26, rotation: i % 2 ? 7 : -7, scale: 0.86, opacity: 0 }, { y: 0, rotation: 0, scale: 1, opacity: 1, ease: 'power2.out' });
      });
    });
    act('.cv-hub__stack', 0.85, 0.36, function (t, el) {
      var layers = $$('.cv-hub__layer', el);
      t.fromTo(layers, { y: function (i) { return (i - 1.5) * el.offsetHeight * 0.148; } }, { y: 0, ease: 'power2.inOut' }, 0)
        .fromTo($$('em', el), { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: { each: 0.1, from: 'end' } }, 0.3);
    });
    act('.cv-app__grid', 1, 0.36, function (t, el) {
      t.fromTo($$('.cv-app__card', el), { y: 60, scale: 0.88, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, 0)
        .fromTo($$('.cv-app__rows b', el), { x: 0 }, { x: 14, duration: 0.18, stagger: 0.14 }, 0.45)
        .fromTo($$('.cv-app__rows u', el), { opacity: 0 }, { opacity: 1, duration: 0.18, stagger: 0.14 }, 0.45);
    });
    act('.cv-app__week', 0.98, 0.62, function (t, el) {
      t.fromTo($$('b', el), { scaleY: 0.06 }, { scaleY: function (i, b) { return +b.parentNode.style.getPropertyValue('--v'); }, ease: 'back.out(1.6)', stagger: 0.12 });
    });
    act('.cv-end__word', 1.1, 0.6, function (t, el) { t.fromTo(el, { yPercent: 70, scale: 0.8 }, { yPercent: 0, scale: 1, ease: 'power2.out' }); });

    /* Anéis do Hub: os ícones giram ao redor e continuam em pé */
    var spin = G.timeline({ paused: true, repeat: -1, defaults: { ease: 'none', duration: 26 } });
    $$('.cv-orb__ring', root).forEach(function (ring, i) {
      var turn = i ? -360 : 360;
      spin.fromTo(ring, { rotation: 0 }, { rotation: turn }, 0).fromTo($$('b', ring), { rotation: 0 }, { rotation: -turn }, 0);
    });

    var tilt = G.quickTo('.demo__win', 'rotationX', { duration: 0.5 });
    var trail = $$('.demo__echo', root).map(function (e, i) { return G.quickTo(e, 'y', { duration: 0.55 + i * 0.12 }); });
    var rest = [-25, -13];
    G.set('.demo__win', { transformPerspective: 1100 });

    function paint() {
      var v = G.utils.clamp(-1, 1, (state.y - lastY) / (vh * 0.035 * Math.max(0.5, G.ticker.deltaRatio())));
      lastY = state.y;
      G.set(page, { y: -state.y });
      G.set(thumb, { y: max ? state.y / max * (vh * 0.78 - 8) : 0 });
      acts.forEach(function (s) { s.t.progress(clamp01((state.y - s.from) / (s.to - s.from))); });
      tilt(v * 7);
      trail.forEach(function (go, i) { go(rest[i] - v * (i ? 12 : 22)); });
    }
    function pageTop(el) { for (var y = 0; el && el !== page; el = el.offsetParent) y += el.offsetTop; return y; }

    function build() {
      if (!view.clientHeight) return;
      var at = run ? run.progress() : 0;
      if (run) run.kill();
      vh = view.clientHeight;
      max = page.offsetHeight - vh;
      acts.forEach(function (s) {
        var top = pageTop(s.el);
        s.to = Math.min(max, top - s.b * vh);
        s.from = Math.min(s.to - 1, top - s.a * vh);
        s.t.invalidate();
      });
      /* paradas: o começo de cada parte e, se ela for mais alta que a janela, também o fim */
      var stops = [];
      function stop(y) {
        y = Math.round(G.utils.clamp(0, max, y));
        if (y - (stops.length ? stops[stops.length - 1] : 0) > vh * 0.12) stops.push(y);
      }
      $$('.cv__sec', page).slice(1).forEach(function (s) { stop(s.offsetTop); stop(s.offsetTop + s.offsetHeight - vh); });
      stop(max);

      state.y = 0;
      run = G.timeline({ paused: true, repeat: -1, onUpdate: paint });
      run.to({}, { duration: 1.1 });
      stops.forEach(function (y, i) {
        var d = (y - (i ? stops[i - 1] : 0)) / vh;
        run.to(state, { y: y, duration: 0.7 + d * 0.9, ease: 'power2.inOut' }).to({}, { duration: 0.75 });
      });
      run.to({}, { duration: 0.6 }).to(state, { y: 0, duration: 1.9, ease: 'power3.inOut' });
      run.progress(at);
      lastY = state.y;
      paint();
      run.paused(!on);
    }
    build();
    if (window.ResizeObserver) new ResizeObserver(function () { if (view.clientHeight !== vh || page.offsetHeight - vh !== max) build(); }).observe(page.parentNode);
    else window.addEventListener('resize', build);

    ST.create({
      trigger: root, start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { on = s.isActive; run.paused(!on); spin.paused(!on); },
      /* a rolagem da pessoa também empurra a página da janela */
      onUpdate: function (s) { G.fromTo(run, { timeScale: G.utils.clamp(1, 2.4, Math.abs(s.getVelocity()) / 700) }, { timeScale: 1, duration: 0.9, overwrite: true }); }
    });
  }

  /* ---------- Serviços ---------- */
  var SHAPES = {
    target: 'M100 10A90 90 0 1 1 100 190A90 90 0 1 1 100 10Z M100 56A44 44 0 1 0 100 144A44 44 0 1 0 100 56Z',
    bag: 'M66 62C66 4 134 4 134 62H162L178 186H22L38 62Z M84 62H116C116 28 84 28 84 62Z'
  };

  function services(mm) {
    var reel = $('.reel'), track = $('.reel__track');
    heads('.reel__head');

    mm.add(WIDE, function () {
      reel.classList.add('is-reel');
      var vw = function () { return h.clientWidth; };
      var distance = function () { return track.offsetWidth - vw(); };
      var thread = $('.thread'), line = $('.thread path'), morph = $('.morph'), wave;
      function weave() {
        var W = track.offsetWidth, H = thread.clientHeight, path = 'M0 ' + H / 2;
        wave = function (x) { return H / 2 + Math.sin(x / 210) * H * 0.24; };
        for (var x = 0; x <= W; x += 12) path += 'L' + x + ' ' + wave(x).toFixed(1);
        line.setAttribute('d', path);
      }
      function ride(p) {
        var x = p * distance() + vw() * lerp(0.1, 0.9, p), H = thread.clientHeight;
        thread.style.clipPath = 'inset(-40px calc(100% - ' + (x - 26).toFixed(1) + 'px) -40px 0)';
        G.set(morph, { x: x - 34, y: wave(x) - H + 34, rotation: Math.cos(x / 210) * 16 });
      }
      weave();
      var end = function () { return '+=' + distance() * 1.1; };
      var slide = G.to(track, {
        x: function () { return -distance(); }, ease: 'none',
        scrollTrigger: {
          trigger: reel, start: 'top top', end: end, pin: true, scrub: 0.7, invalidateOnRefresh: true, refreshPriority: 2,
          onRefresh: function (s) { weave(); ride(s.progress); }
        }
      });
      slide.eventCallback('onUpdate', function () { ride(slide.progress()); });
      ride(0);
      if (Morph) {
        G.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: reel, start: 'top top', end: end, scrub: 0.7, refreshPriority: 1 } })
          .to('#morph-shape', { morphSVG: SHAPES.target, duration: 0.14 }, 0.44)
          .to('#morph-shape', { morphSVG: SHAPES.bag, duration: 0.14 }, 0.76)
          .set({}, {}, 1);
      }
      $$('.service').forEach(function (card) {
        var on = function (a, b) { return { trigger: card, containerAnimation: slide, start: a, end: b, scrub: true }; };
        G.fromTo($('.service__media', card), { rotationY: -42, scale: 0.78, clipPath: 'inset(18% 30% 18% 30% round 22px)' }, { rotationY: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'none', scrollTrigger: on('left 96%', 'left 45%') });
        G.fromTo($('img', card), { scale: 1.35, xPercent: -9 }, { scale: 1.2, xPercent: 9, ease: 'none', scrollTrigger: on('left right', 'right left') });
        G.fromTo($('.service__num', card), { x: 160 }, { x: 0, ease: 'none', scrollTrigger: on('left 90%', 'left 38%') });
        G.from($$('h3, .service__tag, .service__body > p:not(.service__tag), .platforms', card), { x: 130, autoAlpha: 0, stagger: 0.15, ease: 'power2.out', scrollTrigger: on('left 82%', 'left 40%') });
      });
      return function () { reel.classList.remove('is-reel'); thread.style.clipPath = ''; };
    });

    mm.add(COMPACT, function () {
      if (Morph) {
        G.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: { trigger: '.morph', start: 'top 85%', end: 'top 12%', scrub: 0.6 } })
          .to('.morph', { rotation: 360, duration: 2, ease: 'none' }, 0)
          .to('#morph-shape', { morphSVG: SHAPES.target, duration: 0.7 }, 0.3)
          .to('#morph-shape', { morphSVG: SHAPES.bag, duration: 0.7 }, 1.2);
      }
      var list = $('.flow'), items = $$('.service');
      var room = innerHeight - $('.topbar').offsetHeight - 50;
      var deck = items.every(function (s) { return s.offsetHeight < room; });
      items.forEach(function (s, i) { s.style.setProperty('--i', i); });
      list.classList.toggle('is-deck', deck);
      items.forEach(function (s, i) {
        var card = $('.service__card', s);
        G.fromTo($('img', s), { scale: 1.3, yPercent: -8 }, { scale: 1.12, yPercent: 6, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: '+=130%', scrub: true } });
        G.from(card, { rotation: i % 2 ? 9 : -9, y: 90, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 45%', scrub: 0.4 } });
        if (deck && items[i + 1]) G.to(s, { scale: 0.92, ease: 'none', scrollTrigger: { trigger: items[i + 1], start: 'top 70%', end: 'top 15%', scrub: true } });
      });
      return function () { list.classList.remove('is-deck'); };
    });

    flow();
    G.from(split($('.audience')).words, { opacity: 0.14, y: 18, stagger: 0.2, ease: 'none', scrollTrigger: { trigger: '.audience', start: 'top 85%', end: 'bottom 50%', scrub: 0.4 } });
    G.from('.doubt > *', { y: 50, autoAlpha: 0, stagger: 0.12, scrollTrigger: once('.doubt') });
  }

  /* ---------- Fluxo: do anúncio até a venda ----------
     Cada ponto de luz é um cliente: sai do anúncio, passa pela logo e chega a uma loja. */
  function flow() {
    var root = flux.root, canvas = $('.flux__people'), x = canvas.getContext('2d'), core = $('.flux__stage--core');
    var ins = flux.lanes.filter(function (l) { return !l.out; }), outs = flux.lanes.filter(function (l) { return l.out; });
    var W, H, people = [], turn = 0, open = false, STEPS = 90;
    var hits = flux.lanes.map(function (l) { return l; }).concat({ el: core });

    function spark(color) {
      var s = d.createElement('canvas'), c = s.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      s.width = s.height = 32;
      g.addColorStop(0, '#FFF8E6'); g.addColorStop(0.22, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 32, 32);
      return s;
    }
    var before = spark('rgba(255,96,72,.95)'), after = spark('rgba(255,205,110,.95)');

    function measure() {
      var q = Math.min(window.devicePixelRatio || 1, 1.5);
      W = root.offsetWidth; H = root.offsetHeight;
      canvas.width = W * q; canvas.height = H * q;
      x.setTransform(q, 0, 0, q, 0, 0);
      flux.lanes.forEach(function (l) {
        l.len = l.path.getTotalLength(); l.pts = [];
        for (var i = 0; i <= STEPS; i++) l.pts.push(l.path.getPointAtLength(l.len * i / STEPS));
      });
    }
    flux.onDraw = measure;
    measure();

    function join(p, wait) {
      p.from = ins[turn % ins.length]; p.to = outs[turn * 2 % outs.length]; turn++;
      p.s = -wait; p.v = (flux.down ? 170 : 260) * G.utils.random(0.85, 1.2);
      p.size = G.utils.random(7, 12); p.side = G.utils.random(-5, 5); p.met = false;
      return p;
    }
    function dot(p, s, size, alpha) {
      if (s < 0) return;
      var l = s < p.from.len ? p.from : p.to, k = (s < p.from.len ? s / l.len : Math.min(1, (s - p.from.len) / l.len)) * STEPS;
      var i = Math.min(STEPS - 1, Math.floor(k)), a = l.pts[i], b = l.pts[i + 1], f = k - i;
      var off = p.side * Math.sin(Math.PI * k / STEPS);
      x.globalAlpha = alpha;
      x.drawImage(l.out ? after : before, a.x + (b.x - a.x) * f + (flux.down ? off : 0) - size, a.y + (b.y - a.y) * f + (flux.down ? 0 : off) - size, size * 2, size * 2);
    }
    function step(time, ms) {
      if (!open) return;
      var dt = Math.min(ms, 40) / 1000;
      x.clearRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      people.forEach(function (p) {
        p.s += p.v * dt;
        for (var i = 9; i >= 0; i--) dot(p, p.s - i * 7, p.size * (1 - i * 0.075), i ? 0.42 * (1 - i / 10) : 1);
        if (!p.met && p.s > p.from.len) { p.met = true; hits[hits.length - 1].hit = 1; }
        if (p.s > p.from.len + p.to.len - p.to.r) { p.to.hit = 1; join(p, G.utils.random(0, 160)); }
      });
      x.globalCompositeOperation = 'source-over';
      hits.forEach(function (h) {
        if (!h.hit) return;
        h.hit = Math.max(0, h.hit - dt * 1.9);
        h.el.style.setProperty('--hit', h.hit.toFixed(2));
      });
    }
    function start() {
      if (open) return;
      open = true;
      for (var i = 0; i < (innerWidth < 700 ? 14 : 22); i++) people.push(join({}, i * 48));
    }
    ST.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: function (s) { G.ticker[s.isActive ? 'add' : 'remove'](step); } });

    /* Entrada: anúncios, linhas até a logo, logo, linhas até as lojas */
    var el = function (l) { return l.el; }, line = function (l) { return l.path; };
    G.set('.flux__lines path', { strokeDasharray: 1.02, strokeDashoffset: 1.02 });
    G.timeline({ scrollTrigger: once('.flux__stages', 'top 78%') })
      .from(ins.map(el), { scale: 0, rotation: -40, duration: 0.8, ease: 'back.out(2)', stagger: 0.12 }, 0.15)
      .from('.flux__label', { y: 24, autoAlpha: 0, duration: 0.5, stagger: 0.5 }, 0.3)
      .to(ins.map(line), { strokeDashoffset: 0, duration: 0.6, ease: 'power2.in', stagger: 0.08 }, 0.55)
      .from('.flux__logo', { scale: 0.2, rotation: -14, autoAlpha: 0, duration: 1.2, ease: 'elastic.out(1, 0.6)' }, 1)
      .to(outs.map(line), { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out', stagger: 0.05 }, 1.25)
      .from(outs.map(el), { scale: 0, rotation: 30, duration: 0.9, ease: 'back.out(2)', stagger: 0.08 }, 1.5)
      .add(start, 1.5);
  }

  /* ---------- Sobre ---------- */
  function about(mm) {
    heads('.about__head');
    G.fromTo('.about__photo', { clipPath: 'inset(8% 44% 8% 44% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'power1.inOut', scrollTrigger: { trigger: '.about__photo', start: 'top 85%', end: 'top 30%', scrub: 0.5 } });
    G.fromTo('.about__photo img', { yPercent: -6, scale: 1.25 }, { yPercent: 6, scale: 1, ease: 'none', scrollTrigger: { trigger: '.about__grid', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.timeline({ scrollTrigger: once('.stats') })
      .from('.stat__num', { yPercent: 60, scaleY: 0.2, autoAlpha: 0, transformOrigin: '50% 100%', duration: 1.3, ease: 'elastic.out(1, 0.6)', stagger: 0.15 })
      .from('.stat__label', { y: 16, autoAlpha: 0, stagger: 0.15 }, 0.3);
    $$('[data-count]').forEach(function (n) {
      G.fromTo(n, { textContent: 0 }, { textContent: +n.getAttribute('data-count'), duration: 1.5, snap: { textContent: 1 }, immediateRender: false, scrollTrigger: once('.stats') });
    });
    $$('.about__copy p').forEach(function (p) {
      G.from(p, { opacity: 0.12, x: 40, ease: 'none', scrollTrigger: { trigger: p, start: 'top 92%', end: 'top 62%', scrub: 0.4 } });
    });

    G.fromTo('.banner', { clipPath: 'inset(8% 7% 8% 7% round 44px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.banner', start: 'top 95%', end: 'top 25%', scrub: 0.4 } });
    G.from(split($('.quote p'), 'chars').chars, { opacity: 0.1, yPercent: 45, rotation: 10, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top 80%', end: 'bottom 60%', scrub: 0.5 } });
    G.timeline({ scrollTrigger: once('.banner__foot', 'top 90%') })
      .fromTo('.signature__name', { clipPath: 'inset(-60% 100% -60% -10%)' }, { clipPath: 'inset(-60% -20% -60% -10%)', duration: 1.7, ease: 'power1.inOut' })
      .from('.signature__role, .banner .btn', { y: 30, autoAlpha: 0, stagger: 0.15 }, 0.7);
  }

  /* ---------- Como funciona: a linha liga os quatro passos ---------- */
  function route() {
    var root = $('.route'), base = $('.route__base'), draw = $('.route__draw'), comet = $('.route__comet'), len = 1;
    function build() {
      var pts = $$('.step__icon').map(function (i) { return { x: i.offsetLeft + i.offsetWidth / 2, y: i.offsetTop + i.offsetHeight / 2 }; });
      var path = 'M' + pts[0].x + ' ' + pts[0].y;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], m = (b.y - a.y) / 2, bend = Math.abs(a.x - b.x) < 5 ? (i % 2 ? 26 : -26) : 0;
        path += 'C' + (a.x + bend) + ' ' + (a.y + m) + ' ' + (b.x + bend) + ' ' + (b.y - m) + ' ' + b.x + ' ' + b.y;
      }
      base.setAttribute('d', path); draw.setAttribute('d', path);
      len = draw.getTotalLength();
      draw.style.strokeDasharray = len;
    }
    function go(p) {
      var pt = draw.getPointAtLength(len * p);
      draw.style.strokeDashoffset = len * (1 - p);
      comet.setAttribute('cx', pt.x); comet.setAttribute('cy', pt.y);
      comet.style.opacity = p > 0.01 && p < 0.99 ? 1 : 0;
    }
    build(); go(0);
    var run = { p: 0 };
    G.to(run, { p: 1, ease: 'none', onUpdate: function () { go(run.p); }, scrollTrigger: { trigger: '.steps', start: 'top 62%', end: 'bottom 70%', scrub: 0.5, onRefresh: function () { build(); go(run.p); } } });
    $$('.step').forEach(function (s, i) {
      G.timeline({ scrollTrigger: once(s, 'top 72%') })
        .from($('.step__icon', s), { scale: 0, rotation: -270, duration: 1.2, ease: 'elastic.out(1, 0.55)' })
        .from($$('.step__num, h3, p', s), { x: i % 2 ? 60 : mq('(min-width: 900px)').matches ? -60 : 60, autoAlpha: 0, stagger: 0.08 }, 0.15);
    });
  }

  /* ---------- Final: refletores e o brilho formando a logo ---------- */
  function ending() {
    var section = $('.final'), logo = $('.final__logo'), canvas = $('.final__dust'), dust = null, box, seen = false, st = { p: 0 };
    var beams = G.timeline({ paused: true, repeat: -1, yoyo: true, defaults: { duration: 6, ease: 'sine.inOut' } })
      .fromTo('.final__beam', { rotation: function (i) { return i ? 30 : -30; } }, { rotation: function (i) { return i ? 8 : -8; } });
    function place() {
      if (!dust) return;
      dust.size();
      box = { x: logo.offsetLeft + logo.offsetParent.offsetLeft + logo.offsetWidth / 2, y: logo.offsetTop + logo.offsetParent.offsetTop + logo.offsetHeight / 2, w: logo.offsetWidth };
    }
    function paint(t) { if (dust && st.p < 1) dust.draw(st.p, box, 0, t); }
    function show() {
      if (!dust) return;
      var k = clamp01((st.p - 0.86) / 0.14);
      logo.style.opacity = k;
      canvas.style.opacity = 1 - k * 0.999;
    }
    function init() {
      if (dust) return;
      try { dust = new Glitter(canvas, logo, innerWidth < 700 ? 1300 : 2600); place(); show(); } catch (e) { dust = null; logo.style.opacity = ''; }
    }
    logo.loading = 'eager';
    if (logo.complete && logo.naturalWidth) init(); else logo.addEventListener('load', init);
    G.to(st, { p: 1, ease: 'none', onUpdate: show, scrollTrigger: { trigger: section, start: 'top 75%', end: 'top 8%', scrub: 0.6 } });
    ST.create({
      trigger: section, start: 'top bottom', end: 'bottom top', onRefresh: place,
      onToggle: function (s) { beams.paused(!s.isActive); if (s.isActive !== seen) { seen = s.isActive; G.ticker[seen ? 'add' : 'remove'](paint); } }
    });
    G.from(split($('.final h2'), 'chars').chars, {
      yPercent: function () { return G.utils.random(-220, 220); }, x: function () { return G.utils.random(-120, 120); },
      rotation: function () { return G.utils.random(-90, 90); }, scale: 0.2, autoAlpha: 0, duration: 1.1, ease: 'back.out(1.5)',
      stagger: { each: 0.012, from: 'random' }, scrollTrigger: once('.final h2')
    });
    G.from('.final__lead, .final .cta', { y: 50, autoAlpha: 0, stagger: 0.15, scrollTrigger: once('.final__lead', 'top 92%') });
  }

  /* ---------- Mouse: botões magnéticos, cenas em 3D, profundidade ---------- */
  function pointerEffects() {
    if (!finePointer) return;
    function follow(el, move, reset) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        move((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      el.addEventListener('pointerleave', reset);
    }
    $$('.btn').forEach(function (el) {
      follow(el,
        function (x, y) { G.to(el, { x: x * 22, y: y * 16, duration: 0.3, overwrite: 'auto' }); },
        function () { G.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }); });
    });
    $$('.service__card, .vs').forEach(function (el) {
      follow(el,
        function (x, y) { G.to(el, { rotationX: -y * 6, rotationY: x * 8, transformPerspective: 1100, duration: 0.4, overwrite: 'auto' }); },
        function () { G.to(el, { rotationX: 0, rotationY: 0, duration: 1, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }); });
    });
    var mx = G.quickTo('.hero__media picture, .hero__video', 'x', { duration: 0.9 }), sx = G.quickTo('.hero__sparks', 'x', { duration: 0.6 });
    follow(hero, function (x) { mx(x * -14); sx(x * 50); }, function () { mx(0); sx(0); });
  }

  /* ---------- Faíscas na abertura ---------- */
  function sparks() {
    var c = $('.hero__sparks'), x = c.getContext('2d'), list = [], w, hgt, raf = 0;
    function size() {
      w = c.width = c.offsetWidth; hgt = c.height = c.offsetHeight;
      var n = w < 700 ? 28 : 70;
      list = [];
      for (var i = 0; i < n; i++) list.push({ x: Math.random() * w, y: Math.random() * hgt, r: Math.random() * 1.8 + 0.4, v: Math.random() * 0.5 + 0.15, p: Math.random() * 6 });
    }
    function frame(t) {
      x.clearRect(0, 0, w, hgt);
      list.forEach(function (s, i) {
        s.y -= s.v;
        if (s.y < -4) s.y = hgt + 4;
        x.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t / 900 + s.p));
        x.fillStyle = i % 3 ? '#E3B45C' : '#FF2A2A';
        x.beginPath(); x.arc(s.x + Math.sin(t / 1400 + s.p) * 12, s.y, s.r, 0, 6.3); x.fill();
      });
      raf = requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', size);
    new IntersectionObserver(function (e) {
      cancelAnimationFrame(raf);
      if (e[0].isIntersecting) raf = requestAnimationFrame(frame);
    }).observe(c);
  }

  /* ---------- Direção ---------- */
  var show;
  var opened = new Promise(function (r) { show = r; });
  var ctx = G.context(function () {});
  var fonts = d.fonts ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 1000); })]) : Promise.resolve();
  var poster = $('.hero__poster');
  var picture = poster.decode ? poster.decode().catch(function () {}) : null;
  var late = !h.classList.contains('loading');   // chegou tarde: a página já está à mostra

  if (!late) {
    window.__meter.hit('animacoes');
    fonts.then(function () { window.__meter.hit('fontes'); });
    Promise.resolve(picture).then(function () { window.__meter.hit('foto'); });
  }

  /* As fontes precisam chegar antes de dividir os textos em letras */
  var built = fonts.then(function () {
    try {
      ctx.add(function () {
        if (!late) buildOpening();
        scenes();
        pointerEffects();
        sparks();
      });
    } catch (err) {
      /* se algo falhar, mostra a página inteira sem animação */
      ctx.revert();
      opening = null;
      h.classList.remove('loading');
      $$('.is-reel, .is-deck').forEach(function (el) { el.classList.remove('is-reel', 'is-deck'); });
      if (window.console) console.error(err);
    }
  });
  preload(Promise.all([built, picture]), show);
  Promise.all([built, opened]).then(function () {
    if (opening) opening.play();
    setVideo();
  });
  window.addEventListener('load', function () { ST.refresh(); });
})();
