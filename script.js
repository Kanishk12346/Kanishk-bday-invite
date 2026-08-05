'use strict';

/* ================================================================
   STORAGE MODULE
   Swap-friendly: every call returns a Promise so this can later be
   pointed at Firebase / Supabase by only editing this block.
================================================================ */
const Storage = (() => {
  const KEYS = { CONFIG: 'bday_config_v1', VISITORS: 'bday_visitors_v1', SESSION: 'bday_session_v1' };

  const get = (key, fallback = null) => new Promise((resolve) => {
    try {
      const raw = localStorage.getItem(key);
      resolve(raw ? JSON.parse(raw) : fallback);
    } catch (e) { resolve(fallback); }
  });

  const set = (key, value) => new Promise((resolve) => {
    try { localStorage.setItem(key, JSON.stringify(value)); resolve(true); }
    catch (e) { resolve(false); }
  });

  const push = async (key, item) => {
    const arr = (await get(key, [])) || [];
    arr.push(item);
    await set(key, arr);
    return arr;
  };

  return { KEYS, get, set, push };
})();

/* ================================================================
   DEFAULT CONFIG — everything the dev dashboard can edit live
================================================================ */
const DEFAULT_CONFIG = {
  heading: "You're formally invited.",
  intro1: "You're Invited to",
  intro2: "My Birthday",
  day: 'Tuesday',
  dateFull: '11 / 08 / 2026',
  targetISO: '2026-08-11T18:00:00',
  time: '6 PM',
  venue: 'Zero Degree On The Hill',
  dressNote: 'Wear any colour — except',
  colors: { electric: '#3e6bff', cyan: '#5ee7ff', navy: '#0a0f22' },
  animSpeed: 1,
  particleDensity: 60,
  fx: { particles: true, aurora: true, cursor: true },
  quiz: [
    {
      q: 'When is my birthday?',
      options: ['11/08/2007', '08/08/2007', '10/08/2007', '12/08/2007'],
      correct: 0
    },
    {
      q: 'What is my actual name?',
      options: ['Kanishk only', 'Krishna', 'Krish', 'None of the above'],
      correct: 0
    },
    {
      q: 'What is my favourite colour?',
      options: ['Blue', 'Black', 'Purple', 'Red'],
      correct: 0
    }
  ]
};

let CONFIG = structuredClone(DEFAULT_CONFIG);

/* Session (in-memory) visitor record being built through the flow */
const session = {
  name: '',
  quizScore: 0,
  quizTotal: 0,
  visitDate: new Date().toLocaleDateString(),
  visitTime: new Date().toLocaleTimeString(),
  browser: (() => {
    const ua = navigator.userAgent;
    if (ua.includes('Edg')) return 'Edge';
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
    if (ua.includes('Firefox')) return 'Firefox';
    return 'Unknown';
  })(),
  device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
  message: ''
};

/* ================================================================
   INIT
================================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  const saved = await Storage.get(Storage.KEYS.CONFIG);
  if (saved) CONFIG = { ...structuredClone(DEFAULT_CONFIG), ...saved, colors: { ...DEFAULT_CONFIG.colors, ...(saved.colors||{}) }, fx: { ...DEFAULT_CONFIG.fx, ...(saved.fx||{}) } };
  applyConfigToDOM();
  initCursor();
  initParticles();
  initMagnetic();
  initRipples();
  initSceneNav();
  initGlassTilt();
  initAudio();
  initModals();
  initKonami();
  initDevMode();
  runLoaderSequence();
  document.getElementById('btn-enter').addEventListener('click', () => goToScene('name'));
  bindNameScene();
  bindQuizScene();
  bindInvitationScene();
  bindMessageScene();
});

/* ================================================================
   APPLY CONFIG → DOM
================================================================ */
function applyConfigToDOM() {
  document.documentElement.style.setProperty('--c-electric', CONFIG.colors.electric);
  document.documentElement.style.setProperty('--c-navy', CONFIG.colors.navy);
  document.documentElement.style.setProperty('--c-cyan', CONFIG.colors.cyan);
  document.documentElement.style.setProperty('--anim-speed', CONFIG.animSpeed);

  document.getElementById('intro-copy').querySelector('[data-line="1"]').innerHTML = CONFIG.intro1.replace(/ /g, '&nbsp;');
  document.getElementById('intro-copy').querySelector('[data-line="2"]').innerHTML = CONFIG.intro2.replace(/ /g, '&nbsp;');

  document.querySelector('.aurora').style.display = CONFIG.fx.aurora ? '' : 'none';
  document.body.classList.toggle('cursor-enabled', CONFIG.fx.cursor && !matchMedia('(pointer:coarse)').matches);

  document.getElementById('invitation-heading').textContent = CONFIG.heading;
  document.getElementById('invite-date-day').textContent = CONFIG.day;
  document.getElementById('invite-date-full').textContent = CONFIG.dateFull;
  document.getElementById('invite-time').textContent = CONFIG.time;
  document.getElementById('invite-venue').textContent = CONFIG.venue;
  document.querySelector('.dress-copy').innerHTML = CONFIG.dressNote.replace(
    'any colour', '<strong>any colour</strong>'
  );
}

