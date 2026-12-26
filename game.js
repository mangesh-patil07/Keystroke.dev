"use strict";

/* ============================================================
   Keyboard Master — touch-typing trainer
   ============================================================ */

/* ---------- Level content (no newlines; spaces are real) ---------- */
const LEVELS = [
  {
    name: "Home Row Foundations",
    sub: "ASDF JKL;",
    text: "asdf jkl; asdf jkl; fdsa lkj; ajsk dlf; fjkd sl;a asdf jkl; fdsa lkj asdf jkl; sdfj kl;a"
  },
  {
    name: "Home Row + Reach Keys",
    sub: "+ E I R U G H",
    text: "he hid a red egg he hugged his girl a fish is a dish erik led a deer a huge rig the rising sun is here"
  },
  {
    name: "Full Alphabet Common Words",
    sub: "Common words",
    text: "the quick brown fox jumps over the lazy dog pack my box with five dozen liquor jugs how vexingly quick daft zebras jump"
  },
  {
    name: "Punctuation & Capitalization",
    sub: "Caps + symbols",
    text: "What's your name? My name is Sam. Do you like cats, dogs, or birds? We saw a big, red ball! 'Hello,' she said. The end."
  },
  {
    name: "Speed & Code Snippets",
    sub: "Code + symbols",
    text: "let x = 1 + 2; if (x > 0) y = x * 3; for (i = 0; i < 5; i++) z += i;"
  }
];

/* ---------- Keyboard layout ----------
   m = main char, s = shifted char, f = finger, w = width factor,
   sp = special (non-typing) key, bump = home-row marker           */
const ROWS = [
  [
    { m: "`", s: "~", f: "lp" },
    { m: "1", s: "!", f: "lp" },
    { m: "2", s: "@", f: "lr" },
    { m: "3", s: "#", f: "lm" },
    { m: "4", s: "$", f: "li" },
    { m: "5", s: "%", f: "li" },
    { m: "6", s: "^", f: "ri" },
    { m: "7", s: "&", f: "ri" },
    { m: "8", s: "*", f: "rm" },
    { m: "9", s: "(", f: "rr" },
    { m: "0", s: ")", f: "rp" },
    { m: "-", s: "_", f: "rp" },
    { m: "=", s: "+", f: "rp" }
  ],
  [
    { sp: "tab", f: "ctrl", w: 1.5, label: "Tab" },
    { m: "q", s: "Q", f: "lp" }, { m: "w", s: "W", f: "lr" }, { m: "e", s: "E", f: "lm" },
    { m: "r", s: "R", f: "li" }, { m: "t", s: "T", f: "li" }, { m: "y", s: "Y", f: "ri" },
    { m: "u", s: "U", f: "ri" }, { m: "i", s: "I", f: "rm" }, { m: "o", s: "O", f: "rr" },
    { m: "p", s: "P", f: "rp" }, { m: "[", s: "{", f: "rp" }, { m: "]", s: "}", f: "rp" },
    { m: "\\", s: "|", f: "rp" }
  ],
  [
    { sp: "caps", f: "ctrl", w: 1.7, label: "Caps" },
    { m: "a", s: "A", f: "lp" }, { m: "s", s: "S", f: "lr" }, { m: "d", s: "D", f: "lm" },
    { m: "f", s: "F", f: "li", bump: true }, { m: "g", s: "G", f: "li" },
    { m: "h", s: "H", f: "ri" }, { m: "j", s: "J", f: "ri", bump: true },
    { m: "k", s: "K", f: "rm" }, { m: "l", s: "L", f: "rr" },
    { m: ";", s: ":", f: "rp" }, { m: "'", s: '"', f: "rp" },
    { sp: "enter", f: "ctrl", w: 1.9, label: "Enter" }
  ],
  [
    { sp: "shift", f: "ctrl", w: 2.2, label: "Shift" },
    { m: "z", s: "Z", f: "lp" }, { m: "x", s: "X", f: "lr" }, { m: "c", s: "C", f: "lm" },
    { m: "v", s: "V", f: "li" }, { m: "b", s: "B", f: "li" }, { m: "n", s: "N", f: "ri" },
    { m: "m", s: "M", f: "ri" }, { m: ",", s: "<", f: "rm" }, { m: ".", s: ">", f: "rr" },
    { m: "/", s: "?", f: "rp" },
    { sp: "shift", f: "ctrl", w: 2.2, label: "Shift" }
  ],
  [
    { sp: "ctrl", f: "ctrl", w: 1.3, label: "Ctrl" },
    { sp: "win", f: "ctrl", w: 1.3, label: "⌘" },
    { sp: "alt", f: "ctrl", w: 1.3, label: "Alt" },
    { m: " ", s: null, f: "thumb", w: 6.2, label: "Space" },
    { sp: "alt", f: "ctrl", w: 1.3, label: "Alt" },
    { sp: "win", f: "ctrl", w: 1.3, label: "⌘" },
    { sp: "menu", f: "ctrl", w: 1.3, label: "☰" },
    { sp: "ctrl", f: "ctrl", w: 1.3, label: "Ctrl" }
  ]
];

