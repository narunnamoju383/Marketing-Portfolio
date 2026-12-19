// Scroll effects. Everything here is skipped when the visitor's device asks for reduced motion.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3, soft = t => 1 - (1 - t) ** 1.5;
  root.classList.add('motion');

  /* ---------- smooth wheel scrolling (mouse and trackpad; touch keeps its own feel) ---------- */
  let target = scrollY, cur = scrollY, gliding = false, last = 0;
  const limit = () => root.scrollHeight - innerHeight;
  const glide = now => {
    const dt = Math.min(50, now - last) / 1000; last = now;
    cur = mix(cur, target, 1 - Math.exp(-dt * 8));
    if (Math.abs(target - cur) < .5) { cur = target; gliding = false; }
    scrollTo({ top: cur, behavior: 'instant' });
    if (gliding) requestAnimationFrame(glide);
  };
  const ownScroll = (el, dy) => {           // let text boxes and other scrollable areas scroll themselves
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) &&
        (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
    }
    return false;
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (root.classList.contains('menu-open') || ownScroll(e.target, e.deltaY)) return;
    e.preventDefault();
    if (!gliding) target = cur = scrollY;
    target = Math.min(limit(), Math.max(0, target + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1)));
    if (!gliding) { gliding = true; last = performance.now(); requestAnimationFrame(glide); }
  }, { passive: false });
  // Keys, the scrollbar, taps and links take over at once
  ['keydown', 'pointerdown', 'touchstart'].forEach(t => addEventListener(t, () => { gliding = false; target = cur; }, { passive: true }));

  /* ---------- headings arrive word by word ---------- */
  const wrapWords = (el, cls) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], out = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      const bits = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { bits.append(' '); return; }
        const s = document.createElement('span'); s.className = cls; s.textContent = t; out.push(s); bits.append(s);
      });
      n.replaceWith(bits);
    });
    return out;
  };
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('go'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('main h2, .foot h2').forEach(h => {
    h.classList.remove('rv');
    wrapWords(h, 'wd').forEach((w, i) => w.style.setProperty('--i', i));
    h.classList.add('words'); seen.observe(h);
  });

  /* ---------- cards in a row follow each other ---------- */
  $$('.g2,.g3,.g4').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--d', i * 110 + 'ms')));

  /* ---------- report numbers count up ---------- */
  const count = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    count.unobserve(e.target);
    $$('b', e.target).forEach(b => {
      const end = +b.textContent.replace(/\D/g, ''), t0 = performance.now();
      const run = t => { const k = clamp((t - t0) / 1500); b.textContent = Math.round(end * ease(k)).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    });
  }), { threshold: .6 });
  $$('.kp').forEach(k => count.observe(k));

  /* ---------- effects tied to the scroll position ---------- */
  const fx = [];
  let vh = innerHeight, small = innerWidth < 700;
  const place = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };   // layout position, ignoring our own movement
  const add = (el, fn) => el && fx.push({ el, fn, top: 0, h: 0 });
  // enter: 0 when the top edge comes in at the bottom of the screen, 1 once it has risen to `to` (share of the screen)
  const enter = (o, y, to = .4) => soft(clamp((y + vh - o.top) / (vh * (1 - to))));
  // through: -1 entering, 0 centred, 1 leaving
  const through = (o, y) => Math.max(-1, Math.min(1, (y + vh / 2 - o.top - o.h / 2) / ((vh + o.h) / 2)));

  // Opening screen sinks back, blurs and fades
  const hero = $('.hero');
  if (hero) {
    const inner = $('.wrap', hero), lines = $$('.ln', hero);
    add(hero, (o, y) => {
      const p = clamp((y - o.top) / (o.h * .85));
      inner.style.translate = `0 ${p * o.h * .28}px`;
      inner.style.scale = 1 - p * .14;
      inner.style.opacity = 1 - clamp((p - .25) / .7);
      inner.style.filter = p > .02 ? `blur(${p * 16}px)` : '';
      lines.forEach((l, i) => { l.style.translate = `${(i ? 1 : -1) * p * (small ? 8 : 14)}vw 0`; });
    });
  }

  // Portrait opens up while the mark inside drifts
  $$('.portrait').forEach(el => {
    const art = $('img,svg', el);
    add(el, (o, y) => {
      const k = enter(o, y, .3);
      el.style.scale = mix(.78, 1, k);
      el.style.borderRadius = mix(120, 32, k) + 'px';
      art.style.scale = mix(1.45, art.tagName === 'IMG' ? 1.12 : 1, k);
      art.style.translate = `0 ${through(o, y) * 26}px`;
    });
  });

  // Paragraphs light up word by word
  $$('.state, .meet .lede, .split .lede').forEach(el => {
    el.classList.remove('rv');
    const ws = wrapWords(el, 'lit');
    add(el, (o, y) => {
      const k = clamp((y + vh * .88 - o.top) / (vh * .34 + o.h * .5)) * (ws.length + 6);
      ws.forEach((w, i) => { w.style.opacity = mix(.16, 1, clamp((k - i) / 6)); });
    });
  });

  // Browser window tips up from lying flat; the phone rises past it
  const win = $('.win');
  if (win) {
    const phone = $('.phone', win);
    add(win, (o, y) => {
      const k = enter(o, y, .22);
      win.style.rotate = `x ${mix(small ? 24 : 42, 0, k)}deg`;
      win.style.scale = mix(.8, 1, k);
      phone.style.translate = `0 ${mix(small ? 70 : 170, 0, k) - through(o, y) * 24}px`;
    });
  }

  // Card columns rise at different speeds
  $$('.g2,.g3,.g4').forEach(g => {
    const kids = [...g.children];
    add(g, (o, y) => {
      const k = 1 - enter(o, y, .25);
      kids.forEach((c, i) => { c.style.translate = `0 ${small ? k * 40 : k * (50 + i * 70)}px`; });
    });
  });

  // Demo panels: the frame settles, the content floats
  $$('.demo').forEach(el => {
    const inner = el.firstElementChild, phones = $$('.ph', el);
    add(el, (o, y) => {
      const k = enter(o, y, .3), t = through(o, y);
      el.style.scale = mix(.86, 1, k);
      inner.style.translate = `0 ${mix(90, 0, k) - t * 22}px`;
      if (phones.length) {
        phones[0].style.translate = `${mix(46, 0, k)}px ${-t * 34}px`; phones[1].style.translate = `${mix(-46, 0, k)}px ${t * 34}px`;
        phones[0].style.rotate = `${mix(8, -2, k)}deg`; phones[1].style.rotate = `${mix(-8, 2, k)}deg`;
      }
    });
  });

  // Dark sections open from a rounded card to full width
  $$('.wall').forEach(el => {
    const cols = $('.cols', el);
    add(el, (o, y) => {
      const k = enter(o, y, .2);
      el.style.clipPath = k < 1 ? `inset(0 ${mix(small ? 5 : 11, 0, k)}% round ${mix(72, 0, k)}px)` : '';
      if (cols) cols.style.translate = `0 ${through(o, y) * -190}px`;
    });
  });

  // Contact: colour tiles slide behind, the glass card comes forward
  const talk = $('.talk');
  if (talk) {
    const tiles = $$('.blobs i', talk), glass = $('.glass', talk);
    add(talk, (o, y) => {
      const k = enter(o, y, .15), t = through(o, y);
      glass.style.scale = mix(.84, 1, k);
      glass.style.translate = `0 ${mix(130, 0, k)}px`;
      tiles.forEach((b, i) => { b.style.translate = `0 ${t * (i % 2 ? -120 : 120)}px`; });
    });
  }

  // Stacked cards: each one slides over the last, which sinks back
  $$('.stack').forEach(el => {
    const cards = $$('.sk', el).map(li => ({ box: li.firstElementChild, art: $('.sk-v', li).firstElementChild, bars: $$('.prog i', li) }));
    add(el, (o, y) => {
      const step = (o.h + 28) / cards.length, flat = innerWidth <= 1000 || vh <= 620;
      cards.forEach((c, i) => {
        const top = o.top + i * step - y, seen = soft(clamp((vh - top) / (vh * .75)));
        const covered = flat || i === cards.length - 1 ? 0 : clamp((88 - top) / step);
        c.box.style.scale = 1 - covered * .07;
        c.box.style.filter = covered > .01 ? `brightness(${1 - covered * .1})` : '';
        c.art.style.translate = `0 ${(1 - seen) * 130}px`;
        c.art.style.rotate = `${(1 - seen) * (i % 2 ? -7 : 7)}deg`;
        c.bars.forEach(b => { b.style.scale = `${clamp(seen * 1.6 - .6)} 1`; });
      });
    });
  });

  // Guides: each point ticks itself off and the ring fills
  const list = $$('.chk li');
  if (list.length) {
    const ring = $('.ring .go'), num = $('.ring b');
    add($('.art'), (o, y) => {
      const n = list.filter(li => place(li) < y + vh * .62).length;
      list.forEach((li, i) => li.classList.toggle('done', i < n));
      ring.style.strokeDashoffset = 1 - n / list.length; num.textContent = n;
    });
  }

  // Footer: lifts like a curtain and the big name climbs letter by letter
  const foot = $('.foot'), word = $('.word');
  if (foot) {
    word.innerHTML = [...word.textContent].map(c => `<span>${c}</span>`).join('');
    const letters = $$('span', word), wrap = $('.panel2', foot);
    add(foot, (o, y) => {
      const p = clamp((y + vh - o.top) / Math.min(o.h, vh));
      wrap.style.translate = `0 ${(1 - ease(p)) * -110}px`;
      letters.forEach((l, i) => { l.style.translate = `0 ${(1 - ease(clamp((p - .42 - i * .055) / .34))) * 105}%`; });
    });
  }

  const measure = () => { vh = innerHeight; small = innerWidth < 700; fx.forEach(o => { o.top = place(o.el); o.h = o.el.offsetHeight; }); draw(); };
  let queued = false;
  const draw = () => {
    queued = false;
    const y = scrollY;
    fx.forEach(o => { if (o.top < y + vh * 1.3 && o.top + o.h > y - vh * .3) o.fn(o, y); });
  };
  addEventListener('scroll', () => {
    if (!gliding) target = cur = scrollY;
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }, { passive: true });
  // Safety net: after a fast jump, show anything on or above the screen that was skipped
  let rest;
  const sweep = () => $$('.rv:not(.in),.words:not(.go)').forEach(e => {
    if (e.getBoundingClientRect().top < vh) e.classList.add(e.classList.contains('words') ? 'go' : 'in');
  });
  addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(sweep, 160); }, { passive: true });
  new ResizeObserver(measure).observe(document.body);       // covers window size, fonts loading and opened answers
  addEventListener('resize', measure);
  measure();
})();