/* ================================================================
   CUSTOM CURSOR + MAGNETIC + RIPPLE + TILT
================================================================ */
function initCursor() {
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const wrap = document.getElementById('custom-cursor');
  const glow = document.getElementById('cursor-glow');
  if (!CONFIG.fx.cursor || matchMedia('(pointer:coarse)').matches) return;

  let mx = innerWidth/2, my = innerHeight/2, rx = mx, ry = my;
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
    glow.style.transform = `translate(${mx}px, ${my}px)`;
    const hoverTarget = e.target.closest('button, a, input, textarea, .quiz-option, .swatch, .brand-mark, .flip-card');
    wrap.classList.toggle('hover', !!hoverTarget);
  });
  (function loop(){
    rx += (mx-rx)*0.18; ry += (my-ry)*0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  })();
  window.addEventListener('mousedown', () => wrap.classList.add('click'));
  window.addEventListener('mouseup', () => wrap.classList.remove('click'));
}

function initMagnetic() {
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width/2;
      const y = e.clientY - r.top - r.height/2;
      btn.style.transform = `translate(${x*0.18}px, ${y*0.35}px)`;
    });
    btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
  });
}

function initRipples() {
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.btn-primary, .btn-ghost, .quiz-option, .swatch');
    if (!target) return;
    const r = target.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const size = Math.max(r.width, r.height) * 1.2;
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - r.left - size/2) + 'px';
    ripple.style.top = (e.clientY - r.top - size/2) + 'px';
    target.style.position = target.style.position || 'relative';
    target.appendChild(ripple);
    playClick();
    setTimeout(() => ripple.remove(), 700);
  });
}

/* mouse-reactive glass reflection sweep */
function initGlassTilt() {
  document.addEventListener('mousemove', (e) => {
    document.querySelectorAll('.glass-panel').forEach(p => {
      const r = p.getBoundingClientRect();
      if (e.clientX < r.left-100 || e.clientX > r.right+100) return;
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      p.style.setProperty('--mx', px + '%');
      p.style.setProperty('--my', py + '%');
    });
  });
}

