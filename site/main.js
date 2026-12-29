/* The scenes are short runs of pictures rendered in 3D (img/scene/<name>/00.webp to 47.webp). Scrolling picks the picture. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = navigator.connection && navigator.connection.saveData;

  /* the opening film and the silent loops of the promos: fetched only when shown, and resting while off screen */
  const films = [...document.querySelectorAll('.film video, [data-play=film] video')];
  const seen = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.src) v.src = v.dataset.src;
    v.play().catch(() => {}); // the poster stays when a browser refuses
  }));
  if (!still && !saving) films.forEach((v) => seen.observe(v));

  /* promos: a click opens the whole film with sound; the sketches move while pointed at. Without this, the link opens the file */
  const player = document.querySelector('.player'), screen = player.querySelector('video'); let from;
  document.querySelectorAll('[data-play]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !player.showModal) return;
      e.preventDefault(); from = a;
      player.setAttribute('aria-label', a.getAttribute('aria-label').replace(/^Play /, ''));
      screen.src = a.getAttribute('href'); player.showModal(); document.documentElement.style.overflow = 'hidden';
      films.forEach((v) => v.pause()); screen.play().catch(() => {});
    });
    if (a.dataset.play !== 'sketch' || still || saving) return;
    const v = a.querySelector('video');
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); });
    a.addEventListener('pointerleave', () => v.pause());
  });
  player.querySelector('button').addEventListener('click', () => player.close());
  player.addEventListener('close', () => {
    screen.pause(); screen.removeAttribute('src'); screen.load(); document.documentElement.style.overflow = ''; from.focus({ preventScroll: true });
    films.forEach((v) => { if (v.src) { seen.unobserve(v); seen.observe(v); } }); // the loops on screen carry on
  });

  /* the menu stays in view over the opening and the projects, and steps aside while one section slides away, so it never crosses a name */
  const bar = document.querySelector('.top'), after = document.querySelector('.side'), parts = document.querySelectorAll('.hero, .chapter');
  const pinBar = () => {
    bar.classList.toggle('is-fixed', !!after && after.getBoundingClientRect().top > 70);
    bar.classList.toggle('is-away', scrollY > 0 && [...parts].some((e) => { const b = e.getBoundingClientRect().bottom; return b > 8 && b < innerHeight * .97; }));
  };
  addEventListener('scroll', pinBar, { passive: true }); pinBar();

  if (still || saving) return; // every scene already shows its last picture

  const COUNT = 48;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const STEP = small ? 2 : 1; // phones fetch every other picture
  const clamp = (v) => Math.min(1, Math.max(0, v));

  const scenes = [...document.querySelectorAll('[data-scene]')].map((el) => {
    const box = el.querySelector('.scene'), img = box.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    return { el, box, canvas, ctx: canvas.getContext('2d'), name: el.dataset.scene, pics: [], at: null, drawn: -1, live: false };
  });

  /* fetched a screen and a half before it is needed: first a coarse set, then the pictures in between */
  function load(s) {
    if (s.asked) return; s.asked = true;
    const all = []; for (let i = COUNT - 1; i >= 0; i -= STEP) all.push(i);
    const order = [...all.filter((_, k) => k % 4 === 0), ...all.filter((_, k) => k % 4 !== 0)];
    const next = async () => {
      const i = order.shift(); if (i === undefined) return;
      const p = new Image(); p.src = `img/scene/${s.name}/${String(i).padStart(2, '0')}.webp`;
      try { await p.decode(); s.pics[i] = p; s.drawn = -1; wake(); } catch { /* a missing picture is skipped */ }
      return next();
    };
    Promise.all([next(), next(), next(), next()]);
  }
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(scenes.find((s) => s.el === e.target)); near.unobserve(e.target); } }), { rootMargin: '150% 0px' });
  scenes.forEach((s) => near.observe(s.el));

  function goal(s) {
    const r = s.el.getBoundingClientRect(), vh = innerHeight;
    if (s.name === 'bye') return clamp((vh - r.top - r.height * .35) / (r.height * .65));
    return clamp((vh * .35 - r.top) / (r.height - vh * .9)); // starts as the chapter comes in, done shortly before it leaves
  }
  function closest(s, f) { for (let d = 0; d < COUNT; d++) { if (s.pics[f - d]) return f - d; if (s.pics[f + d]) return f + d; } return -1; }

  let raf = 0;
  function tick() {
    raf = 0; let busy = false;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) { s.at = null; continue; }
      const g = goal(s); if (s.name === 'lessphone') s.el.style.setProperty('--p', g.toFixed(3)); s.at = s.at === null ? g : s.at + (g - s.at) * .16; // eases after the scroll wheel
      if (Math.abs(g - s.at) > .0008) busy = true; else s.at = g;
      const f = closest(s, Math.round(s.at * (COUNT - 1))); if (f < 0 || f === s.drawn) continue;
      s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height); s.ctx.drawImage(s.pics[f], 0, 0, s.canvas.width, s.canvas.height); s.drawn = f;
      if (!s.live) { s.box.append(s.canvas); s.box.classList.add('is-live'); s.live = true; }
    }
    if (busy) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); wake();
})();
