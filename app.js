(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const btn = $('presentBtn'), screen = $('screen'), film = $('film'), intro = $('intro');
  const finale = $('finale'), controls = $('controls'), bar = $('bar'), barFill = $('barFill');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 150) : ms));
  let started = false;

  /* ---------------- snow ---------------- */
  const snow = $('snow'), sctx = snow.getContext('2d');
  let flakes = [], snowOn = true, dpr = 1;
  function sizeCanvas(c) { dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = innerWidth * dpr; c.height = innerHeight * dpr; }
  function makeFlakes() {
    const n = Math.round(Math.min(160, innerWidth * innerHeight / 9000));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 1.8 + .5, s: Math.random() * .5 + .25, w: Math.random() * Math.PI * 2, o: Math.random() * .5 + .35
    }));
  }
  function drawSnow() {
    if (!snowOn) return;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.y += f.s * (f.r * .6 + .4); f.w += .01; f.x += Math.sin(f.w) * .3;
      if (f.y > innerHeight + 4) { f.y = -4; f.x = Math.random() * innerWidth; }
      sctx.globalAlpha = f.o; sctx.fillStyle = '#fffbf2';
      sctx.beginPath(); sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); sctx.fill();
    }
    requestAnimationFrame(drawSnow);
  }
  function setSnow(on) { if (on && !snowOn) { snowOn = true; requestAnimationFrame(drawSnow); } else if (!on) { snowOn = false; sctx.clearRect(0, 0, snow.width, snow.height); } }

  /* ---------------- sparkle burst ---------------- */
  const sparks = $('sparks'), pctx = sparks.getContext('2d');
  let parts = [], sparking = false;
  const golds = ['#fff4d6', '#ffdfa0', '#f3c76f', '#e9b85a', '#ffffff', '#f6b9c4'];
  function burst(x, y) {
    if (reduced) return;
    const n = 170;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.3;
      const v = 4 + Math.random() * 11;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 70 + Math.random() * 60,
        r: Math.random() * 2.6 + 1, star: Math.random() < .25, c: golds[(Math.random() * golds.length) | 0], spin: Math.random() * 6 });
    }
    if (!sparking) { sparking = true; requestAnimationFrame(drawSparks); }
  }
  function star(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r * 1.9; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawSparks() {
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pctx.clearRect(0, 0, innerWidth, innerHeight);
    pctx.globalCompositeOperation = 'lighter';
    parts = parts.filter((p) => p.life < p.max);
    for (const p of parts) {
      p.life++; p.vx *= .975; p.vy = p.vy * .975 + .14; p.x += p.vx; p.y += p.vy;
      const t = p.life / p.max, a = t < .1 ? t * 10 : 1 - Math.pow(t, 2);
      pctx.globalAlpha = Math.max(0, a) * (0.6 + .4 * Math.sin(p.life * .5 + p.spin));
      pctx.fillStyle = p.c;
      if (p.star) star(pctx, p.x, p.y, p.r, p.life * .05 + p.spin);
      else { pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); pctx.fill(); }
    }
    if (parts.length) requestAnimationFrame(drawSparks); else { sparking = false; pctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function onResize() { sizeCanvas(snow); sizeCanvas(sparks); makeFlakes(); }
  addEventListener('resize', onResize); onResize(); requestAnimationFrame(drawSnow);

  /* ---------------- a soft chime on opening ---------------- */
  let actx;
  function chime() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const now = actx.currentTime, out = actx.createGain();
      out.gain.value = .12; out.connect(actx.destination);
      [1568, 2093, 2637, 3136, 4186].forEach((f, i) => {
        const t = now + .55 + i * .085, o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + 1.6);
        o.connect(g).connect(out); o.start(t); o.stop(t + 1.7);
      });
    } catch (e) { /* no audio: carry on */ }
  }

  /* ---------------- film placement ---------------- */
  function rectOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  function setRect(el, l, t, w, h) { Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' }); }
  function fullRect() { return [0, 0, innerWidth, innerHeight]; }

  async function growScreen(from) {
    screen.hidden = false;
    screen.classList.remove('paused', 'show-ui');
    const w0 = Math.max(80, from.w * .9), h0 = w0 * 9 / 16;
    setRect(screen, from.x - w0 / 2, from.y - h0 / 2, w0, h0);
    screen.style.transform = 'scale(.25)'; screen.style.opacity = '0';
    screen.getBoundingClientRect();
    const dur = reduced ? 1 : 1100;
    screen.style.transition = `left ${dur}ms cubic-bezier(.65,0,.2,1), top ${dur}ms cubic-bezier(.65,0,.2,1), width ${dur}ms cubic-bezier(.65,0,.2,1), height ${dur}ms cubic-bezier(.65,0,.2,1), border-radius ${dur}ms, box-shadow ${dur}ms, transform 500ms cubic-bezier(.16,1,.3,1), opacity 300ms`;
    screen.style.transform = 'scale(1)'; screen.style.opacity = '1';
    // first lift it out of the box, then open to full frame
    setRect(screen, from.x - w0 / 2, from.y - h0 * 1.4, w0, h0);
    await wait(420);
    screen.classList.add('full');
    setRect(screen, ...fullRect());
    await wait(dur);
    screen.style.transition = 'none';
    screen.style.inset = '0'; screen.style.width = screen.style.height = '100%'; screen.style.left = screen.style.top = '0';
  }

  /* ---------------- controls ---------------- */
  let uiTimer;
  function showUI() { screen.classList.add('show-ui'); clearTimeout(uiTimer); uiTimer = setTimeout(() => { if (!film.paused) screen.classList.remove('show-ui'); }, 2600); }
  screen.addEventListener('click', (e) => {
    if (controls.contains(e.target)) return;
    if (!screen.classList.contains('show-ui')) showUI();
    else { film.paused ? film.play() : film.pause(); showUI(); }
  });
  $('btnPlay').addEventListener('click', () => { film.paused ? film.play() : film.pause(); showUI(); });
  film.addEventListener('play', () => { screen.classList.remove('paused'); $('btnPlay').setAttribute('aria-label', 'Pause'); });
  film.addEventListener('pause', () => { screen.classList.add('paused'); $('btnPlay').setAttribute('aria-label', 'Play'); screen.classList.add('show-ui'); });
  film.addEventListener('timeupdate', () => { if (film.duration) barFill.style.width = (film.currentTime / film.duration * 100) + '%'; });
  bar.addEventListener('click', (e) => { const r = bar.getBoundingClientRect(); if (film.duration) film.currentTime = (e.clientX - r.left) / r.width * film.duration; showUI(); });
  const canFS = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const enterFS = (el) => (el.requestFullscreen || el.webkitRequestFullscreen || (() => Promise.reject())).call(el);
  $('btnFull').addEventListener('click', () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (canFS) Promise.resolve(enterFS(screen)).catch(() => {});
    else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
  });

  film.addEventListener('ended', async () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    body.classList.remove('playing'); body.classList.add('ended');
    screen.style.transition = 'opacity 1.2s ease'; screen.style.opacity = '0';
    setSnow(true);
    await wait(1100);
    screen.hidden = true; finale.hidden = false;
  });
  $('btnAgain').addEventListener('click', () => {
    finale.hidden = true; body.classList.remove('ended'); body.classList.add('playing');
    screen.hidden = false; screen.style.transition = 'opacity .6s ease'; screen.getBoundingClientRect(); screen.style.opacity = '1';
    film.currentTime = 0; film.play(); setSnow(false);
  });

  /* ---------------- unwrap ---------------- */
  async function unwrap() {
    if (started) return; started = true;
    // Unlock playback with sound inside the tap itself (needed on iPhone), then hold at the start.
    film.muted = false;
    const p = film.play();
    if (p && p.then) p.then(() => { if (!body.classList.contains('playing')) { film.pause(); film.currentTime = 0; } }).catch(() => {});
    if (canFS && matchMedia('(pointer:coarse)').matches) Promise.resolve(enterFS(document.documentElement)).catch(() => {});
    chime();
    btn.setAttribute('aria-disabled', 'true');

    body.classList.add('shake');
    await wait(480);
    body.classList.remove('shake');
    body.classList.add('opening', 'untie');
    await wait(520);
    const glow = rectOf(document.querySelector('.glow-plane'));
    const beams = $('beams');
    beams.style.left = glow.x + 'px'; beams.style.top = glow.y + 'px';
    body.classList.add('lidoff');
    burst(glow.x, glow.y);
    await wait(650);
    body.classList.add('unfold');
    await wait(350);
    await growScreen(glow);
    intro.style.visibility = 'hidden';
    body.classList.add('playing');
    setSnow(false);
    film.currentTime = 0;
    screen.classList.remove('paused', 'show-ui');
    film.play().catch(() => { screen.classList.add('paused', 'show-ui'); });
    screen.classList.add('live');
    screen.classList.add('hint-turn'); setTimeout(() => screen.classList.remove('hint-turn'), 6000);
  }
  btn.addEventListener('click', unwrap);
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unwrap(); } });

  // handy for testing: ?t=80 jumps the film near the end once opened
  const q = new URLSearchParams(location.search);
  if (q.has('t')) film.addEventListener('playing', function once() { if (!body.classList.contains('playing')) return; film.removeEventListener('playing', once); film.currentTime = +q.get('t'); });
})();
