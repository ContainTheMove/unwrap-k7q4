(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const btn = $('presentBtn'), theatre = $('theatre'), intro = $('intro');
  const cine = $('cine'), idle = $('idle'), full = $('full'), htmlFilm = $('film');
  const UNWRAP_S = 8;            // length of the Blender unwrap at the start of full.mp4
  let film = htmlFilm, live = false, cineMode = false, upright = false;
  const gate = $('gate');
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

  /* ---------------- rising gold dust ---------------- */
  const sparks = $('sparks'), pctx = sparks.getContext('2d');
  let parts = [], sparking = false, emitter = null;
  const golds = ['#fff4d6', '#ffdfa0', '#f3c76f', '#ffe9b8', '#ffffff'];
  function emit(x, y, w, ms) {
    if (reduced) return;
    emitter = { x, y, w, until: performance.now() + ms };
    if (!sparking) { sparking = true; requestAnimationFrame(drawSparks); }
  }
  function spawn() {
    if (!emitter || performance.now() > emitter.until) { emitter = null; return; }
    for (let i = 0; i < 3; i++) parts.push({
      x: emitter.x + (Math.random() - .5) * emitter.w, y: emitter.y + (Math.random() - .5) * 6,
      vx: (Math.random() - .5) * .5, vy: -(.6 + Math.random() * 1.8), life: 0, max: 90 + Math.random() * 90,
      r: Math.random() * 1.7 + .5, star: Math.random() < .14, c: golds[(Math.random() * golds.length) | 0], ph: Math.random() * 6
    });
  }
  function star(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r * 2.2; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawSparks() {
    spawn();
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pctx.clearRect(0, 0, innerWidth, innerHeight);
    pctx.globalCompositeOperation = 'lighter';
    parts = parts.filter((p) => p.life < p.max);
    for (const p of parts) {
      p.life++; p.ph += .08; p.x += p.vx + Math.sin(p.ph) * .35; p.y += p.vy; p.vy *= .992;
      const t = p.life / p.max, a = t < .15 ? t / .15 : 1 - Math.pow((t - .15) / .85, 1.6);
      pctx.globalAlpha = Math.max(0, a) * (.65 + .35 * Math.sin(p.ph * 2));
      pctx.fillStyle = p.c;
      if (p.star) star(pctx, p.x, p.y, p.r, p.ph * .3);
      else { pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); pctx.fill(); }
    }
    if (parts.length || emitter) requestAnimationFrame(drawSparks); else { sparking = false; pctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------------- theatre geometry ---------------- */
  // Final state: the stage opening is the film frame, fitted to the screen.
  let final = { x: 0, y: 0, w: 0, h: 0 };
  function layoutTheatre() {
    const vw = innerWidth, vh = innerHeight;
    let w = vw, h = vw * 9 / 16;
    if (h > vh) { h = vh; w = vh * 16 / 9; }
    final = { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
    Object.assign(theatre.style, { left: final.x + 'px', top: final.y + 'px', width: w + 'px', height: h + 'px' });
    theatre.style.setProperty('--ow', w + 'px');
  }
  function startTransform(box) {
    // whole theatre (arch included) is ~1.24x the opening wide; start it as wide as the present, standing on it
    const k = Math.min(.9, (box.w * 1.75) / (final.w * 1.24));
    const cx = box.x, bottom = box.y;
    const x = cx - (final.w * k) / 2, y = bottom - (final.h * 1.12) * k;
    return `translate(${x - final.x}px, ${y - final.y}px) scale(${k})`;
  }
  function onResize() {
    sizeCanvas(snow); sizeCanvas(sparks); makeFlakes(); layoutTheatre();
  }
  addEventListener('resize', onResize); onResize(); requestAnimationFrame(drawSnow);

  /* ---------------- music-box chime as the lid lifts ---------------- */
  let actx;
  function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (e) {} }
  function chime(delay = 0) {
    if (!actx) return;
    try {
      const now = actx.currentTime + delay, out = actx.createGain();
      out.gain.value = .1; out.connect(actx.destination);
      // G major arpeggio up, with a soft upper partial: a little music box
      [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => {
        const t = now + i * .11;
        [1, 2.01].forEach((m, j) => {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = 'sine'; o.frequency.value = f * m;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(j ? .12 : .5, t + .008);
          g.gain.exponentialRampToValueAtTime(.0004, t + 1.8);
          o.connect(g).connect(out); o.start(t); o.stop(t + 1.9);
        });
      });
    } catch (e) {}
  }

  /* ---------------- controls ---------------- */
  let uiTimer;
  function showUI() { body.classList.add('show-ui'); clearTimeout(uiTimer); uiTimer = setTimeout(() => { if (!film.paused) body.classList.remove('show-ui'); }, 2600); }
  function tapDuringFilm() {
    if (!live) return;
    if (!body.classList.contains('show-ui')) showUI();
    else { film.paused ? film.play() : film.pause(); showUI(); }
  }
  theatre.addEventListener('click', tapDuringFilm);
  $('btnPlay').addEventListener('click', () => { film.paused ? film.play() : film.pause(); showUI(); });
  [htmlFilm, full].forEach((v) => {
    v.addEventListener('play', () => { if (v !== film) return; body.classList.remove('paused'); $('btnPlay').setAttribute('aria-label', 'Pause'); });
    v.addEventListener('pause', () => {
      if (v !== film || !live || v.ended) return;
      body.classList.add('paused', 'show-ui'); $('btnPlay').setAttribute('aria-label', 'Play');
    });
    v.addEventListener('timeupdate', () => { if (v === film && film.duration) barFill.style.width = (film.currentTime / film.duration * 100) + '%'; });
    v.addEventListener('ended', () => { if (v === film) curtainCall(); });
  });
  bar.addEventListener('click', (e) => { const r = bar.getBoundingClientRect(); if (film.duration) film.currentTime = (e.clientX - r.left) / r.width * film.duration; showUI(); });
  const canFS = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const enterFS = (el) => (el.requestFullscreen || el.webkitRequestFullscreen || (() => Promise.reject())).call(el);
  $('btnFull').addEventListener('click', () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (canFS) Promise.resolve(enterFS(document.documentElement)).catch(() => {});
    else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
  });

  /* ---------------- curtain call ---------------- */
  async function curtainCall() {
    live = false; body.classList.remove('show-ui', 'paused');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (film === full) {
      body.classList.remove('playing'); body.classList.add('ended');
      cine.style.transition = 'opacity 1.4s ease'; cine.style.opacity = '0';
      intro.style.visibility = 'hidden'; body.classList.remove('cine-mode'); setSnow(true);
      await wait(1300);
      cine.hidden = true; finale.hidden = false;
      return;
    }
    theatre.classList.remove('live', 'house');
    await wait(400);
    theatre.classList.remove('open');          // curtains close on the last chord
    await wait(2200);
    body.classList.remove('playing'); body.classList.add('ended');
    theatre.style.transition = 'opacity 1.2s ease'; theatre.style.opacity = '0';
    setSnow(true);
    await wait(1000);
    theatre.hidden = true; finale.hidden = false;
  }
  $('btnAgain').addEventListener('click', async () => {
    finale.hidden = true; body.classList.remove('ended'); body.classList.add('playing');
    if (film === full) {
      body.classList.add('cine-mode'); cine.hidden = false; cine.getBoundingClientRect();
      cine.style.transition = 'opacity .8s ease'; cine.style.opacity = '1';
      setSnow(false); full.currentTime = UNWRAP_S; full.play().catch(() => {}); live = true;
      return;
    }
    theatre.hidden = false; theatre.style.transition = 'opacity .8s ease'; theatre.getBoundingClientRect(); theatre.style.opacity = '1';
    setSnow(false);
    film.currentTime = 0;
    film.play().catch(() => {});
    await wait(500);
    theatre.classList.add('open', 'live'); live = true;
    await wait(1900);
    theatre.classList.add('house');
  });

  /* ---------------- unwrap ---------------- */
  function askToTurn() {
    body.classList.add('hop'); setTimeout(() => body.classList.remove('hop'), 450);
    gate.hidden = false;
  }
  async function unwrap() {
    if (!upright && innerHeight > innerWidth && matchMedia('(pointer:coarse)').matches) { askToTurn(); return; }
    if (started) return; started = true; film = htmlFilm; idle.pause();
    // Unlock playback with sound inside the tap itself (needed on iPhone), then hold at the start.
    film.muted = false;
    const p = film.play();
    if (p && p.then) p.then(() => { if (!theatre.classList.contains('open')) { film.pause(); film.currentTime = 0; } }).catch(() => {});
    unlockAudio();
    if (canFS && matchMedia('(pointer:coarse)').matches) Promise.resolve(enterFS(document.documentElement)).catch(() => {});
    btn.setAttribute('aria-disabled', 'true');

    // 1. a little hop, then the bow pulls loose and the ribbon slips off
    body.classList.add('hop');
    await wait(420);
    body.classList.remove('hop');
    body.classList.add('opening', 'untie');
    await wait(1150);

    // 2. the lid lifts, warm light and gold dust rise out of the box
    const glowEl = document.querySelector('.glow-plane');
    let g = glowEl.getBoundingClientRect();
    body.classList.add('lidoff');
    chime(.15);
    emit(g.left + g.width / 2, g.top + g.height / 2, g.width * .6, 2600);
    await wait(1150);

    // 3. the sides fall open and a paper theatre pops up out of the box
    body.classList.add('unfold');
    const base = document.querySelector('.box .bottom').getBoundingClientRect();
    const box = { x: base.left + base.width / 2, y: base.top + base.height * .5, w: g.width };
    layoutTheatre();
    theatre.style.transition = 'none';
    theatre.style.transform = startTransform(box);
    const pop = $('thPop');
    pop.style.transition = 'none';
    pop.style.transform = 'perspective(900px) rotateX(88deg)';
    pop.style.opacity = '0';
    theatre.hidden = false;
    theatre.getBoundingClientRect();
    pop.style.transition = reduced ? 'none' : 'transform 1.1s cubic-bezier(.34,1.45,.5,1), opacity .25s ease';
    pop.style.transform = 'perspective(900px) rotateX(0deg)';
    pop.style.opacity = '1';
    await wait(900);
    theatre.classList.add('lights');
    await wait(700);

    // 4. we move in towards the stage
    body.classList.add('dolly');
    theatre.style.transition = reduced ? 'none' : 'transform 1.8s cubic-bezier(.65,0,.25,1)';
    theatre.style.transform = 'none';
    await wait(1500);

    // 5. house lights down, curtains part, the film begins
    intro.style.visibility = 'hidden';
    body.classList.add('playing');
    setSnow(false);
    film.currentTime = 0;
    film.play().catch(() => { body.classList.add('paused', 'show-ui'); });
    theatre.classList.add('open', 'live'); live = true;
    body.classList.add('hint-turn'); setTimeout(() => body.classList.remove('hint-turn'), 6000);
    await wait(2000);
    theatre.classList.add('house');
  }
  /* ---------------- landscape: Blender intro ---------------- */
  function chooseMode() {
    if (started) return;
    const c = innerWidth > innerHeight;
    if (c) gate.hidden = true;
    if (c === cineMode) return;
    cineMode = c;
    body.classList.toggle('cine-mode', c);
    cine.hidden = !c;
    if (c) {
      idle.preload = 'auto'; full.preload = 'auto';
      idle.play().catch(() => {});
      setSnow(false);
    } else { idle.pause(); setSnow(true); }
  }
  addEventListener('resize', chooseMode);
  addEventListener('orientationchange', () => setTimeout(chooseMode, 300));
  chooseMode();

  let chimed = false;
  full.addEventListener('timeupdate', () => { if (!chimed && full.currentTime > 2.05 && full.currentTime < 3) { chimed = true; chime(0); } });
  function unwrapCine() {
    if (started) { tapDuringFilm(); return; }
    started = true; film = full;
    full.muted = false; full.currentTime = 0;
    full.play().catch(() => { body.classList.add('paused', 'show-ui'); });
    unlockAudio();
    if (canFS && matchMedia('(pointer:coarse)').matches) Promise.resolve(enterFS(document.documentElement)).catch(() => {});
    cine.classList.add('go');
    body.classList.add('playing');
    live = true;
    showUI(); clearTimeout(uiTimer); uiTimer = setTimeout(() => { if (!film.paused) body.classList.remove('show-ui'); }, 6000);
    setTimeout(() => idle.pause(), 700);
  }
  cine.addEventListener('click', unwrapCine);

  $('gateSkip').addEventListener('click', () => { upright = true; gate.hidden = true; unwrap(); });
  btn.addEventListener('click', unwrap);
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unwrap(); } });
})();