/* ================================================================
   AMBIENT PARTICLES — canvas, requestAnimationFrame
================================================================ */
function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  canvas.style.display = CONFIG.fx.particles ? '' : 'none';
  const ctx = canvas.getContext('2d');
  let w, h, particles = [];

  function resize() {
    w = canvas.width = innerWidth * devicePixelRatio;
    h = canvas.height = innerHeight * devicePixelRatio;
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
  }
  resize();
  window.addEventListener('resize', resize);

  function spawn() {
    const count = CONFIG.particleDensity;
    particles = Array.from({ length: count }, () => makeParticle());
  }
  function makeParticle() {
    const silver = Math.random() > 0.6;
    return {
      x: Math.random()*w, y: Math.random()*h,
      r: (Math.random()*1.6+0.4) * devicePixelRatio,
      vy: -(Math.random()*0.25+0.05) * devicePixelRatio,
      vx: (Math.random()-0.5)*0.12 * devicePixelRatio,
      alpha: Math.random()*0.5+0.15,
      hue: silver ? 'rgba(200,215,240,' : 'rgba(94,231,255,',
      tw: Math.random()*Math.PI*2
    };
  }
  spawn();

  let mx = w/2, my = h/2;
  window.addEventListener('mousemove', (e) => { mx = e.clientX*devicePixelRatio; my = e.clientY*devicePixelRatio; });

  function tick() {
    ctx.clearRect(0,0,w,h);
    particles.forEach(p => {
      p.tw += 0.02;
      const dx = (mx - p.x) * 0.00003;
      p.x += p.vx + dx*10;
      p.y += p.vy;
      if (p.y < -10) { p.y = h+10; p.x = Math.random()*w; }
      if (p.x < -10) p.x = w+10; if (p.x > w+10) p.x = -10;
      const a = p.alpha * (0.6 + 0.4*Math.sin(p.tw));
      ctx.beginPath();
      ctx.fillStyle = p.hue + a + ')';
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  tick();

  window.__particleRespawn = spawn;
}

/* ================================================================
   LOADER SEQUENCE → INTRO COPY REVEAL
================================================================ */
function runLoaderSequence() {
  const circle = document.getElementById('loader-progress-circle');
  const percentEl = document.getElementById('loader-percent');
  const CIRC = 339;
  let progress = 0;
  const duration = 2200 * CONFIG.animSpeed;
  const start = performance.now();

  function step(now) {
    const t = Math.min(1, (now-start)/duration);
    progress = Math.floor(t*100);
    circle.style.strokeDashoffset = CIRC - (CIRC*t);
    percentEl.textContent = progress;
    if (t < 1) requestAnimationFrame(step);
    else finishLoader();
  }
  requestAnimationFrame(step);

  function finishLoader() {
    document.querySelector('.loader-wrap').style.transition = 'opacity .6s ease, transform .6s ease';
    document.querySelector('.loader-wrap').style.opacity = '0';
    document.querySelector('.loader-wrap').style.transform = 'scale(.9)';
    setTimeout(() => {
      const introCopy = document.getElementById('intro-copy');
      introCopy.classList.add('show');
      const lines = introCopy.querySelectorAll('.intro-line');
      lines.forEach((line, i) => setTimeout(() => line.classList.add('in'), i*550));
      setTimeout(() => document.getElementById('btn-enter').classList.add('in'), lines.length*550 + 200);
    }, 500);
  }
}


/* ================================================================
   SCENE MANAGER + PORTAL TRANSITION
================================================================ */
const SCENE_ORDER = ['loader','name','quiz','invitation','message','thankyou'];
let currentScene = 'loader';

function initSceneNav() {
  updateSceneNav();
}
function updateSceneNav() {
  const nav = document.getElementById('scene-nav');
  nav.classList.toggle('visible', currentScene !== 'loader');
  document.querySelectorAll('.scene-dot').forEach(dot => {
    dot.classList.toggle('active', dot.dataset.scene === currentScene);
  });
}

function goToScene(name) {
  if (name === currentScene) return;
  playPortalTransition(() => {
    document.querySelectorAll('.scene').forEach(s => s.classList.remove('active'));
    document.getElementById('scene-' + name).classList.add('active');
    currentScene = name;
    updateSceneNav();
    if (name === 'invitation') startCountdown();
    if (name === 'thankyou') burstConfetti();
    window.scrollTo(0,0);
  });
}

function playPortalTransition(mid) {
  const overlay = document.getElementById('portal-overlay');
  const shardsWrap = document.getElementById('portal-shards');
  shardsWrap.innerHTML = '';
  for (let i=0;i<26;i++) {
    const s = document.createElement('span');
    s.className = 'shard';
    const angle = Math.random()*Math.PI*2;
    const dist = 200 + Math.random()*500;
    s.style.setProperty('--sx', Math.cos(angle)*dist + 'px');
    s.style.setProperty('--sy', Math.sin(angle)*dist + 'px');
    s.style.animationDelay = (Math.random()*0.15) + 's';
    shardsWrap.appendChild(s);
  }
  overlay.classList.add('active');
  const swapAt = 650 * CONFIG.animSpeed;
  const doneAt = 1150 * CONFIG.animSpeed;
  setTimeout(mid, swapAt);
  setTimeout(() => overlay.classList.remove('active'), doneAt);
}

/* ================================================================
   NAME SCENE
================================================================ */
function bindNameScene() {
  const input = document.getElementById('visitor-name');
  const btn = document.getElementById('btn-name-continue');
  input.addEventListener('input', () => { btn.disabled = input.value.trim().length < 2; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !btn.disabled) btn.click(); });
  btn.addEventListener('click', () => {
    session.name = input.value.trim();
    document.getElementById('thankyou-name-line').textContent = `We can't wait to celebrate with you, ${session.name}.`;
    document.getElementById('invite-greeting').textContent = `Access Granted, ${session.name}`;
    goToScene('quiz');
  });
}

/* ================================================================
   QUIZ SCENE — Access Verification
================================================================ */
let quizIndex = 0, quizScore = 0;

function bindQuizScene() { renderQuiz(); }

function renderQuiz() {
  quizIndex = 0; quizScore = 0;
  document.getElementById('quiz-progress-bar').style.width = '0%';
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const body = document.getElementById('quiz-body');
  const total = CONFIG.quiz.length;
  document.getElementById('quiz-progress-bar').style.width = (quizIndex/total*100) + '%';

  if (quizIndex >= total) {
    session.quizScore = quizScore; session.quizTotal = total;
    const pct = Math.round((quizScore/total)*100);
    const verdict = pct === 100 ? "You know me pretty well." : pct >= 50 ? "Access Granted." : "Access Granted — barely!";
    body.innerHTML = `
      <div class="quiz-result reveal-up">
        <h3>${verdict}</h3>
        <div class="quiz-score">${quizScore}<span>/${total}</span></div>
        <button class="btn-primary magnetic" id="btn-quiz-continue"><span>View Invitation</span></button>
      </div>`;
    initMagnetic();
    document.getElementById('btn-quiz-continue').addEventListener('click', () => goToScene('invitation'));
    return;
  }

  const q = CONFIG.quiz[quizIndex];
  body.innerHTML = `
    <div class="quiz-question">
      <span class="quiz-question-label">Question ${quizIndex+1} of ${total}</span>
      <h3>${q.q}</h3>
      <div class="quiz-options">
        ${q.options.map((opt,i) => `<button class="quiz-option" data-i="${i}">${opt}</button>`).join('')}
      </div>
    </div>`;

  body.querySelectorAll('.quiz-option').forEach(optBtn => {
    optBtn.addEventListener('click', () => {
      const i = Number(optBtn.dataset.i);
      const opts = body.querySelectorAll('.quiz-option');
      opts.forEach(o => o.classList.add('disabled'));
      if (i === q.correct) {
        optBtn.classList.add('correct');
        quizScore++;
      } else {
        optBtn.classList.add('wrong');
        opts[q.correct].classList.add('correct');
      }
      setTimeout(() => { quizIndex++; renderQuizQuestion(); }, 950);
    });
  });
  initMagnetic();
}

/* ================================================================
   INVITATION SCENE — countdown, calendar, QR
================================================================ */
let countdownTimer = null;

function bindInvitationScene() {
  document.getElementById('btn-to-message').addEventListener('click', () => goToScene('message'));
  document.getElementById('btn-add-calendar').addEventListener('click', addToCalendar);
  buildFlipClock();
}

function buildFlipClock() {
  document.querySelectorAll('.flip-digits').forEach(wrap => {
    wrap.innerHTML = '';
    for (let i=0;i<2;i++) {
      const card = document.createElement('div');
      card.className = 'flip-card';
      card.innerHTML = `<div class="flip-card-face top">0</div><div class="flip-card-face bottom">0</div>`;
      wrap.appendChild(card);
    }
  });
}

function setFlipUnit(unitEl, value) {
  const str = String(Math.max(0,value)).padStart(2,'0');
  const cards = unitEl.querySelectorAll('.flip-card');
  cards.forEach((card, i) => {
    const digit = str[i];
    const top = card.querySelector('.top'), bottom = card.querySelector('.bottom');
    if (top.textContent !== digit) {
      card.classList.remove('flipping'); void card.offsetWidth; card.classList.add('flipping');
      top.textContent = digit; bottom.textContent = digit;
    }
  });
}

function startCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  const target = new Date(CONFIG.targetISO).getTime();
  function tick() {
    const now = Date.now();
    let diff = Math.max(0, target - now);
    const d = Math.floor(diff/86400000); diff -= d*86400000;
    const h = Math.floor(diff/3600000); diff -= h*3600000;
    const m = Math.floor(diff/60000); diff -= m*60000;
    const s = Math.floor(diff/1000);
    setFlipUnit(document.querySelector('[data-unit="days"]'), d);
    setFlipUnit(document.querySelector('[data-unit="hours"]'), h);
    setFlipUnit(document.querySelector('[data-unit="minutes"]'), m);
    setFlipUnit(document.querySelector('[data-unit="seconds"]'), s);
  }
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function addToCalendar() {
  const start = new Date(CONFIG.targetISO);
  const end = new Date(start.getTime() + 3*60*60*1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
  const ics = [
    'BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT',
    `DTSTART:${fmt(start)}`,`DTEND:${fmt(end)}`,
    `SUMMARY:${CONFIG.heading}`,
    `LOCATION:${CONFIG.venue}`,
    `DESCRIPTION:${CONFIG.day} ${CONFIG.dateFull} — ${CONFIG.time}`,
    'END:VEVENT','END:VCALENDAR'
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'birthday-invite.ics'; a.click();
  URL.revokeObjectURL(url);
  showToast('Added to calendar');
}

/* ================================================================
   MODALS (QR + dev password) — shared open/close
================================================================ */
function initModals() {
  document.getElementById('btn-show-qr').addEventListener('click', () => openModal('qr-modal'));
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => closeModal(el.dataset.close));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal('qr-modal'); closeModal('dev-password-modal'); }
  });
}
function openModal(id) { document.getElementById(id).classList.add('open'); document.getElementById(id).setAttribute('aria-hidden','false'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); document.getElementById(id).setAttribute('aria-hidden','true'); }

