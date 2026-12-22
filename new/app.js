(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), body = document.body;
  const scene = $('scene'), enter = $('enter'), lit = $('lit'), film = $('film'), gate = $('gate'), finale = $('finale');
  const OPENING_S = 7; // the parcel coming undone, at the start of film.mp4
  const portraitQuery = matchMedia('(orientation: portrait)'), touch = matchMedia('(pointer: coarse)').matches;
  let state = 'poster', uprightOk = false, uiTimer;
  const set = (s) => { state = s; body.classList.remove('poster', 'entering', 'lit', 'film', 'over'); body.classList.add(s); };

  /* ---------- the two shapes of the opening, one per orientation ---------- */
  // iPhones can report the old orientation while they are still turning, so measure the window itself.
  const isUpright = () => innerHeight > innerWidth;
  let shape = '';
  function pickShape() {
    const s = isUpright() ? 'p' : 'l';
    if (s === 'l') gate.hidden = true;
    if (s === shape) return;
    shape = s;
    for (const [v, n] of [[enter, 'enter'], [lit, 'lit']]) { v.classList.remove('on'); v.src = `media/${n}_${s}.mp4?v=2`; v.load(); }
    if (state === 'entering' || state === 'lit') showLit();
    if (state === 'over') { lit.classList.add('on'); lit.play().catch(() => {}); }
  }
  const show = (v) => { [enter, lit].forEach((x) => x.classList.toggle('on', x === v)); };
  function showLit() {
    set('lit');
    const go = () => { if (state === 'lit') { lit.classList.add('on'); setTimeout(() => { if (state === 'lit') { show(lit); enter.pause(); } }, 400); } };
    lit.addEventListener('playing', go, { once: true });
    lit.play().catch(go);
  }

  /* ---------- snow over the poster, then dust in the candlelight ---------- */
  const cv = $('motes'), cx = cv.getContext('2d'); let motes = [], flakes = [], dpr = 1;
  let sized = '';
  function size() {
    if (sized === innerWidth + 'x' + innerHeight) return;
    sized = innerWidth + 'x' + innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    motes = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.1, s: .2 + Math.random(), p: Math.random() * 7 }));
    flakes = Array.from({ length: 90 }, () => { const z = Math.random(); return { x: Math.random(), y: Math.random(), r: .7 + z * z * 2.4, v: .035 + z * .06, p: Math.random() * 7 }; });
    film.style.transform = state === 'film' ? 'none' : `scale(${coverScale()})`;
  }
  function drift(now) {
    if (state === 'film' || state === 'over') return;
    const t = now / 1000; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    if (state === 'poster' || state === 'entering') {
      cx.fillStyle = '#fbf7f0';
      for (const f of flakes) {
        cx.globalAlpha = .45 + .14 * f.r;
        cx.beginPath(); cx.arc((f.x + Math.sin(t * .5 + f.p) * .015 + 1) % 1 * innerWidth, ((f.y + t * f.v) % 1.04 - .02) * innerHeight, f.r, 0, 7); cx.fill();
      }
      return requestAnimationFrame(drift);
    }
    cx.fillStyle = '#e6b878';
    for (const m of motes) {
      cx.globalAlpha = .1 + .22 * (.5 + .5 * Math.sin(t * m.s + m.p));
      const x = ((m.x + t * .004 * m.s) % 1) * innerWidth, y = (((m.y - t * .003 * m.s) % 1 + 1) % 1) * innerHeight + Math.sin(t * .5 * m.s + m.p) * 8;
      cx.beginPath(); cx.arc(x, y, m.r, 0, 7); cx.fill();
    }
    requestAnimationFrame(drift);
  }
  // The room fills the screen; the film is shown whole. Start the film at the room's size so the join doesn't jump.
  function coverScale() { const a = innerWidth / innerHeight, b = 16 / 9; return isUpright() ? 1 : Math.max(a / b, b / a); }

  /* ---------- steps ---------- */
  // The poster comes alive, then folds itself up into the parcel. The last picture is the first of the candlelit loop, so the two meet unseen.
  function stepInside() {
    document.querySelector('meta[name=theme-color]').content = '#050403';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return showLit();
    set('entering');
    const mine = enter.src, still = () => state === 'entering' && enter.src === mine;
    const slow = setTimeout(() => { if (still()) showLit(); }, 6000); // on a slow line, never leave her waiting outside
    enter.currentTime = 0;
    enter.addEventListener('playing', () => { if (!still()) return; clearTimeout(slow); enter.classList.add('on'); setTimeout(() => { if (still()) showLit(); }, 16000); }, { once: true });
    enter.addEventListener('ended', () => { if (still()) showLit(); }, { once: true });
    enter.play().catch(() => { if (still()) showLit(); });
  }
  function untie() {
    if (isUpright() && touch && !uprightOk) { gate.hidden = false; return; }
    if (body.classList.contains('waiting')) return;
    gate.hidden = true;
    const slow = setTimeout(() => body.classList.add('waiting'), 700);
    if (canFull && touch) enterFull().catch(() => {});
    film.style.transform = `scale(${coverScale()})`; film.currentTime = 0; film.muted = false;
    film.addEventListener('playing', () => {
      clearTimeout(slow); body.classList.remove('waiting'); set('film'); showUI(6500);
      requestAnimationFrame(() => { film.style.transform = 'none'; });
      setTimeout(() => { lit.pause(); }, 900);
    }, { once: true });
    film.play().catch(() => { clearTimeout(slow); body.classList.remove('waiting'); });
  }
  function next() { if (state === 'poster') stepInside(); else if (state === 'lit') untie(); else if (state === 'film') tapFilm(); }
  scene.addEventListener('click', next);
  gate.addEventListener('click', turned);
  $('upright').addEventListener('click', () => { uprightOk = true; untie(); });

  /* ---------- film ---------- */
  function showUI(ms = 2600) { body.classList.add('ui'); clearTimeout(uiTimer); uiTimer = setTimeout(() => { if (!film.paused) body.classList.remove('ui'); }, ms); }
  const toggle = () => { if (film.paused) film.play().catch(() => {}); else film.pause(); showUI(); };
  function tapFilm() { if (body.classList.contains('ui')) toggle(); else showUI(); }
  $('play').addEventListener('click', toggle);
  film.addEventListener('play', () => { body.classList.remove('paused'); $('play').setAttribute('aria-label', 'Pause'); });
  film.addEventListener('pause', () => { if (state !== 'film' || film.ended) return; body.classList.add('paused', 'ui'); $('play').setAttribute('aria-label', 'Play'); });
  film.addEventListener('timeupdate', () => { if (film.duration) $('fill').style.width = film.currentTime / film.duration * 100 + '%'; });
  film.addEventListener('ended', curtain);
  // if this film can't load at all, fall back to the original page rather than leave her waiting
  film.querySelector('source').addEventListener('error', () => { if (state !== 'film') location.replace('../?open=old'); });
  $('bar').addEventListener('click', (e) => { const r = $('bar').getBoundingClientRect(); if (film.duration) film.currentTime = (e.clientX - r.left) / r.width * film.duration; showUI(); });
  const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), root = document.documentElement;
  const enterFull = () => Promise.resolve((root.requestFullscreen || root.webkitRequestFullscreen).call(root));
  const inFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const leaveFull = () => (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  $('full').addEventListener('click', () => {
    if (inFull()) leaveFull(); else if (canFull) enterFull().catch(() => {}); else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
  });

  /* ---------- the last page ---------- */
  function curtain() {
    if (inFull()) leaveFull();
    if (film.webkitDisplayingFullscreen) film.webkitExitFullscreen();
    set('over'); body.classList.remove('ui', 'paused');
    lit.classList.add('on'); lit.play().catch(() => {});
    const now = new Date(), days = Math.round((Date.UTC(2027, 8, 30) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    $('days').textContent = days > 1 ? `${days} days to go` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : '';
    finale.hidden = false;
  }
  $('again').addEventListener('click', () => {
    finale.hidden = true; film.currentTime = OPENING_S; set('film'); film.play().catch(() => {}); showUI(); lit.pause();
  });

  // Look again as the turn settles: Safari may send only one event, and send it early.
  let settle = [];
  function turned() {
    settle.forEach(clearTimeout);
    settle = [0, 120, 350, 700, 1400].map((ms) => setTimeout(() => { pickShape(); size(); }, ms));
  }
  addEventListener('resize', turned);
  addEventListener('orientationchange', turned);
  addEventListener('pageshow', turned);
  if (portraitQuery.addEventListener) portraitQuery.addEventListener('change', turned); else portraitQuery.addListener(turned);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', turned);
  if (window.visualViewport) visualViewport.addEventListener('resize', turned);
  pickShape(); size(); requestAnimationFrame(drift);
})();
