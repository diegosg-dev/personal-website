(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ------------------------------------------------------------ hero: an ASCII field with the >_ mark in it */
  const field = $('#field');
  if (field) {
    const ctx = field.getContext('2d');
    const RAMP = ' .·:-=+*#%@';
    const GLITCH = '01<>/\\|_$#%&*+=?';
    const BUCKETS = 8;
    let W, H, dpr, fs, cw, ch, cols, rows, mask, maskU, t0 = performance.now(), running = true, last = 0;
    const mouse = { x: -1e4, y: -1e4, sx: -1e4, sy: -1e4, active: false };

    const colours = [];
    for (let i = 0; i < BUCKETS; i++) {
      const k = i / (BUCKETS - 1);
      colours.push({
        grey: `rgba(147,161,178,${(0.06 + k * 0.3).toFixed(3)})`,
        blue: `rgba(46,180,245,${(0.14 + k * 0.62).toFixed(3)})`,
      });
    }

    function buildMask() {
      const m = document.createElement('canvas');
      m.width = cols; m.height = rows;
      const g = m.getContext('2d', { willReadFrequently: true });
      const small = W < 760;
      const sy = cw / ch; // a cell is taller than it is wide: squash the drawing so the mark keeps its shape
      // the >_ mark from favicon.svg (a 64-unit box: chevron 15,22 28,32 15,42 and the bar 34,44 to 49,44), drawn thicker
      const markW = small ? W * 0.5 : Math.min(W * 0.3, H * 0.8); // on screen, chevron's left to the bar's right
      const k = markW / 38 / cw;                                     // drawing units per mark unit
      const cx = (small ? W * 0.62 : W * 0.78) / cw, cy = (small ? H * 0.24 : H * 0.42) / cw;
      g.save();
      g.scale(1, sy);
      g.translate(cx - 32 * k, cy - 33 * k);
      g.scale(k, k);
      g.lineWidth = 8.5; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.strokeStyle = '#f00'; g.beginPath(); g.moveTo(13, 21); g.lineTo(28, 32); g.lineTo(13, 43); g.stroke();
      g.strokeStyle = '#0f0'; g.beginPath(); g.moveTo(35, 44); g.lineTo(50, 44); g.stroke();
      g.restore();
      const d = g.getImageData(0, 0, cols, rows).data;
      mask = new Float32Array(cols * rows); maskU = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) { mask[i] = d[i * 4] / 255; maskU[i] = d[i * 4 + 1] / 255; }
    }

    function resize() {
      const r = field.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
      field.width = Math.round(W * dpr); field.height = Math.round(H * dpr);
      fs = W < 760 ? 10 : 13;
      cw = fs * 0.62; ch = fs * 1.25;
      cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${fs}px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'top';
      buildMask();
    }

    // cheap smooth noise from a few sines: enough for a slow drifting field
    const noise = (x, y, t) => (Math.sin(x * 0.21 + t * 0.7) + Math.sin(y * 0.33 - t * 0.5) + Math.sin((x + y) * 0.13 + t * 0.35) + Math.sin(Math.hypot(x - 40, y - 20) * 0.18 - t)) * 0.125 + 0.5;

    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      if (now - last < 33) return; // about 30 frames a second is plenty for text
      last = now;
      draw((now - t0) / 1000);
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      mouse.sx += (mouse.x - mouse.sx) * 0.18; mouse.sy += (mouse.y - mouse.sy) * 0.18;
      const R = W < 760 ? 90 : 150;
      const intro = reduced ? 1 : clamp(t / 1.4);
      const caretOn = reduced || t % 1.1 < 0.75;
      const greys = Array.from({ length: BUCKETS }, () => []), blues = Array.from({ length: BUCKETS }, () => []);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const lens = clamp(1 - Math.hypot(x * cw - mouse.sx, y * ch - mouse.sy) / R);
          const u = caretOn ? maskU[i] : 0;
          const m = Math.max(mask[i], u) * intro;
          const n = noise(x, y, t);
          let v = m * 0.7 + n * 0.34 + lens * 0.5;
          if (v < 0.13 && lens === 0) continue;
          v = clamp(v);
          let c = RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))];
          if (lens > 0.35 && Math.random() < lens * 0.5) c = GLITCH[(Math.random() * GLITCH.length) | 0];
          else if (m > 0 && m < 1 && Math.random() < (1 - intro) * 0.6) c = GLITCH[(Math.random() * GLITCH.length) | 0];
          const isBlue = m > 0.45 || lens > 0.25;
          const k = Math.min(BUCKETS - 1, Math.floor((isBlue ? Math.max(m * 0.7 + n * 0.3, lens) : v) * BUCKETS));
          (isBlue ? blues : greys)[k].push(c, x * cw, y * ch);
        }
      }
      for (let k = 0; k < BUCKETS; k++) {
        ctx.fillStyle = colours[k].grey; const g = greys[k];
        for (let j = 0; j < g.length; j += 3) ctx.fillText(g[j], g[j + 1], g[j + 2]);
        ctx.fillStyle = colours[k].blue; const b = blues[k];
        for (let j = 0; j < b.length; j += 3) ctx.fillText(b[j], b[j + 1], b[j + 2]);
      }
    }

    const hero = field.parentElement;
    hero.addEventListener('pointermove', (e) => {
      const r = field.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (!mouse.active) { mouse.sx = mouse.x; mouse.sy = mouse.y; mouse.active = true; }
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; mouse.active = false; });

    const start = () => {
      resize();
      if (reduced) { draw(10); return; }
      new IntersectionObserver(([e]) => {
        const want = e.isIntersecting && !document.hidden;
        if (want && !running) { running = true; requestAnimationFrame(frame); }
        if (!want) running = false;
      }).observe(field);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) running = false;
        else if (!running) { running = true; requestAnimationFrame(frame); }
      });
      requestAnimationFrame(frame);
    };
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (reduced) draw(10); }, 120); });
    (document.fonts ? document.fonts.load('700 40px "JetBrains Mono"').then(() => document.fonts.ready) : Promise.resolve()).then(start, start);
  }

  /* ------------------------------------------------------------ the prompt types itself */
  const typed = $('#typed');
  if (typed && !reduced) {
    const word = typed.textContent; typed.textContent = '';
    let i = 0;
    setTimeout(function step() { typed.textContent = word.slice(0, ++i); if (i < word.length) setTimeout(step, 70 + Math.random() * 60); }, 450);
  }

  /* ------------------------------------------------------------ the bar: solid once scrolled, the section you are in */
  const bar = $('#bar');
  const onScrollBar = () => bar.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onScrollBar, { passive: true }); onScrollBar();
  const navLinks = $$('.bar__nav a');
  const sections = navLinks.map((a) => $(a.getAttribute('href')));
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => s && navObs.observe(s));

  /* ------------------------------------------------------------ work: each card settles back as the next one covers it */
  const cards = $$('.proj');
  const wide = matchMedia('(min-width: 1101px)');
  function stackCards() {
    if (!wide.matches || reduced) { cards.forEach((c) => { c.style.transform = ''; c.style.filter = ''; }); return; }
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      if (!next) { c.style.transform = ''; c.style.filter = ''; return; }
      const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      const p = clamp((a.bottom - b.top) / a.height);
      c.style.transform = `scale(${1 - p * 0.06})`;
      c.style.filter = `brightness(${1 - p * 0.45})`;
    });
  }

  /* ------------------------------------------------------------ about: the sentence lights up word by word as you read */
  const big = $('[data-reveal]');
  let words = [];
  if (big) {
    const keys = new Set(['economics,', 'costs.', 'control,', 'camera.']);
    words = big.textContent.trim().split(/\s+/).map((w) => {
      const s = document.createElement('span'); s.className = 'w' + (keys.has(w) ? ' is-key' : ''); s.textContent = w; return s;
    });
    big.textContent = '';
    words.forEach((s, i) => { big.append(s); if (i < words.length - 1) big.append(' '); });
    if (reduced) words.forEach((s) => s.classList.add('is-on'));
  }
  function revealWords() {
    if (!big || reduced) return;
    const r = big.getBoundingClientRect(), vh = innerHeight;
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    const n = Math.round(p * words.length);
    words.forEach((s, i) => s.classList.toggle('is-on', i < n));
  }

  let ticking = false;
  const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { stackCards(); revealWords(); ticking = false; }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  /* ------------------------------------------------------------ the terminal */
  const term = $('#term'), out = $('#term-out'), form = $('#term-form'), input = $('#term-in');
  const YT = 'https://www.youtube.com/@DiegoSGDev';
  const LINKS = {
    youtube: YT, github: 'https://github.com/diegosg-dev', x: 'https://x.com/DiegoSGDev',
    frond: 'https://frond.academy', vpsagent: 'https://vpsagent.sgdev.es', subscribe: YT + '?sub_confirmation=1',
  };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const a = (href, label) => `<a href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(label || href.replace(/^https?:\/\/|^mailto:/, ''))}</a>`;
  const goto = (id) => () => { close(); setTimeout(() => $(id).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 60); return 'scrolling to ' + id.slice(1) + '…'; };
  const openLink = (k) => () => { window.open(LINKS[k], '_blank', 'noopener'); return 'opening ' + a(LINKS[k]); };

  const CMDS = {
    help: () => [
      '<span class="hl">whoami</span>      who runs this site',
      '<span class="hl">ls</span>          the projects',
      '<span class="hl">frond</span>       <span class="hl">arbor</span>       <span class="hl">vpsagent</span>',
      '<span class="hl">videos</span>      the latest videos',
      '<span class="hl">subscribe</span>   open the YouTube subscribe page',
      '<span class="hl">email</span>       <span class="hl">github</span>      <span class="hl">x</span>      <span class="hl">youtube</span>',
      '<span class="hl">cd</span> work|channel|about|contact',
      '<span class="hl">clear</span>       <span class="hl">exit</span>',
    ].join('\n'),
    whoami: () => 'diego, economics student.\nbuilds AI tools, runs them on a $5 VPS, and films what the models cost.',
    ls: () => `<span class="hl">frond/</span>      python on a skill tree           live\n<span class="hl">arbor/</span>      any model, your own key          in progress\n<span class="hl">vpsagent/</span>   a $5 vps for your ai agent       open source`,
    frond: () => `Frond: grow real coding skills.\n106 python lessons in 5 branches, graded by real CPython in the browser.\nfirst branch free. ${a(LINKS.frond)}`,
    arbor: () => 'Arbor: your key never leaves the browser.\nchat with OpenRouter, OpenAI, Anthropic, Google or your own endpoint.\ncouncil mode: three models answer, check each other, one merges.\nno public build yet.',
    vpsagent: () => `VPSAgent: give your AI agent a $5 VPS, safely.\n32 MCP tools, human approvals, zero docker socket. AGPL-3.0.\n${a(LINKS.vpsagent)}  ${a('https://github.com/VPSAgent/vpsagent', 'github')}`,
    videos: () => [
      ['193119Kxsk4', '22 nov', 'You’re choosing the wrong AI model for the job'],
      ['a2loRL1znJo', '23 nov', 'Why the “cheaper” AI model costs 6× more', 1],
      ['bWEi3QkmIa0', '16 nov', 'The real AI war isn’t about models anymore'],
      ['ZqNycCxplr4', '11 nov', 'How long until the best AI runs on your desk?'],
      ['mTkIAemrIIg', '9 nov', 'What if your software had only one user?'],
    ].map(([id, d, t, s]) => `${d.padEnd(7)} ${a(`https://www.youtube.com/${s ? 'shorts/' : 'watch?v='}${id}`, t)}`).join('\n'),
    email: () => `write to ${a('mailto:hello@sgdev.es', 'hello@sgdev.es')}`,
    contact: () => CMDS.email(),
    projects: () => CMDS.ls(), work: goto('#work'), channel: goto('#channel'), about: goto('#about'),
    github: openLink('github'), x: openLink('x'), youtube: openLink('youtube'), subscribe: openLink('subscribe'),
    clear: () => { out.innerHTML = ''; return null; },
    exit: () => { close(); return null; },
    sudo: () => 'nice try. this incident has been reported to /dev/null.',
  };
  const NAMES = Object.keys(CMDS);
  const hist = []; let hi = 0, opener = null;

  function print(html, cls) { const p = document.createElement('p'); if (cls) p.className = cls; p.innerHTML = html; out.append(p); out.scrollTop = out.scrollHeight; }
  function run(raw) {
    const line = raw.trim(); if (!line) return;
    print(`<span class="blue">$</span> ${esc(line)}`, 'in');
    hist.push(line); hi = hist.length;
    let [cmd, ...args] = line.toLowerCase().split(/\s+/);
    if (cmd === 'cd' || cmd === 'goto' || cmd === 'open') cmd = (args[0] || '').replace(/[~/.]/g, '') || 'help';
    if (cmd === 'cat' || cmd === 'man') cmd = (args[0] || 'help').replace(/\/$/, '');
    const fn = CMDS[cmd];
    const res = fn ? fn(args) : `command not found: ${esc(cmd)}. type <span class="hl">help</span>.`;
    if (res) print(res);
  }
  function open(e) {
    opener = e && e.currentTarget instanceof HTMLElement ? e.currentTarget : document.activeElement;
    term.hidden = false; document.body.style.overflow = 'hidden';
    if (!out.childElementCount) print('sgdev.es terminal. type <span class="hl">help</span> for commands.');
    setTimeout(() => input.focus(), 20);
  }
  function close() {
    if (term.hidden) return;
    term.hidden = true; document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  }
  $$('[data-term-open]').forEach((b) => b.addEventListener('click', open));
  $$('[data-term-close]').forEach((b) => b.addEventListener('click', close));
  term.addEventListener('click', (e) => { if (e.target === term) close(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value.trim().toLowerCase(); if (!v) return;
      const hits = NAMES.filter((n) => n.startsWith(v));
      if (hits.length === 1) input.value = hits[0];
      else if (hits.length > 1) print(hits.join('   '));
    }
  });
  term.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab' && document.activeElement !== input) { e.preventDefault(); input.focus(); }
  });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      if (term.hidden) { e.preventDefault(); open(); }
    }
  });
})();