/* ================================================================
   MESSAGE SCENE → THANK YOU
================================================================ */
function bindMessageScene() {
  const textarea = document.getElementById('visitor-message');
  const btn = document.getElementById('btn-send-wishes');
  btn.addEventListener('click', async () => {
    session.message = textarea.value.trim();
    session.visitDate = new Date().toLocaleDateString();
    session.visitTime = new Date().toLocaleTimeString();
    await Storage.push(Storage.KEYS.VISITORS, { ...session, savedAt: new Date().toISOString() });
    goToScene('thankyou');
  });
}

/* confetti-style particle burst limited to blue/silver, canvas-based */
function burstConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;z-index:400;pointer-events:none;';
  canvas.width = innerWidth; canvas.height = innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const colors = ['rgba(94,231,255,', 'rgba(62,107,255,', 'rgba(200,215,240,'];
  const bits = Array.from({length:140}, () => ({
    x: innerWidth/2, y: innerHeight/2,
    vx: (Math.random()-0.5)*14, vy: (Math.random()-0.9)*14,
    r: Math.random()*3+1.5, a: 1, c: colors[Math.floor(Math.random()*colors.length)],
    g: 0.25
  }));
  let frame = 0;
  function loop() {
    frame++;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    bits.forEach(b => {
      b.vy += b.g; b.x += b.vx; b.y += b.vy; b.a -= 0.008;
      ctx.beginPath(); ctx.fillStyle = b.c + Math.max(0,b.a) + ')';
      ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
    });
    if (frame < 140) requestAnimationFrame(loop); else canvas.remove();
  }
  loop();
}

