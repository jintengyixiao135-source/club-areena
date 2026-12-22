/* motion.js — 動き専用。<html class="mo"> が付いているときだけ動く */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('mo')) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease4 = k => 1 - Math.pow(1 - k, 4);
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* 見出しを行ごとに分割 */
  $$('.split').forEach(el => {
    const parts = el.innerHTML.trim().split(/<br\s*\/?>/i);
    el.innerHTML = parts.map((p, i) => `<span class="ln"><span class="li" style="--i:${i}">${p}</span></span>`).join('');
  });

  const once = (els, cb, opt = { threshold: .15, rootMargin: '0px 0px -6% 0px' }) => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); }
    }), opt);
    els.forEach(e => io.observe(e));
  };
  once($$('.rv'), e => e.classList.add('on'));
  /* clip-path で隠した写真は自分自身を監視できないので、親を見張って開く */
  const wipeParents = [...new Set($$('.wipe').map(w => w.parentElement))];
  once(wipeParents, p => $$(':scope > .wipe', p).forEach(w => w.classList.add('on')), { threshold: .05 });
  once($$('.split').filter(e => !e.closest('.hero')), e => e.classList.add('on'), { threshold: .3 });

  /* 数字のカウントアップ(進行率は0〜1にクランプ) */
  function count(el, dur = 1600) {
    const to = parseFloat(el.dataset.count);
    const fmt = v => Math.round(v).toLocaleString('en-US');
    const t0 = performance.now();
    const step = now => {
      const k = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(to * ease4(k));
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    };
    requestAnimationFrame(step);
  }
  once($$('[data-count]'), count, { threshold: .7 });

  /* 進捗バー + ヒーローの視差 */
  const prog = document.createElement('div'); prog.className = 'prog'; document.body.appendChild(prog);
  const bg = $('.hero .bg');
  let tick = false;
  const update = () => {
    tick = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.scale = (max > 0 ? clamp(scrollY / max, 0, 1) : 0) + ' 1';
    if (bg && scrollY < innerHeight * 1.3) bg.style.translate = `0 ${(scrollY * .14).toFixed(1)}px`;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  /* キャスト写真をゆっくり自動で流す(触ると止まり、離すと再開) */
  (function autoRail() {
    const rail = $('#rail'); if (!rail) return;
    [...rail.children].forEach(c => rail.appendChild(c.cloneNode(true)));
    rail.classList.add('auto');
    let paused = false, vis = false, half = 0, resume;
    const measure = () => { half = rail.scrollWidth / 2; };
    addEventListener('load', measure); addEventListener('resize', measure); measure();
    const hold = () => { paused = true; clearTimeout(resume); resume = setTimeout(() => { paused = false; }, 2500); };
    ['pointerdown', 'touchstart', 'wheel'].forEach(ev => rail.addEventListener(ev, hold, { passive: true }));
    rail.addEventListener('scroll', () => { if (half && rail.scrollLeft >= half) rail.scrollLeft -= half; }, { passive: true });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: .2 }).observe(rail);
    let pos = 0;
    (function loop() {
      if (vis && !paused && !document.hidden) { pos = rail.scrollLeft + .55; rail.scrollLeft = pos; }
      requestAnimationFrame(loop);
    })();
  })();

  /* マグネットボタン(PCのみ) */
  if (fine) $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.translate = `${clamp(dx * .14, -8, 8)}px ${clamp(dy * .22, -5, 5)}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });

  /* ヒーローに漂う金の粒 */
  function particles() {
    const hero = $('.hero'), anchor = $('.hero-in'); if (!hero || !anchor) return;
    const c = document.createElement('canvas'); c.className = 'pt'; hero.insertBefore(c, anchor);
    const ctx = c.getContext('2d'); const dpr = Math.min(2, devicePixelRatio || 1);
    let W = 0, H = 0, ps = [], vis = true;
    const mk = init => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .5 + Math.random() * 1.4,
      vy: -(.1 + Math.random() * .3), vx: (Math.random() - .5) * .15, ph: Math.random() * 6.28, sp: .01 + Math.random() * .02 });
    const resize = () => {
      const r = hero.getBoundingClientRect(); W = r.width; H = r.height;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ps = Array.from({ length: clamp(Math.round(W / 18), 20, 50) }, () => mk(true));
    };
    resize(); addEventListener('resize', resize);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) loop(); }).observe(hero);
    function loop() {
      if (!vis) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.ph += p.sp; p.y += p.vy; p.x += p.vx + Math.sin(p.ph) * .1;
        if (p.y < -10) Object.assign(p, mk(false));
        const a = .2 + .5 * (.5 + .5 * Math.sin(p.ph * 2));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(226,196,255,${a})`); g.addColorStop(1, 'rgba(226,196,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  /* 幕開け */
  let started = false;
  const start = () => {
    if (started) return; started = true;
    const intro = $('#intro');
    if (intro) { intro.classList.add('out'); setTimeout(() => intro.remove(), 1100); }
    root.classList.add('go');
    $$('.hero .split').forEach(h => h.classList.add('on'));
    particles();
  };
  const go = () => setTimeout(start, 2400); // 大きなロゴをしっかり見せてから幕を抜ける
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  setTimeout(start, 5000); // 保険：読み込みが遅くても必ず開始
})();