/* ---------- Game state ---------- */
const state = {
  index: 0,
  text: "",
  pos: 0,
  correctCount: 0,
  errorCount: 0,
  combo: 0,
  mult: 1,
  score: 0,
  totalScore: 0,
  startTime: null,
  errors: {},
  phase: "idle",      // idle | playing | summary
  noLook: false,
  shiftOn: false,
  muted: false
};

/* ---------- DOM refs ---------- */
let keyboardEl, textDisplay, overlayEl, summaryEl;
let levelNameEl, levelSubEl, progFill, progText;
let hudScore, hudCombo, hudWpm, hudAcc;
const allKeyEls = [];
const shiftEls = [];

/* ============================================================
   Audio (Web Audio synthesized mechanical clicks)
   ============================================================ */
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}
function noiseBuffer(dur) {
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function clickNoise(dur, freq, gain, t) {
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const bp = audioCtx.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 0.9;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(audioCtx.destination);
  src.start(t); src.stop(t + dur);
}
function clickTone(freq, dur, gain, t, type) {
  const o = audioCtx.createOscillator();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start(t); o.stop(t + dur);
}
function playClick(type) {
  if (state.muted || !audioCtx) return;
  const t = audioCtx.currentTime;
  if (type === "correct") {
    clickNoise(0.012, 2800, 0.16, t);   // sharp click
    clickTone(180, 0.05, 0.10, t);       // soft thock
  } else if (type === "error") {
    clickTone(110, 0.14, 0.20, t, "sawtooth");
    clickNoise(0.02, 420, 0.10, t);
  } else {
    clickNoise(0.01, 1600, 0.08, t);
  }
}

/* ============================================================
   Build the on-screen keyboard
   ============================================================ */
function makeKey(k) {
  const el = document.createElement("div");
  el.className = "key finger-" + k.f + (k.bump ? " bump" : "") + (k.sp ? " special" : "");
  el.style.setProperty("--w", k.w || 1);

  if (k.sp) {
    const lab = document.createElement("span");
    lab.className = "special-label";
    lab.textContent = k.label;
    el.appendChild(lab);
    if (k.sp === "shift") {
      el.dataset.shiftkey = "1";
      el.addEventListener("pointerdown", (e) => { e.preventDefault(); toggleShift(); });
      shiftEls.push(el);
    }
    return el;
  }

  const main = document.createElement("span");
  main.className = "main-legend";
  main.textContent = k.m === " " ? "" : (/[a-z]/i.test(k.m) ? k.m.toUpperCase() : k.m);
  el.appendChild(main);

  if (k.s && !/[A-Za-z]/.test(k.s)) {
    const sh = document.createElement("span");
    sh.className = "shift-legend";
    sh.textContent = k.s;
    el.appendChild(sh);
  }

  el.dataset.main = k.m;
  el.dataset.shift = k.s || "";
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); screenTap(k, el); });
  allKeyEls.push(el);
  return el;
}

function buildKeyboard() {
  keyboardEl.innerHTML = "";
  ROWS.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.className = "kb-row";
    row.forEach((k) => rowEl.appendChild(makeKey(k)));
    keyboardEl.appendChild(rowEl);
  });
}

/* Find the key element for a given character */
function keyElForChar(ch) {
  for (const el of allKeyEls) {
    const m = el.dataset.main, s = el.dataset.shift;
    if (m === ch) return el;
    if (s && s === ch) return el;
    if (m && m.length === 1 && /[a-z]/i.test(m) && m.toLowerCase() === ch.toLowerCase()) return el;
  }
  return null;
}

/* ============================================================
   Rendering
   ============================================================ */
function refresh() {
  renderText();
  setNextHighlight();
}