/* ================================================================
   AUDIO — ambient pad (WebAudio, no external files) + click blips
================================================================ */
let audioCtx, ambientNodes = null, audioOn = false;
function initAudio() {
  const btn = document.getElementById('sound-toggle');
  btn.addEventListener('click', () => {
    audioOn = !audioOn;
    btn.setAttribute('aria-pressed', String(audioOn));
    if (audioOn) startAmbient(); else stopAmbient();
  });
}
function ensureCtx() { if (!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)(); return audioCtx; }
function startAmbient() {
  const ctx = ensureCtx();
  const master = ctx.createGain(); master.gain.value = 0.05; master.connect(ctx.destination);
  const osc1 = ctx.createOscillator(); osc1.type='sine'; osc1.frequency.value=110;
  const osc2 = ctx.createOscillator(); osc2.type='sine'; osc2.frequency.value=164.8;
  const lfo = ctx.createOscillator(); lfo.frequency.value=0.08;
  const lfoGain = ctx.createGain(); lfoGain.gain.value=0.03;
  lfo.connect(lfoGain); lfoGain.connect(master.gain);
  osc1.connect(master); osc2.connect(master);
  osc1.start(); osc2.start(); lfo.start();
  ambientNodes = { osc1, osc2, lfo, master };
}
function stopAmbient() {
  if (!ambientNodes) return;
  const { osc1, osc2, lfo, master } = ambientNodes;
  master.gain.exponentialRampToValueAtTime(0.0001, ensureCtx().currentTime+0.4);
  setTimeout(() => { osc1.stop(); osc2.stop(); lfo.stop(); }, 450);
  ambientNodes = null;
}
function playClick() {
  try {
    const ctx = ensureCtx();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type='sine'; o.frequency.value=880; g.gain.value=0.04;
    o.connect(g); g.connect(ctx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.12);
    o.stop(ctx.currentTime+0.13);
  } catch(e) {}
}

