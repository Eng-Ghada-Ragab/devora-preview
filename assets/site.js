/* Devora preview — scroll narrative, no dependencies */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- language memory ---------- */
  document.querySelectorAll('[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('devora-lang', a.getAttribute('data-lang')); } catch (e) {}
    });
  });

  /* ---------- reveal on enter ---------- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- progress rail + section ticks ---------- */
  var rail = document.getElementById('rail');
  var sections = [].slice.call(document.querySelectorAll('[data-tick]'));
  var ticks = [].slice.call(document.querySelectorAll('.ticks a'));

  function setActive(id) {
    ticks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.setAttribute('aria-current', on ? 'true' : 'false');
    });
  }

  var lastY = -1;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (y === lastY) return;
    lastY = y;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (rail) rail.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';

    /* active section: the last one whose top passed 45% of the viewport */
    var line = window.innerHeight * 0.45, current = sections[0];
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) current = s;
    });
    if (current) setActive(current.getAttribute('data-tick'));
  }

  /* ---------- parallax + timeline fill ---------- */
  var par = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var steps = document.getElementById('steps');
  var fill = document.getElementById('stepsFill');
  var stepItems = [].slice.call(document.querySelectorAll('.step'));

  function frame() {
    var vh = window.innerHeight;

    par.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var p = ((vh / 2) - (r.top + r.height / 2)) / vh;
      p = Math.max(-1, Math.min(1, p));
      el.style.setProperty('--p', p.toFixed(3));
    });

    if (steps && fill) {
      var sr = steps.getBoundingClientRect();
      var prog = (vh * 0.72 - sr.top) / (sr.height + vh * 0.18);
      prog = Math.max(0, Math.min(1, prog));
      fill.style.height = (prog * (sr.height - 12)) + 'px';
      stepItems.forEach(function (s) {
        var top = s.getBoundingClientRect().top;
        s.classList.toggle('is-on', top < vh * 0.78);
      });
    }
  }

  var ticking = false;
  function requestFrame() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; frame(); });
  }

  window.addEventListener('scroll', function () { onScroll(); if (!reduce) requestFrame(); }, { passive: true });
  window.addEventListener('resize', function () { onScroll(); if (!reduce) requestFrame(); });
  onScroll();
  if (!reduce) frame();

  /* ---------- contact form ---------- */
  var form = document.getElementById('contactForm');
  if (form) {
    var status = document.getElementById('formStatus');
    var btn = document.getElementById('sendBtn');
    var t = document.getElementById('t');
    if (t) t.value = String(Date.now());

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = form.name.value.trim();
      var reach = form.reach.value.trim();
      var msg = form.message.value.trim();
      var hp = form.website.value;
      var ar = document.documentElement.lang === 'ar';

      function say(text, ok) {
        status.textContent = text;
        status.className = 'form__status ' + (ok ? 'ok' : 'err');
      }

      if (!name || !reach || msg.length < 5) {
        say(ar ? 'اكتب الاسم ووسيلة تواصل ورسالتك.' : 'Please add your name, a way to reach you, and your message.', false);
        return;
      }
      if (hp) { return; }

      btn.disabled = true;
      say(ar ? 'بنبعت…' : 'Sending…', true);

      var data = new FormData();
      data.append('name', name);
      data.append('reach', reach);
      data.append('message', msg);
      data.append('t', t ? t.value : '');
      data.append('lang', ar ? 'ar' : 'en');

      fetch(form.getAttribute('action'), { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (res) {
          if (res && res.ok) {
            form.reset();
            say(ar ? 'وصلتنا رسالتك. هنرد عليك على وسيلة التواصل اللي كتبتها.' : 'Got it. We will reply on the contact you left.', true);
          } else {
            say(ar ? 'الرسالة مابعتتش. جرّب تاني أو كلّمنا على واتساب.' : 'The message did not go through. Try again or message us on WhatsApp.', false);
          }
        })
        .catch(function () {
          say(ar ? 'الرسالة مابعتتش. جرّب تاني أو كلّمنا على واتساب.' : 'The message did not go through. Try again or message us on WhatsApp.', false);
        })
        .then(function () { btn.disabled = false; });
    });
  }
})();