function renderText() {
  textDisplay.innerHTML = "";
  for (let i = 0; i < state.text.length; i++) {
    const span = document.createElement("span");
    const ch = state.text[i];
    span.textContent = ch === " " ? " " : ch;
    span.className = i < state.pos ? "done" : (i === state.pos ? "current" : "pending");
    textDisplay.appendChild(span);
  }
  // keep the active character in view
  const cur = textDisplay.querySelector(".current");
  if (cur) cur.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function setNextHighlight() {
  document.querySelectorAll(".key.next").forEach((e) => e.classList.remove("next"));
  document.querySelectorAll(".key.shift-needed").forEach((e) => e.classList.remove("shift-needed"));
  if (state.pos >= state.text.length) return;
  const exp = state.text[state.pos];
  const el = keyElForChar(exp);
  if (el) el.classList.add("next");
  const needsShift = /[A-Z]/.test(exp) ||
    (el && el.dataset.shift === exp && el.dataset.main !== exp);
  if (needsShift) shiftEls.forEach((s) => s.classList.add("shift-needed"));
}

function flashKey(el, cls) {
  if (!el) return;
  el.classList.add(cls, "pressed");
  setTimeout(() => el.classList.remove(cls, "pressed"), 160);
}

function flashCurrentError() {
  const cur = textDisplay.querySelector(".current");
  if (!cur) return;
  cur.classList.add("error");
  setTimeout(() => cur.classList.remove("error"), 260);
}

/* ============================================================
   Typing engine
   ============================================================ */
function handleChar(ch) {
  const expected = state.text[state.pos];
  if (ch === expected) {
    if (!state.startTime) state.startTime = Date.now();
    state.correctCount++;
    state.combo++;
    state.mult = Math.min(5, 1 + Math.floor(state.combo / 10));
    const gain = 10 * state.mult;
    state.score += gain;
    state.totalScore += gain;
    state.pos++;
    playClick("correct");
    refresh();
    updateHUD();
    if (state.pos >= state.text.length) completeLevel();
    return true;
  } else {
    state.errorCount++;
    state.combo = 0;
    state.mult = 1;
    state.errors[expected] = (state.errors[expected] || 0) + 1;
    playClick("error");
    flashCurrentError();
    updateHUD();
    return false;
  }
}

function screenTap(k, el) {
  if (state.phase !== "playing") return;
  ensureAudio();
  const ch = (state.shiftOn && k.s) ? k.s : k.m;
  const ok = handleChar(ch);
  flashKey(el, ok ? "hit-correct" : "hit-error");
  if (!ok) flashKey(keyElForChar(state.text[state.pos]), "flash-target");
  if (state.shiftOn) { state.shiftOn = false; updateShiftUI(); }
}

/* Physical keyboard */
window.addEventListener("keydown", (e) => {
  if (state.phase !== "playing") return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;   // ignore modifier combos
  if (e.key === " " || e.key === "Tab") e.preventDefault();
  if (e.key === "Tab") return;
  if (e.repeat) return;
  if (e.key.length !== 1) return;                    // ignore Shift, Caps, etc.
  ensureAudio();
  const ok = handleChar(e.key);
  flashKey(keyElForChar(e.key), ok ? "hit-correct" : "hit-error");
  if (!ok) flashKey(keyElForChar(state.text[state.pos]), "flash-target");
});

/* ============================================================
   HUD + scoring
   ============================================================ */
function updateHUD() {
  const elapsed = state.startTime ? (Date.now() - state.startTime) / 60000 : 0;
  const words = state.correctCount / 5;
  const wpm = elapsed > 0 ? Math.round(words / elapsed) : 0;
  const total = state.correctCount + state.errorCount;
  const acc = total > 0 ? Math.round((state.correctCount / total) * 100) : 100;
  const pct = state.text.length ? Math.round((state.pos / state.text.length) * 100) : 0;

  hudScore.textContent = state.totalScore;
  hudCombo.textContent = "x" + state.mult;
  hudWpm.textContent = wpm;
  hudAcc.textContent = acc + "%";
  progFill.style.width = pct + "%";
  progText.textContent = pct + "%";
}

/* ============================================================
   Level flow
   ============================================================ */
function startLevel(i) {
  state.index = i;
  const lv = LEVELS[i];
  state.text = lv.text;
  state.pos = 0;
  state.correctCount = 0;
  state.errorCount = 0;
  state.combo = 0;
  state.mult = 1;
  state.score = 0;
  state.startTime = null;
  state.errors = {};
  state.shiftOn = false;
  state.phase = "playing";

  levelNameEl.textContent = lv.name;
  levelSubEl.textContent = lv.sub;

  updateShiftUI();
  applyNoLook();
  hide(overlayEl);
  hide(summaryEl);
  refresh();
  updateHUD();
}

function completeLevel() {
  state.phase = "summary";
  const elapsed = state.startTime ? (Date.now() - state.startTime) / 60000 : 0;
  const wpm = elapsed > 0 ? Math.round((state.correctCount / 5) / elapsed) : 0;
  const total = state.correctCount + state.errorCount;
  const acc = total > 0 ? Math.round((state.correctCount / total) * 100) : 100;

  const top = Object.entries(state.errors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([c, n]) => ({ c: c === " " ? "␣" : c, n }));

  document.getElementById("sumTitle").textContent =
    state.index < LEVELS.length - 1 ? "Level Complete" : "All Levels Mastered!";
  document.getElementById("sumWpm").textContent = wpm;
  document.getElementById("sumAcc").textContent = acc + "%";
  document.getElementById("sumScore").textContent = state.score;
  document.getElementById("sumErrors").textContent = state.errorCount;

  const keysWrap = document.getElementById("sumKeys");
  keysWrap.innerHTML = "";
  if (top.length === 0) {
    const msg = document.createElement("div");
    msg.className = "pk";
    msg.innerHTML = '<span class="pk-key" style="color:var(--emerald)">✓</span><span class="pk-count">Flawless!</span>';
    keysWrap.appendChild(msg);
  } else {
    top.forEach(({ c, n }) => {
      const pk = document.createElement("div");
      pk.className = "pk";
      pk.innerHTML = '<span class="pk-key">' + c + '</span><span class="pk-count">' + n + "× miss</span>";
      keysWrap.appendChild(pk);
    });
  }

  const btnNext = document.getElementById("btnNext");
  btnNext.textContent = state.index < LEVELS.length - 1 ? "Advance →" : "Finish";

  show(summaryEl);
}

/* ============================================================
   Toggles & controls
   ============================================================ */
function toggleShift() {
  state.shiftOn = !state.shiftOn;
  updateShiftUI();
}
function updateShiftUI() {
  shiftEls.forEach((s) => s.classList.toggle("active", state.shiftOn));
}

function applyNoLook() {
  if (state.noLook) {
    const px = 1.4 + state.index * 0.8;       // blur grows with level
    keyboardEl.style.setProperty("--nl", px.toFixed(1) + "px");
    keyboardEl.classList.add("nolook");
  } else {
    keyboardEl.style.setProperty("--nl", "0px");
    keyboardEl.classList.remove("nolook");
  }
}

function toggleNoLook(btn) {
  state.noLook = !state.noLook;
  btn.setAttribute("aria-pressed", String(state.noLook));
  btn.classList.toggle("active", state.noLook);
  applyNoLook();
}

function toggleMute(btn) {
  state.muted = !state.muted;
  btn.textContent = state.muted ? "Sound: Off" : "Sound: On";
  btn.classList.toggle("muted", state.muted);
  btn.setAttribute("aria-pressed", String(state.muted));
}

/* ============================================================
   Overlay helpers
   ============================================================ */
function show(el) { el.classList.remove("hidden"); }
function hide(el) { el.classList.add("hidden"); }

function buildLevelChips() {
  const wrap = document.getElementById("levelChips");
  wrap.innerHTML = "";
  LEVELS.forEach((lv, i) => {
    const b = document.createElement("button");
    b.className = "chip";
    b.innerHTML = '<span class="chip-num">' + (i + 1) + '</span>' + lv.name +
      '<span class="chip-sub">' + lv.sub + "</span>";
    b.addEventListener("click", () => startLevel(i));
    wrap.appendChild(b);
  });
}

/* ============================================================
   Init
   ============================================================ */
function init() {
  keyboardEl = document.getElementById("keyboard");
  textDisplay = document.getElementById("textDisplay");
  overlayEl = document.getElementById("overlay");
  summaryEl = document.getElementById("summary");
  levelNameEl = document.getElementById("levelName");
  levelSubEl = document.getElementById("levelSub");
  progFill = document.getElementById("progFill");
  progText = document.getElementById("progText");
  hudScore = document.getElementById("hudScore");
  hudCombo = document.getElementById("hudCombo");
  hudWpm = document.getElementById("hudWpm");
  hudAcc = document.getElementById("hudAcc");

  buildKeyboard();
  buildLevelChips();

  document.getElementById("btnStart").addEventListener("click", () => { ensureAudio(); startLevel(0); });
  document.getElementById("btnLevels").addEventListener("click", () => { state.phase = "idle"; show(overlayEl); });
  document.getElementById("btnLevels2").addEventListener("click", () => { hide(summaryEl); show(overlayEl); });
  document.getElementById("btnRestart").addEventListener("click", () => { if (state.text) startLevel(state.index); });
  document.getElementById("btnNoLook").addEventListener("click", (e) => toggleNoLook(e.currentTarget));
  document.getElementById("btnMute").addEventListener("click", (e) => toggleMute(e.currentTarget));

  document.getElementById("btnRetry").addEventListener("click", () => startLevel(state.index));
  document.getElementById("btnNext").addEventListener("click", () => {
    if (state.index < LEVELS.length - 1) startLevel(state.index + 1);
    else { hide(summaryEl); show(overlayEl); }
  });

  // keep WPM ticking while playing
  setInterval(() => { if (state.phase === "playing") updateHUD(); }, 250);

  updateHUD();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