/* ================================================================
   TOAST
================================================================ */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ================================================================
   KONAMI CODE EASTER EGG
================================================================ */
function initKonami() {
  const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;
  document.addEventListener('keydown', (e) => {
    pos = (e.key === seq[pos]) ? pos+1 : (e.key === seq[0] ? 1 : 0);
    if (pos === seq.length) { pos = 0; triggerEasterEgg(); }
  });
}
function triggerEasterEgg() {
  showToast('✨ Secret unlocked — see you on 11.08.2026 ✨');
  burstConfetti();
  document.body.animate([{ filter:'hue-rotate(0deg)' },{ filter:'hue-rotate(360deg)' }], { duration: 1400, iterations: 1 });
}

/* ================================================================
   DEVELOPER MODE
================================================================ */
const DEV_PASSWORD = 'KKX110826!';

function initDevMode() {
  let clicks = 0, clickTimer;
  const mark = document.getElementById('brand-mark');
  mark.addEventListener('click', () => {
    clicks++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => clicks = 0, 900);
    if (clicks >= 5) { clicks = 0; openModal('dev-password-modal'); document.getElementById('dev-password-input').focus(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
      e.preventDefault();
      openModal('dev-password-modal');
      document.getElementById('dev-password-input').focus();
    }
  });

  const submit = () => {
    const val = document.getElementById('dev-password-input').value;
    const err = document.getElementById('dev-password-error');
    if (val === DEV_PASSWORD) {
      err.classList.remove('show');
      document.getElementById('dev-password-input').value = '';
      closeModal('dev-password-modal');
      openDevDashboard();
    } else {
      err.classList.add('show');
    }
  };
  document.getElementById('dev-password-submit').addEventListener('click', submit);
  document.getElementById('dev-password-input').addEventListener('keydown', (e) => { if (e.key==='Enter') submit(); });

  document.getElementById('dev-close').addEventListener('click', closeDevDashboard);
  document.getElementById('dev-save').addEventListener('click', saveDevConfig);
  document.getElementById('dev-reset').addEventListener('click', resetDevConfig);
  document.getElementById('dev-preview').addEventListener('click', () => { closeDevDashboard(); goToScene('loader'); location.reload(); });
  document.getElementById('dev-export-json').addEventListener('click', exportVisitorsJSON);
  document.getElementById('dev-download-data').addEventListener('click', exportVisitorsJSON);
  document.getElementById('dev-clear-visitors').addEventListener('click', clearVisitors);
  document.getElementById('dev-view-visitors').addEventListener('click', renderVisitorList);

  /* live-preview bindings — instant updates, no refresh, no save required */
  ['dev-color-electric','dev-color-cyan','dev-color-navy','dev-anim-speed'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      document.documentElement.style.setProperty('--c-electric', document.getElementById('dev-color-electric').value);
      document.documentElement.style.setProperty('--c-cyan', document.getElementById('dev-color-cyan').value);
      document.documentElement.style.setProperty('--c-navy', document.getElementById('dev-color-navy').value);
      document.documentElement.style.setProperty('--anim-speed', document.getElementById('dev-anim-speed').value);
    });
  });
  document.getElementById('dev-particle-density').addEventListener('input', (e) => {
    CONFIG.particleDensity = Number(e.target.value);
    if (window.__particleRespawn) window.__particleRespawn();
  });
  document.getElementById('dev-fx-aurora').addEventListener('change', (e) => {
    document.querySelector('.aurora').style.display = e.target.checked ? '' : 'none';
  });
  document.getElementById('dev-fx-cursor').addEventListener('change', (e) => {
    document.body.classList.toggle('cursor-enabled', e.target.checked && !matchMedia('(pointer:coarse)').matches);
  });
  document.getElementById('dev-fx-particles').addEventListener('change', (e) => {
    document.getElementById('particle-canvas').style.display = e.target.checked ? '' : 'none';
  });
}

