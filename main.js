(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sections fade in as they arrive
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv,.chart').forEach(e => io.observe(e));

  // Header turns white over dark sections; phone buttons hide over the form and footer
  const top = $('.top'), bar = $('.bar'), darks = $$('.dark,.foot'), hides = $$('.talk,.foot');
  let queued = false;
  const paint = () => {
    queued = false;
    const over = (list, y) => list.some(d => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    top.classList.toggle('on-dark', over(darks, 36));
    bar.classList.toggle('hide', over(hides, innerHeight - 60));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); paint();

  // Phone menu
  const burger = $('.burger'), root = document.documentElement;
  const menu = open => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => menu(!root.classList.contains('menu-open')));
  $$('.nav a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { menu(false); burger.focus(); } });
  matchMedia('(min-width:1001px)').addEventListener('change', () => menu(false));

  // Headline: the last word changes (words and colours are set on each page)
  const rot = $('.rot'), tile = $('.hero .tile');
  if (rot && rot.dataset.w && !calm) {
    const tints = rot.dataset.c.split('|'), words = rot.dataset.w.split('|').map((w, k) => [w, tints[k]]);
    const icons = $$('template.ico').map(t => t.innerHTML);
    let i = 0;
    const fit = () => { rot.style.width = 'auto'; return rot.getBoundingClientRect().width; };
    setInterval(() => {
      if (document.hidden) return;
      const from = fit(); rot.style.width = from + 'px';
      rot.classList.add('out'); tile.classList.add('out');
      setTimeout(() => {
        i = (i + 1) % words.length;
        rot.textContent = words[i][0];
        const to = fit(); rot.style.width = from + 'px'; rot.offsetWidth; rot.style.width = to + 'px';
        tile.innerHTML = icons[i]; tile.style.setProperty('--tc', words[i][1]);
        rot.classList.remove('out'); tile.classList.remove('out');
      }, 300);
    }, 2600);
    addEventListener('resize', () => { rot.style.width = 'auto'; });
  }

  // "What I build" tabs
  const tabs = $$('[role=tab]');
  const pick = (n, focus) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === n); t.tabIndex = k === n ? 0 : -1; });
    $$('[data-pane]').forEach(p => { p.hidden = +p.dataset.pane !== n; });
    if (focus) tabs[n].focus();
  };
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => pick(n));
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); pick((n + d + tabs.length) % tabs.length, true); }
    });
  });

  // Form: opens WhatsApp with the message already written. Nothing is stored or sent from this site.
  const form = $('#talk-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const v = n => form.elements[n].value.trim();
    const msg = `Hi Narun, I'm ${v('who')}.\nClinic or product: ${v('what')}\n${v('text') ? 'I would like to improve: ' + v('text') + '\n' : ''}I'd like to book a free 20-minute call.`;
    const url = form.action + '?text=' + encodeURIComponent(msg);
    if (!window.open(url, '_blank')) location.href = url;
  });

  // Hyderabad time in the footer
  const clock = $('#clock');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()); };
  tick(); setInterval(tick, 15000);
})();
