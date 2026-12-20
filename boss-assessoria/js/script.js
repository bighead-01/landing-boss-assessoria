/* =========================================================
   Boss Assessoria – efeitos da página
   Remodelado com a Skill de Emil Kowalski:
   - nada ignora clique durante animação (perguntas frequentes)
   - repetições só rodam com o elemento visível na tela
   - movimento reduzido: só esmaecimentos curtos
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     MEDIÇÃO (opcional)
     Para ativar, cole os seus códigos entre as aspas:
       metaPixelId: '123456789012345'   (Pixel da Meta)
       googleTagId: 'G-XXXXXXXXXX'      (Google Analytics / Google Ads)
     Com os campos vazios, nada é medido e o aviso de cookies não aparece.
     --------------------------------------------------------- */
  var CONFIG = {
    metaPixelId: '',
    googleTagId: ''
  };

  var d = document;
  var h = d.documentElement;
  window.__bossReady = true;

  var motion = h.classList.contains('motion');
  var calm = h.classList.contains('calmo');   // pediu menos movimento
  var hasIO = 'IntersectionObserver' in window;

  function mq(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
  function onMqChange(list, fn) {
    if (list.addEventListener) list.addEventListener('change', fn);
    else if (list.addListener) list.addListener(fn);
  }

  /* Resposta ao toque no iPhone: sem isto, o Safari não aplica :active */
  d.addEventListener('touchstart', function () {}, { passive: true });

  /* ---------- Vídeo da Hero ---------- */
  var hero = d.querySelector('.hero');
  var video = d.querySelector('.hero__video');
  var mqDesktop = mq('(min-width: 900px)');
  var conn = navigator.connection || {};
  var heroOnScreen = true;

  function setVideo() {
    if (!video || !motion || calm || conn.saveData) return;
    var src = mqDesktop.matches ? video.getAttribute('data-src-desktop') : video.getAttribute('data-src-mobile');
    if (video.getAttribute('data-current') === src) return;
    hero.classList.remove('video-on');
    video.setAttribute('data-current', src);
    video.src = src;
    video.load();
    if (heroOnScreen) playVideo();
  }
  function playVideo() {
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  if (video) {
    video.addEventListener('playing', function () { hero.classList.add('video-on'); });
    onMqChange(mqDesktop, function () { if (video.getAttribute('data-current')) setVideo(); });
  }
  function startVideoSoon() {
    if (d.readyState === 'complete') setVideo();
    else window.addEventListener('load', setVideo, { once: true });
  }
  if (video && hasIO) {
    new IntersectionObserver(function (entries) {
      heroOnScreen = entries[0].isIntersecting;
      if (!video.getAttribute('data-current')) return;
      if (heroOnScreen) playVideo(); else video.pause();
    }).observe(hero);
  }

  /* ---------- Pré-loader com porcentagem real ---------- */
  var heroStarted = false;
  function heroReady() {
    if (heroStarted) return;
    heroStarted = true;
    h.classList.add('hero-ready');
    startVideoSoon();
  }

  var pre = d.getElementById('preloader');
  var pctEl = d.getElementById('preloader-pct');

  if (pre && h.classList.contains('com-preloader')) {
    var t0 = performance.now();
    var MIN = 700;   // tempo mínimo para não "piscar"
    var MAX = 2000;  // nunca passa de 2 segundos
    var parts = { dom: 1, fonts: 0, poster: 0 };
    var shown = 0;

    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { parts.fonts = 1; }, function () { parts.fonts = 1; });
    else parts.fonts = 1;

    var poster = d.querySelector('.hero__poster');
    if (!poster || (poster.complete && poster.naturalWidth)) parts.poster = 1;
    else {
      poster.addEventListener('load', function () { parts.poster = 1; });
      poster.addEventListener('error', function () { parts.poster = 1; });
    }

    var finish = function () {
      pre.classList.add('is-done');
      try { localStorage.setItem('boss_visitou', '1'); } catch (e) {}
      // a Hero começa enquanto o pré-loader ainda some (sem espera morta)
      setTimeout(heroReady, 120);
      setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 600);
    };

    var tick = function () {
      var t = performance.now() - t0;
      var real = parts.dom * 40 + parts.fonts * 30 + parts.poster * 30;
      if (t >= MAX) real = 100;
      var goal = Math.min(real, (t / MIN) * 100);
      shown += (goal - shown) * 0.2;
      if (goal - shown < 0.5) shown = goal;
      pctEl.textContent = Math.round(shown) + '%';
      if (shown >= 100) finish();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    heroReady();
  }

  /* ---------- Topo: fundo ao rolar ---------- */
  var bar = d.querySelector('.topbar');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      bar.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    });
  }
  if (bar) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Brilho dos botões só quando visíveis ----------
     O pulso e o reflexo param quando o botão sai da tela. */
  var buttons = d.querySelectorAll('.btn');
  if (motion && !calm) {
    if (hasIO) {
      var liveIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle('is-live', e.isIntersecting); });
      });
      buttons.forEach(function (b) { liveIO.observe(b); });
    } else {
      buttons.forEach(function (b) { b.classList.add('is-live'); });
    }
  }

  /* ---------- Contadores (+20 e +5), uma vez ---------- */
  var counters = d.querySelectorAll('[data-count]');
  var countUp = motion && !calm;
  if (countUp) counters.forEach(function (n) { n.textContent = '0'; });

  function runCounters(scope) {
    scope.querySelectorAll('[data-count]').forEach(function (n) {
      var end = parseInt(n.getAttribute('data-count'), 10) || 0;
      var stat = n.closest('.stat');
      if (!countUp) {
        n.textContent = String(end);
        if (stat) stat.classList.add('is-done');
        return;
      }
      // reserva a largura do número final: 9 → 10 não empurra nada
      n.textContent = String(end);
      n.style.minWidth = n.getBoundingClientRect().width + 'px';
      n.textContent = '0';

      var dur = 1200;
      var start = null;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 4);   // desacelera no fim, como a curva --ease-out
        n.textContent = Math.round(end * eased);
        if (p < 1) requestAnimationFrame(step);
        else if (stat) stat.classList.add('is-done');
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- Revelação ao rolar ---------- */
  var revealEls = d.querySelectorAll('[data-reveal], [data-observe]');

  function onVisible(el) {
    if (el.hasAttribute('data-counters')) runCounters(el);
  }

  if (motion && hasIO) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
        onVisible(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    d.querySelectorAll('.stat').forEach(function (s) { s.classList.add('is-done'); });
    counters.forEach(function (n) { n.textContent = n.getAttribute('data-count'); });
  }

  /* ---------- Parallax leve (só computador com mouse) ----------
     Navegadores novos fazem isso pelo CSS, ligado à rolagem.
     Este código só roda nos que ainda não sabem. */
  var cssParallax = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  var mqParallax = mq('(min-width: 900px) and (hover: hover)');
  var parallaxEls = [].slice.call(d.querySelectorAll('[data-parallax]'));
  var active = [];
  var pTicking = false;

  function paintParallax() {
    pTicking = false;
    var vh = window.innerHeight;
    active.forEach(function (el) {
      var host = el.parentElement;
      var r = host.getBoundingClientRect();
      var offset = (r.top + r.height / 2) - vh / 2;
      var speed = parseFloat(el.getAttribute('data-speed')) || 0.12;
      var max = parseFloat(el.getAttribute('data-max')) || 30;
      var y = Math.max(-max, Math.min(max, -offset * speed));
      el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }
  function requestParallax() {
    if (pTicking || !active.length) return;
    pTicking = true;
    requestAnimationFrame(paintParallax);
  }

  if (motion && !calm && !cssParallax && hasIO && parallaxEls.length) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = active.indexOf(e.target);
        if (e.isIntersecting && i < 0 && mqParallax.matches) active.push(e.target);
        if (!e.isIntersecting && i >= 0) active.splice(i, 1);
      });
      requestParallax();
    }, { rootMargin: '10% 0px' });
    parallaxEls.forEach(function (el) { pio.observe(el); });
    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', requestParallax, { passive: true });
    onMqChange(mqParallax, function () {
      if (!mqParallax.matches) {
        active = [];
        parallaxEls.forEach(function (el) { el.style.transform = ''; });
      } else {
        parallaxEls.forEach(function (el) { pio.unobserve(el); pio.observe(el); });
      }
    });
  }

  /* ---------- Inclinação 3D dos cards (só mouse, máx. 4°) ----------
     Segue o mouse rápido; ao sair, volta devagar e suave. */
  if (motion && !calm && mq('(hover: hover) and (pointer: fine)').matches) {
    d.querySelectorAll('[data-tilt]').forEach(function (el) {
      var raf = 0;
      el.addEventListener('pointerenter', function () { el.classList.add('is-tilting'); });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.style.transform = 'perspective(900px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 8).toFixed(2) + 'deg)';
        });
      });
      el.addEventListener('pointerleave', function () {
        cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });
  }

  /* ---------- Botão flutuante do WhatsApp ---------- */
  var floatBtn = d.querySelector('.wa-float');
  if (floatBtn) {
    if (hasIO && hero) {
      var heroIn = true;
      var hiding = [];
      var updateFloat = function () {
        floatBtn.classList.toggle('is-shown', !heroIn && hiding.length === 0);
      };
      new IntersectionObserver(function (entries) {
        heroIn = entries[0].isIntersecting;
        updateFloat();
      }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
      var hideIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var i = hiding.indexOf(e.target);
          if (e.isIntersecting && i < 0) hiding.push(e.target);
          if (!e.isIntersecting && i >= 0) hiding.splice(i, 1);
        });
        updateFloat();
      });
      d.querySelectorAll('[data-hide-float]').forEach(function (el) { hideIO.observe(el); });
    } else {
      floatBtn.classList.add('is-shown');
    }
  }

  /* ---------- Perguntas frequentes ----------
     Pela Skill: nunca ignorar um clique. Se a pessoa clicar no meio
     da animação, ela inverte a partir de onde está.
     Fechar é mais rápido que abrir. */
  var FAQ_EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
  var OPEN_MS = 260;
  var CLOSE_MS = 200;

  d.querySelectorAll('.faq__item').forEach(function (item) {
    var summary = item.querySelector('summary');
    var answer = item.querySelector('.faq__answer');
    if (!summary || !answer) return;
    var anim = null;

    function stop() {
      if (!anim) return;
      anim.onfinish = null;
      anim.cancel();
      anim = null;
    }

    summary.addEventListener('click', function (e) {
      if (!motion || !answer.animate) return;
      e.preventDefault();

      var closing = item.open && !item.classList.contains('is-closing');
      // altura e opacidade de agora, mesmo no meio de uma animação
      var from = item.open ? answer.getBoundingClientRect().height : 0;
      var fromOp = item.open ? parseFloat(getComputedStyle(answer).opacity) : 0;
      if (isNaN(fromOp)) fromOp = 1;
      stop();

      if (closing) {
        if (calm) { item.open = false; return; }
        var full = answer.scrollHeight || from || 1;
        item.classList.add('is-closing');
        anim = answer.animate(
          [{ height: from + 'px', opacity: fromOp }, { height: '0px', opacity: 0 }],
          { duration: Math.max(100, CLOSE_MS * (from / full)), easing: FAQ_EASE }
        );
        anim.onfinish = function () {
          anim = null;
          item.open = false;
          item.classList.remove('is-closing');
        };
      } else {
        item.classList.remove('is-closing');
        item.open = true;
        var to = answer.offsetHeight;
        if (calm) {
          anim = answer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: FAQ_EASE });
          anim.onfinish = function () { anim = null; };
          return;
        }
        anim = answer.animate(
          [{ height: from + 'px', opacity: fromOp }, { height: to + 'px', opacity: 1 }],
          { duration: Math.max(120, OPEN_MS * (1 - from / (to || 1))), easing: FAQ_EASE }
        );
        anim.onfinish = function () { anim = null; };
      }
    });
  });

  /* ---------- Medição e aviso de cookies ---------- */
  var CONSENT_KEY = 'boss_cookies';
  var hasTags = !!(CONFIG.metaPixelId || CONFIG.googleTagId);
  var tagsLoaded = false;

  function getConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function setConsent(v) {
    try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {}
  }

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
      /* Código padrão do Pixel da Meta */
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', CONFIG.metaPixelId);
      window.fbq('track', 'PageView');
    }
  }

  if (hasTags) {
    var banner = d.getElementById('cookie');
    var consent = getConsent();
    if (consent === 'aceitar') loadTags();
    else if (!consent && banner) {
      banner.hidden = false;
      banner.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-consent]');
        if (!btn) return;
        var choice = btn.getAttribute('data-consent');
        setConsent(choice);
        banner.hidden = true;
        if (choice === 'aceitar') loadTags();
      });
    }
  }

  /* Registra o clique no WhatsApp (só com medição ativa e aceita) */
  d.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!link || !tagsLoaded) return;
    if (window.gtag) window.gtag('event', 'generate_lead', { method: 'whatsapp' });
    if (window.fbq) window.fbq('track', 'Contact');
  });
})();