function openDevDashboard() {
  populateDevForm();
  document.getElementById('dev-dashboard').classList.add('open');
  document.getElementById('dev-dashboard').setAttribute('aria-hidden','false');
}
function closeDevDashboard() {
  document.getElementById('dev-dashboard').classList.remove('open');
  document.getElementById('dev-dashboard').setAttribute('aria-hidden','true');
}

function populateDevForm() {
  document.getElementById('dev-heading').value = CONFIG.heading;
  document.getElementById('dev-intro1').value = CONFIG.intro1;
  document.getElementById('dev-intro2').value = CONFIG.intro2;
  document.getElementById('dev-day').value = CONFIG.day;
  document.getElementById('dev-datefull').value = CONFIG.dateFull;
  document.getElementById('dev-target').value = CONFIG.targetISO;
  document.getElementById('dev-time').value = CONFIG.time;
  document.getElementById('dev-venue').value = CONFIG.venue;
  document.getElementById('dev-dress').value = CONFIG.dressNote;
  document.getElementById('dev-color-electric').value = CONFIG.colors.electric;
  document.getElementById('dev-color-cyan').value = CONFIG.colors.cyan;
  document.getElementById('dev-color-navy').value = CONFIG.colors.navy;
  document.getElementById('dev-anim-speed').value = String(CONFIG.animSpeed);
  document.getElementById('dev-particle-density').value = CONFIG.particleDensity;
  document.getElementById('dev-fx-particles').checked = CONFIG.fx.particles;
  document.getElementById('dev-fx-aurora').checked = CONFIG.fx.aurora;
  document.getElementById('dev-fx-cursor').checked = CONFIG.fx.cursor;

  const editor = document.getElementById('dev-quiz-editor');
  editor.innerHTML = CONFIG.quiz.map((q,qi) => `
    <div class="dev-quiz-q" data-qi="${qi}">
      <label>Question<input type="text" class="q-text" value="${escapeHtml(q.q)}"/></label>
      <div class="q-opts">
        ${q.options.map((o,oi) => `<input type="text" class="q-opt" data-oi="${oi}" value="${escapeHtml(o)}"/>`).join('')}
      </div>
      <label>Correct Answer
        <select class="q-correct">
          ${q.options.map((o,oi) => `<option value="${oi}" ${oi===q.correct?'selected':''}>${escapeHtml(o) || 'Option '+(oi+1)}</option>`).join('')}
        </select>
      </label>
    </div>`).join('');
}
function escapeHtml(s){ return (s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function saveDevConfig() {
  CONFIG.heading = document.getElementById('dev-heading').value || DEFAULT_CONFIG.heading;
  CONFIG.intro1 = document.getElementById('dev-intro1').value || DEFAULT_CONFIG.intro1;
  CONFIG.intro2 = document.getElementById('dev-intro2').value || DEFAULT_CONFIG.intro2;
  CONFIG.day = document.getElementById('dev-day').value || DEFAULT_CONFIG.day;
  CONFIG.dateFull = document.getElementById('dev-datefull').value || DEFAULT_CONFIG.dateFull;
  CONFIG.targetISO = document.getElementById('dev-target').value || DEFAULT_CONFIG.targetISO;
  CONFIG.time = document.getElementById('dev-time').value || DEFAULT_CONFIG.time;
  CONFIG.venue = document.getElementById('dev-venue').value || DEFAULT_CONFIG.venue;
  CONFIG.dressNote = document.getElementById('dev-dress').value || DEFAULT_CONFIG.dressNote;
  CONFIG.colors.electric = document.getElementById('dev-color-electric').value;
  CONFIG.colors.cyan = document.getElementById('dev-color-cyan').value;
  CONFIG.colors.navy = document.getElementById('dev-color-navy').value;
  CONFIG.animSpeed = Number(document.getElementById('dev-anim-speed').value);
  CONFIG.particleDensity = Number(document.getElementById('dev-particle-density').value);
  CONFIG.fx.particles = document.getElementById('dev-fx-particles').checked;
  CONFIG.fx.aurora = document.getElementById('dev-fx-aurora').checked;
  CONFIG.fx.cursor = document.getElementById('dev-fx-cursor').checked;

  document.querySelectorAll('.dev-quiz-q').forEach(qEl => {
    const qi = Number(qEl.dataset.qi);
    CONFIG.quiz[qi].q = qEl.querySelector('.q-text').value;
    CONFIG.quiz[qi].options = [...qEl.querySelectorAll('.q-opt')].map(i => i.value);
    CONFIG.quiz[qi].correct = Number(qEl.querySelector('.q-correct').value);
  });

  applyConfigToDOM();
  Storage.set(Storage.KEYS.CONFIG, CONFIG);
  showToast('Changes saved');
}

function resetDevConfig() {
  CONFIG = structuredClone(DEFAULT_CONFIG);
  Storage.set(Storage.KEYS.CONFIG, CONFIG);
  applyConfigToDOM();
  populateDevForm();
  showToast('Reset to defaults');
}

async function exportVisitorsJSON() {
  const visitors = await Storage.get(Storage.KEYS.VISITORS, []);
  const blob = new Blob([JSON.stringify({ config: CONFIG, visitors }, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'invitation-data.json'; a.click();
  URL.revokeObjectURL(url);
}

async function clearVisitors() {
  await Storage.set(Storage.KEYS.VISITORS, []);
  renderVisitorList();
  showToast('Visitor data cleared');
}

async function renderVisitorList() {
  const visitors = await Storage.get(Storage.KEYS.VISITORS, []);
  const list = document.getElementById('dev-visitor-list');
  if (!visitors.length) { list.innerHTML = '<p>No visitors recorded yet.</p>'; return; }
  list.innerHTML = visitors.slice().reverse().map(v => `
    <div class="dev-visitor-row">
      <strong>${escapeHtml(v.name||'—')}</strong> — score ${v.quizScore ?? '—'}/${v.quizTotal ?? '—'} · ${escapeHtml(v.device)} / ${escapeHtml(v.browser)}<br/>
      ${escapeHtml(v.visitDate)} ${escapeHtml(v.visitTime)}<br/>
      ${v.message ? '“'+escapeHtml(v.message)+'”' : '<em>No message left</em>'}
    </div>`).join('');
}
