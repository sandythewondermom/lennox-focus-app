/* Lennox's Focus Program: a small, offline-friendly app. Everything is saved in this browser (localStorage). */
(function () {
  "use strict";
  const P = window.PROGRAM;
  const KEY = "lennoxFocus.v1";
  const CHECKPOINTS = [0, 4, 8, 12];
  const MIN_S = 30, MAX_S = 60; // every exercise lasts 30 to 60 seconds

  // ---------- State ----------
  const blank = () => ({
    startDate: null, phaseOverride: null, stars: 0,
    sessions: {}, habits: {}, sensory: {}, homework: {},
    observations: {}, tracker: {}, adjust: {}, settings: { sound: true }
  });
  let S = load();
  function load() {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return blank(); }
  }
  function save() { S._updatedAt = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); if (window.Cloud) window.Cloud.queue(); }

  // ---------- Dates ----------
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const todayISO = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const niceDate = (s) => parse(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

  function weekOf(dateStr) {
    if (!S.startDate) return 0;
    const d = daysBetween(S.startDate, dateStr);
    return d < 0 ? 0 : Math.floor(d / 7) + 1;
  }
  const currentWeek = () => weekOf(todayISO());
  const defaultPhase = (w) => (w <= 4 ? 1 : w <= 8 ? 2 : 3);
  const currentPhase = () => S.phaseOverride || defaultPhase(Math.max(1, currentWeek()));
  const phase = (id) => P.phases.find((p) => p.id === id);
  function weekRange(w) { // returns [startISO, endISO] for program week w (>=1)
    const start = addDays(S.startDate, (w - 1) * 7);
    return [start, addDays(start, 6)];
  }
  function daysDoneInWeek(w) {
    if (!S.startDate || w < 1) return null;
    const [a] = weekRange(w); if (a > todayISO()) return null; let n = 0;
    for (let i = 0; i < 7; i++) if (S.sessions[addDays(a, i)]?.complete) n++;
    return n;
  }
  function streak() {
    let n = 0, d = todayISO();
    if (!S.sessions[d]?.complete) d = addDays(d, -1);
    while (S.sessions[d]?.complete) { n++; d = addDays(d, -1); }
    return n;
  }

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const view = $("#view");
  const overlay = $("#overlay");
  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function fmt(secs) { secs = Math.max(0, Math.ceil(secs)); return `${Math.floor(secs / 60)}:${pad(secs % 60)}`; }
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Sound (Web Audio, no files needed)
  let actx;
  function beep(freq = 880, dur = 0.15, vol = 0.25) {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = "sine";
      g.gain.setValueAtTime(vol, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* sound not available */ }
  }
  const chime = () => { beep(660, .18); setTimeout(() => beep(880, .18), 180); setTimeout(() => beep(1175, .35), 360); };

  // Keep the screen on during timers, where supported
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && "wakeLock" in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request("screen");
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* ignore */ }
  }

  function confetti(n = 24) {
    const set = ["⭐", "🎉", "✨", "🌟", "💪", "🏆"];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "confetti"; el.textContent = rand(set);
      el.style.left = Math.random() * 100 + "vw";
      el.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
      el.style.animationDelay = Math.random() * .6 + "s";
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 4500);
    }
  }

  function header() {
    const w = currentWeek();
    $("#appTitle").textContent = `${P.childName}'s Focus Program`;
    $("#weekLabel").textContent = !S.startDate || w === 0
      ? "Week 0: getting to know his body"
      : `Week ${w}${w > 12 ? " (keep going!)" : " of 12"} · Phase ${currentPhase()}`;
    $("#starCount").textContent = `⭐ ${S.stars}`;
  }

  // ---------- Router ----------
  let tab = "today", sub = null;
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
  function go(t, s = null) {
    tab = t; sub = s; stopHwTimer(false);
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === t));
    render(); window.scrollTo(0, 0);
  }
  function render() {
    header();
    const fn = { today: renderToday, homework: renderHomework, senses: renderSenses, progress: renderProgress, more: renderMore }[tab];
    view.innerHTML = ""; fn();
  }

  // ---------- TODAY ----------
  function exercisesFor(phId) {
    return phase(phId).exercises.map((e) => (e.kind === "timer" && S.adjust[e.id] ? { ...e, secs: Math.min(MAX_S, Math.max(MIN_S, S.adjust[e.id])) } : e));
  }
  function renderToday() {
    const t = todayISO(), w = currentWeek();
    if (!S.startDate) { renderWelcome(); return; }

    const ph = phase(currentPhase());
    const exs = exercisesFor(ph.id);
    const sess = S.sessions[t] || { done: {} };
    const doneCount = exs.filter((e) => sess.done?.[e.id]).length;

    let html = "";
    if (w === 0) {
      const d = daysBetween(t, S.startDate);
      html += `<div class="card"><h2>👀 Observation week</h2>
        <p>Exercises start on <b>${niceDate(S.startDate)}</b> (in ${d} day${d === 1 ? "" : "s"}). This week, just watch ${esc(P.childName)} and fill in the checklist and the baseline row.</p>
        <div class="row"><button class="btn" data-go="more:checklist">Open the checklist</button><button class="btn ghost" data-go="progress">Baseline row</button></div></div>`;
    }

    html += `<div class="card">
      <div class="row spread"><h2>${ph.emoji} Phase ${ph.id}: ${esc(ph.name)}</h2><span class="pill">${ph.minutes}</span></div>
      <p class="muted small">${w === 0 ? "Preview of phase 1. " : ""}${doneCount} of ${exs.length} moves done today${sess.complete ? " · ✅ finished!" : ""}</p>
      <div class="bar"><div style="width:${(doneCount / exs.length) * 100}%"></div></div>
      <div style="height:14px"></div>
      <button class="btn big ${sess.complete ? "green" : ""}" id="startSession">${sess.complete ? "🔁 Do it again" : doneCount ? "▶️ Keep going" : "▶️ Start today's moves"}</button>
      ${weekStrip()}
      <p class="small muted" style="margin:10px 0 0">🔥 Streak: <b>${streak()}</b> day${streak() === 1 ? "" : "s"} · This week: <b>${w >= 1 ? daysDoneInWeek(w) : 0}</b> of 7 (aim for 5+)</p>
    </div>`;

    html += `<div class="card"><h2>Today's moves</h2><p class="small muted">Tap a box if you did a move outside the guided session.</p>
      ${ph.warmup ? `<p class="small"><b>${esc(ph.warmup)}</b></p>` : ""}
      ${exs.map((e) => `
        <label class="ex check ${sess.done?.[e.id] ? "done" : ""}" style="padding:10px 0">
          <input type="checkbox" data-ex="${e.id}" ${sess.done?.[e.id] ? "checked" : ""}><span class="box"></span>
          <span class="em">${e.emoji}</span>
          <span class="info"><b>${esc(e.name)}</b><span class="small muted">${esc(e.dose)} · ${esc(e.works)}</span></span>
        </label>`).join("")}
    </div>`;

    const h = S.habits[t] || {};
    html += `<div class="card"><h2>Healthy basics today</h2><p class="small muted">Sleep, food, activity and screens often move focus as much as the exercises.</p>
      ${P.habits.map((x) => `
        <label class="check"><input type="checkbox" data-habit="${x.id}" ${h[x.id] ? "checked" : ""}><span class="box"></span>
        <span class="emoji">${x.emoji}</span><span class="label">${esc(x.text)}</span></label>`).join("")}
    </div>`;

    html += `<div class="card"><h2>Note for today</h2>
      <textarea class="text" id="dayNote" placeholder="How did it go? Mood, energy, anything you noticed...">${esc(sess.note || "")}</textarea></div>`;

    view.innerHTML = html;
    $("#startSession").onclick = () => startSession(ph.id);
    view.querySelectorAll("[data-ex]").forEach((el) => el.addEventListener("change", () => {
      const s = S.sessions[t] = S.sessions[t] || { done: {} }; s.done = s.done || {};
      s.done[el.dataset.ex] = el.checked;
      const all = exs.every((e) => s.done[e.id]);
      if (all && !s.complete) { s.complete = true; S.stars += 3; confetti(); toast("All moves done! +3 ⭐"); }
      save(); render();
    }));
    view.querySelectorAll("[data-habit]").forEach((el) => el.addEventListener("change", () => {
      (S.habits[t] = S.habits[t] || {})[el.dataset.habit] = el.checked; save();
    }));
    $("#dayNote").addEventListener("input", (e) => { (S.sessions[t] = S.sessions[t] || { done: {} }).note = e.target.value; save(); });
    bindGo();
  }

  function weekStrip() {
    const t = todayISO(), d = parse(t), dow = (d.getDay() + 6) % 7; // Monday first
    const monday = addDays(t, -dow);
    let out = '<div class="weekstrip">';
    for (let i = 0; i < 7; i++) {
      const day = addDays(monday, i);
      const done = S.sessions[day]?.complete;
      out += `<div class="${done ? "on" : ""} ${day === t ? "today" : ""}">${parse(day).toLocaleDateString(undefined, { weekday: "narrow" })}<b>${done ? "⭐" : parse(day).getDate()}</b></div>`;
    }
    return out + "</div>";
  }

  function renderWelcome() {
    const t = todayISO();
    view.innerHTML = `
      <div class="card"><h2>👋 Welcome!</h2>
        <p>This app walks you and ${esc(P.childName)} through the 12-week focus program: daily moves with a timer, a sensory diet, a homework routine and a weekly check-in. Everything is saved on this device only.</p>
        <div class="note blue"><b>How it starts:</b> Week 0 is for watching, not exercising. Pick the day exercises will begin (about a week from now), use the checklist this week, then the app shows the right moves each day.</div>
        <label class="field">What's your child's name?<input id="kidName" value="${esc(P.childName)}"></label>
        <label class="field">Day 1 of exercises<input type="date" id="startPick" value="${addDays(t, 7)}"></label>
        <div class="row">
          <button class="btn" id="beginObs">Start observation week</button>
          <button class="btn ghost" id="beginNow">Skip ahead, start moves today</button>
        </div>
      </div>
      <div class="card"><h2>Important</h2><p class="small">This program is educational. It is not a diagnosis or a replacement for a pediatrician, occupational therapist, INPP practitioner or psychologist. See <a href="#" data-go="more:help">when to get help</a>.</p></div>`;
    const setName = () => { const n = $("#kidName").value.trim(); if (n) { S.childName = n; P.childName = n; } };
    $("#beginObs").onclick = () => { setName(); S.startDate = $("#startPick").value || addDays(t, 7); save(); toast("Observation week started"); go("more", "checklist"); };
    $("#beginNow").onclick = () => { setName(); S.startDate = t; save(); render(); };
    bindGo();
  }

  // ---------- Guided session (kid mode) ----------
  let sessionState = null, tick = null, metro = null;
  function startSession(phId) {
    const exs = exercisesFor(phId);
    const t = todayISO();
    const sess = S.sessions[t] || { done: {} };
    let first = exs.findIndex((e) => !sess.done?.[e.id]);
    if (first < 0) first = 0;
    sessionState = { phId, exs, i: -1, startAt: first };
    overlay.hidden = false; document.body.style.overflow = "hidden";
    keepAwake(true);
    showRules();
  }
  function closeSession() {
    clearInterval(tick); stopMetro(); keepAwake(false);
    overlay.hidden = true; overlay.innerHTML = ""; document.body.style.overflow = "";
    sessionState = null; render();
  }
  function ovTop(i, n) {
    const t = todayISO(), done = S.sessions[t]?.done || {};
    const dots = sessionState.exs.map((e, k) => `<i class="${k === i ? "cur" : done[e.id] ? "done" : ""}"></i>`).join("");
    return `<div class="ov-top"><button class="ov-close" id="ovClose">✕ Stop</button><div class="dots">${n ? dots : ""}</div><span style="width:70px;text-align:right;font-weight:700">${n ? `${i + 1}/${n}` : ""}</span></div>`;
  }
  function showRules() {
    overlay.innerHTML = `${ovTop(-1, 0)}
      <div class="ov-body">
        <div class="big-emoji">🐢</div>
        <div class="ov-name">Ready, ${esc(P.childName)}?</div>
        <div class="ov-how">Slow is the secret. Count "one-thousand-one" for each move.</div>
        <div class="ov-how small" style="opacity:.85">Grown-up: barefoot on a mat, no screens. ${esc(phase(sessionState.phId).warmup || "")}</div>
      </div>
      <div class="ov-actions"><button class="btn white" id="go">Let's go! 🚀</button></div>`;
    $("#ovClose").onclick = closeSession;
    $("#go").onclick = () => { beep(700); showEx(sessionState.startAt); };
  }
  function showEx(i) {
    clearInterval(tick); stopMetro();
    const st = sessionState; st.i = i;
    if (i >= st.exs.length) { showBreathing(); return; }
    const e = st.exs[i], n = st.exs.length;
    let center = "";
    if (e.kind === "timer") {
      center = `<div class="ring"><svg width="190" height="190"><circle cx="95" cy="95" r="84" stroke="rgba(6,63,56,.15)" stroke-width="14" fill="none"/>
        <circle id="arc" cx="95" cy="95" r="84" stroke="#063f38" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="527.8" stroke-dashoffset="0"/></svg>
        <div class="num" id="tnum">${fmt(e.secs)}</div></div>
        <div class="row" style="justify-content:center"><button class="btn clear sm" id="minus">−5 s</button><span>Time: <b id="holdSecs">${e.secs}</b> s</span><button class="btn clear sm" id="plus">+5 s</button></div>`;
    } else {
      center = `<div class="counter"><span id="cnt">0</span><small> / ${e.reps}</small></div>
        <button class="tapper" id="tap">TAP<br><span style="font-size:15px;font-weight:600">after each one</span></button>`;
    }
    overlay.innerHTML = `${ovTop(i, n)}
      <div class="ov-body">
        <div class="big-emoji">${e.emoji}</div>
        <div class="ov-name">${esc(e.name)}</div>
        <div class="ov-how">${esc(e.how)}</div>
        <span class="ov-dose">${esc(e.dose)}</span>
        ${center}
        <div class="cheer" id="cheer"></div>
      </div>
      <div class="ov-actions">
        <button class="btn clear" id="prev" ${i === 0 ? "disabled" : ""}>◀</button>
        ${e.kind === "timer" ? `<button class="btn white" id="startT">▶ Start</button>` : ""}
        ${e.metronome ? `<button class="btn clear" id="beat">🥁 Beat</button>` : ""}
        <button class="btn ${e.kind === "timer" ? "clear" : "white"}" id="done">Done ✓</button>
      </div>`;
    $("#ovClose").onclick = closeSession;
    $("#prev").onclick = () => showEx(i - 1);
    $("#done").onclick = () => finishEx(e, i);
    if (e.metronome) $("#beat").onclick = () => (metro ? stopMetro() : startMetro(e.metronome));
    if (e.kind === "timer") {
      let total = e.secs, left = total, running = false, endAt = 0;
      const arc = $("#arc"), num = $("#tnum"), C = 527.8;
      const draw = () => { num.textContent = fmt(left); arc.style.strokeDashoffset = String(C * (1 - left / total)); };
      $("#startT").onclick = () => {
        if (running) { running = false; clearInterval(tick); $("#startT").textContent = "▶ Start"; return; }
        if (left <= 0) left = total;
        running = true; endAt = Date.now() + left * 1000; $("#startT").textContent = "⏸ Pause"; beep(600, .1);
        tick = setInterval(() => {
          left = (endAt - Date.now()) / 1000;
          if (left <= 3.05 && left > 0 && Math.abs(left - Math.round(left)) < .06) beep(520, .08, .15);
          if (left <= 0) { left = 0; draw(); clearInterval(tick); running = false; chime(); $("#cheer").textContent = rand(P.cheers); setTimeout(() => sessionState && sessionState.i === i && finishEx(e, i), 1200); return; }
          draw();
        }, 100);
      };
      {
        const adj = (d) => { if (running) return; total = Math.min(MAX_S, Math.max(MIN_S, total + d)); left = total; S.adjust[e.id] = total; e.secs = total; save(); $("#holdSecs").textContent = total; draw(); };
        $("#minus").onclick = () => adj(-5); $("#plus").onclick = () => adj(5);
      }
    } else {
      let c = 0;
      $("#tap").onclick = () => {
        if (c >= e.reps) return;
        c++; $("#cnt").textContent = c; beep(500 + c * 25, .08, .18);
        if (c === e.reps) { chime(); $("#cheer").textContent = rand(P.cheers); setTimeout(() => sessionState && sessionState.i === i && finishEx(e, i), 1000); }
        else if (c === Math.ceil(e.reps / 2)) $("#cheer").textContent = "Halfway! Keep it slow 🐢";
      };
    }
  }
  function finishEx(e, i) {
    const t = todayISO();
    const s = S.sessions[t] = S.sessions[t] || { done: {} }; s.done = s.done || {};
    if (!s.done[e.id]) { s.done[e.id] = true; S.stars += 1; }
    save(); $("#starCount").textContent = `⭐ ${S.stars}`;
    showEx(i + 1);
  }
  function showBreathing() {
    overlay.innerHTML = `${ovTop(-1, 0)}
      <div class="ov-body">
        <div class="ov-name">Belly breaths</div>
        <div class="ov-how">Hand on your tummy. Breathe in slowly as the circle grows, out as it shrinks.</div>
        <div class="breath" id="breath">Ready</div>
        <div class="cheer" id="bcount"></div>
      </div>
      <div class="ov-actions"><button class="btn white" id="bgo">Start breathing</button><button class="btn clear" id="bskip">Skip</button></div>`;
    $("#ovClose").onclick = closeSession;
    $("#bskip").onclick = celebrate;
    $("#bgo").onclick = () => {
      $("#bgo").disabled = true;
      let n = 0; const b = $("#breath");
      const cycle = () => {
        if (!sessionState) return;
        if (n >= 3) { celebrate(); return; }
        n++; $("#bcount").textContent = `Breath ${n} of 3`;
        b.classList.add("in"); b.textContent = "In..."; beep(440, .2, .12);
        setTimeout(() => { if (!sessionState) return; b.classList.remove("in"); b.textContent = "Out..."; beep(330, .2, .12); setTimeout(cycle, 5000); }, 4000);
      };
      cycle();
    };
  }
  function celebrate() {
    const t = todayISO();
    const s = S.sessions[t] = S.sessions[t] || { done: {} };
    let bonus = 0;
    if (!s.complete) { s.complete = true; bonus = 3; S.stars += 3; }
    save(); keepAwake(false);
    const st = streak();
    overlay.innerHTML = `${ovTop(-1, 0)}
      <div class="ov-body">
        <div class="big-emoji">🏆</div>
        <div class="ov-name">Amazing work, ${esc(P.childName)}!</div>
        <div class="ov-how">Now a big drink of water 💧</div>
        <div class="ov-dose">⭐ ${S.stars} stars${bonus ? ` (+${bonus} bonus)` : ""}</div>
        <div class="ov-how">🔥 ${st} day${st === 1 ? "" : "s"} in a row</div>
      </div>
      <div class="ov-actions"><button class="btn white" id="fin">Finish</button></div>`;
    chime(); confetti(40);
    $("#ovClose").onclick = closeSession; $("#fin").onclick = closeSession;
  }
  function startMetro(bpm) {
    let on = true; metro = setInterval(() => { beep(on ? 1000 : 800, .05, .3); on = !on; }, 60000 / bpm);
    const b = $("#beat"); if (b) b.textContent = "🥁 Stop beat";
  }
  function stopMetro() { clearInterval(metro); metro = null; const b = $("#beat"); if (b) b.textContent = "🥁 Beat"; }

  // ---------- HOMEWORK ----------
  let hw = { running: false, mode: "work", total: 15 * 60, left: 15 * 60, endAt: 0, int: null };
  function stopHwTimer(keep = true) { clearInterval(hw.int); hw.running = false; if (!keep) keepAwake(false); }
  function renderHomework() {
    const t = todayISO();
    const H = S.homework[t] = S.homework[t] || { steps: {}, tasks: [] };
    let html = `<div class="card"><h2>⏱️ Focus timer</h2>
      <div class="seg" id="hwModes">
        ${[["work", 15, "Work 15"], ["work", 20, "Work 20"], ["break", 4, "Move break 4"], ["reset", 4, "Heavy work 4"]]
          .map(([m, min, l]) => `<button data-mode="${m}" data-min="${min}" class="${hw.mode === m && hw.total === min * 60 ? "on" : ""}">${l}</button>`).join("")}
      </div>
      <div class="pie-wrap" style="margin-top:16px">
        <div class="pie" id="pie"><div class="time" id="hwTime">${fmt(hw.left)}</div></div>
        <div class="muted small" id="hwHint">${hwHint()}</div>
        <div class="row"><button class="btn ${hw.running ? "plain" : ""}" id="hwStart">${hw.running ? "⏸ Pause" : "▶ Start"}</button><button class="btn plain" id="hwReset">↺ Reset</button></div>
      </div></div>`;

    html += `<div class="card"><h2>Today's tasks</h2><p class="small muted">Write the tasks, let ${esc(P.childName)} pick the order and guess the minutes.</p>
      <div id="tasks">${H.tasks.map((k, i) => `
        <div class="task ${k.done ? "done" : ""}">
          <label class="check" style="border:0;padding:0"><input type="checkbox" data-task="${i}" ${k.done ? "checked" : ""}><span class="box"></span></label>
          <span class="t">${esc(k.text)}${k.mins ? ` <span class="muted small">· ~${esc(k.mins)} min</span>` : ""}</span>
          <button class="x" data-del="${i}" aria-label="Remove">×</button>
        </div>`).join("") || '<p class="muted small">No tasks yet.</p>'}</div>
      <form id="addTask" class="row" style="margin-top:10px">
        <input class="text" id="taskText" placeholder="e.g. Math page 12" style="flex:3;margin:0" required>
        <input class="text" id="taskMins" type="number" min="1" max="120" placeholder="min" style="flex:1;margin:0;min-width:70px">
        <button class="btn">Add</button>
      </form></div>`;

    html += `<div class="card"><h2>The homework routine</h2>
      ${P.homeworkSteps.map((s, i) => `
        <label class="check"><input type="checkbox" data-step="${s.id}" ${H.steps[s.id] ? "checked" : ""}><span class="box"></span>
        <span class="emoji">${s.emoji}</span><span class="label"><b>${i + 1}. ${esc(s.text)}</b><span class="small muted">${esc(s.detail)}</span></span></label>`).join("")}
    </div>`;

    html += `<div class="card"><h2>Tips that help</h2><ul class="small">${P.homeworkTips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    view.innerHTML = html;
    drawPie();

    view.querySelectorAll("#hwModes button").forEach((b) => b.onclick = () => {
      stopHwTimer(); hw.mode = b.dataset.mode; hw.total = hw.left = Number(b.dataset.min) * 60; render();
    });
    $("#hwStart").onclick = () => {
      if (hw.running) { stopHwTimer(); render(); return; }
      if (hw.left <= 0) hw.left = hw.total;
      hw.running = true; hw.endAt = Date.now() + hw.left * 1000; keepAwake(true); beep(600, .1);
      hw.int = setInterval(() => {
        hw.left = (hw.endAt - Date.now()) / 1000;
        if (hw.left <= 0) {
          hw.left = 0; stopHwTimer(false); chime();
          if (hw.mode === "work") { S.stars += 1; save(); toast("Work block done! +1 ⭐ Time to move."); }
          else toast("Break over. Back to the desk!");
          if (tab === "homework") render();
          return;
        }
        if (tab === "homework") drawPie();
      }, 250);
      $("#hwStart").textContent = "⏸ Pause"; $("#hwStart").classList.add("plain");
    };
    $("#hwReset").onclick = () => { stopHwTimer(false); hw.left = hw.total; render(); };

    view.querySelectorAll("[data-step]").forEach((el) => el.onchange = () => { H.steps[el.dataset.step] = el.checked; save(); });
    view.querySelectorAll("[data-task]").forEach((el) => el.onchange = () => {
      const k = H.tasks[el.dataset.task]; k.done = el.checked;
      if (k.done) { S.stars += 1; toast("Task done! +1 ⭐"); }
      save(); render();
    });
    view.querySelectorAll("[data-del]").forEach((el) => el.onclick = () => { H.tasks.splice(Number(el.dataset.del), 1); save(); render(); });
    $("#addTask").onsubmit = (ev) => {
      ev.preventDefault();
      const text = $("#taskText").value.trim(); if (!text) return;
      H.tasks.push({ text, mins: $("#taskMins").value, done: false }); save(); render();
    };
  }
  function hwHint() {
    return hw.mode === "work" ? "One task, clear desk, tablets in another room."
      : hw.mode === "break" ? "10 jumping jacks, crab walk, wall push-ups. No screens."
      : "Push a wall, carry something heavy, tug of war.";
  }
  function drawPie() {
    const pie = $("#pie"); if (!pie) return;
    const frac = hw.total ? hw.left / hw.total : 0;
    const color = hw.mode === "work" ? "#2fd3b5" : hw.mode === "break" ? "#39ff14" : "#e8792b";
    pie.style.background = `conic-gradient(${color} ${frac * 360}deg, #f1f3f7 0)`;
    $("#hwTime").textContent = fmt(hw.left);
  }

  // ---------- SENSES ----------
  function renderSenses() {
    const t = todayISO();
    const D = S.sensory[t] = S.sensory[t] || {};
    const total = Object.values(D).reduce((a, arr) => a + (arr?.length || 0), 0);
    let html = `<div class="card"><h2>🌈 Sensory diet</h2>
      <p class="small">The goal is a calm, alert body when focus matters. Heavy work (pushing, pulling, carrying) is the safest choice: it calms a wired child and wakes up a sleepy one. Pick 1 or 2 ideas per time of day.</p>
      <p class="small muted">Done today: <b>${total}</b></p></div>`;
    html += P.sensory.map((slot) => `
      <div class="card"><div class="row spread"><h2>${slot.emoji} ${esc(slot.time)}</h2><span class="pill green">${esc(slot.goal)}</span></div>
        <div class="chips">${slot.ideas.map((idea, i) => `<button class="chip ${(D[slot.id] || []).includes(i) ? "on" : ""}" data-slot="${slot.id}" data-i="${i}">${esc(idea)}</button>`).join("")}</div>
      </div>`).join("");
    html += `<div class="note">💡 ${esc(P.sensoryTip)}</div>`;
    view.innerHTML = html;
    view.querySelectorAll(".chip").forEach((c) => c.onclick = () => {
      const arr = D[c.dataset.slot] = D[c.dataset.slot] || [];
      const i = Number(c.dataset.i), k = arr.indexOf(i);
      if (k >= 0) arr.splice(k, 1); else arr.push(i);
      save(); c.classList.toggle("on");
    });
  }

  // ---------- PROGRESS ----------
  let trackWeek = null;
  function renderProgress() {
    const w = Math.min(12, currentWeek());
    if (trackWeek === null) trackWeek = w;
    const row = S.tracker[trackWeek] = S.tracker[trackWeek] || {};
    const auto = daysDoneInWeek(trackWeek);
    const isCheck = CHECKPOINTS.includes(trackWeek);

    let html = `<div class="card"><h2>📅 Weekly check-in</h2>
      <p class="small muted">Fill one each Sunday. Rate 1 (very hard) to 5 (easy). Ask the teacher for one sentence of feedback every two weeks.</p>
      <label class="field">Week
        <select id="weekSel">${Array.from({ length: 13 }, (_, k) => `<option value="${k}" ${k === trackWeek ? "selected" : ""}>${k === 0 ? "Week 0 (baseline)" : `Week ${k}`}${S.startDate && k ? ` · ${niceDate(weekRange(k)[0])}` : ""}${S.tracker[k] && Object.keys(S.tracker[k]).length ? " ✓" : ""}</option>`).join("")}</select></label>
      ${trackWeek > 0 ? `<p>Days routine done: <b>${auto ?? "-"}</b> of 7 <span class="small muted">(counted automatically)</span></p>` : ""}
      ${isCheck ? `<div class="note blue small">This is a checkpoint week. Redo the <a href="#" data-go="more:checklist">observation checklist and movement screens</a> too.</div>` : ""}
      ${P.trackerFields.map((f) => f.scale ? `
        <div class="field">${esc(f.label)}
          <div class="scale" data-field="${f.id}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="${Number(row[f.id]) === n ? "on" : ""}" data-v="${n}">${n}</button>`).join("")}</div>
          <div class="scale-hint"><span>very hard</span><span>easy</span></div></div>`
        : `<label class="field">${esc(f.label)}<input type="number" inputmode="decimal" min="0" step="${f.step}" data-num="${f.id}" value="${esc(row[f.id] ?? "")}"></label>`).join("")}
      <label class="field">Teacher or parent notes<textarea data-num="notes">${esc(row.notes || "")}</textarea></label>
    </div>`;

    html += `<div class="card chart"><h2>📈 How it's going</h2>${chart()}</div>`;
    html += `<div class="card"><div class="row spread"><h2>All weeks</h2><button class="btn ghost sm no-print" id="csv">⬇ Download CSV</button></div>${trackerTable()}</div>`;
    html += `<div class="note small">At week 12, compare with the baseline. Clear gains mean keep going with phase 3 and a maintenance routine 3 to 4 days a week. Little or no change is useful information too: it is a good time for a professional assessment.</div>`;
    view.innerHTML = html;

    $("#weekSel").onchange = (e) => { trackWeek = Number(e.target.value); render(); };
    view.querySelectorAll(".scale").forEach((sc) => sc.querySelectorAll("button").forEach((b) => b.onclick = () => {
      row[sc.dataset.field] = Number(b.dataset.v); save();
      sc.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      refreshProgressBits();
    }));
    view.querySelectorAll("[data-num]").forEach((el) => el.oninput = () => {
      const v = el.value; if (v === "") delete row[el.dataset.num]; else row[el.dataset.num] = el.tagName === "TEXTAREA" ? v : Number(v);
      save(); refreshProgressBits();
    });
    $("#csv").onclick = downloadCSV;
    bindGo();
  }
  function refreshProgressBits() {
    const c = view.querySelector(".chart"); if (c) c.innerHTML = `<h2>📈 How it's going</h2>${chart()}`;
    const tw = view.querySelector(".table-wrap"); if (tw) tw.outerHTML = trackerTable();
  }
  function trackerTable() {
    const cols = [["Week", (k) => (k === 0 ? "0" : k)], ["Days", (k) => (k ? daysDoneInWeek(k) ?? "" : "")]]
      .concat(P.trackerFields.map((f) => [f.label.replace(" (hours)", " h").replace(" (s)", " s"), (k) => S.tracker[k]?.[f.id] ?? ""]))
      .concat([["Notes", (k) => S.tracker[k]?.notes ?? ""]]);
    return `<div class="table-wrap"><table><thead><tr>${cols.map((c) => `<th>${esc(c[0])}</th>`).join("")}</tr></thead><tbody>
      ${Array.from({ length: 13 }, (_, k) => `<tr>${cols.map((c, j) => `<td class="${j < cols.length - 1 ? "num" : ""}">${esc(c[1](k))}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div>`;
  }
  function chart() {
    const series = [["focus", "#0d9483", "Homework focus"], ["starts", "#e8792b", "Starts alone"], ["calm", "#2bd90f", "Calm body"]];
    const has = series.some(([id]) => Object.values(S.tracker).some((r) => r && r[id]));
    if (!has) return `<p class="muted small">Your chart appears here once you fill in a check-in or two.</p>`;
    const W = 340, H = 180, L = 28, R = 10, T = 10, B = 26;
    const x = (k) => L + (k / 12) * (W - L - R), y = (v) => T + (1 - (v - 1) / 4) * (H - T - B);
    let g = "";
    for (let v = 1; v <= 5; v++) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e7f0"/><text x="${L - 8}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#5d6779">${v}</text>`;
    for (let k = 0; k <= 12; k += 2) g += `<text x="${x(k)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="#5d6779">${k === 0 ? "base" : "w" + k}</text>`;
    series.forEach(([id, col]) => {
      const pts = []; for (let k = 0; k <= 12; k++) { const v = S.tracker[k]?.[id]; if (v) pts.push([x(k), y(v)]); }
      if (pts.length > 1) g += `<polyline fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((p) => p.join(",")).join(" ")}"/>`;
      pts.forEach(([a, b]) => g += `<circle cx="${a}" cy="${b}" r="3.5" fill="${col}"/>`);
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly ratings chart">${g}</svg>
      <div class="legend">${series.map(([, c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join("")}</div>`;
  }
  function downloadCSV() {
    const head = ["Week", "Week starts", "Days routine done"].concat(P.trackerFields.map((f) => f.label), ["Notes"]);
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [head.map(q).join(",")];
    for (let k = 0; k <= 12; k++) {
      const r = S.tracker[k] || {};
      lines.push([k, S.startDate && k ? weekRange(k)[0] : "", k ? daysDoneInWeek(k) ?? "" : ""].concat(P.trackerFields.map((f) => r[f.id] ?? ""), [r.notes || ""]).map(q).join(","));
    }
    download(`${P.childName}-focus-tracker.csv`, lines.join("\n"), "text/csv");
  }
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- MORE ----------
  function renderMore() {
    if (sub === "checklist") return renderChecklist();
    if (sub === "how") return renderHow();
    if (sub === "help") return renderHelp();
    if (sub === "settings") return renderSettings();
    view.innerHTML = `<div class="card menu">
      <button data-sub="checklist"><span class="em">👀</span>Observation checklist and movement screens<span class="arrow">›</span></button>
      <button data-sub="how"><span class="em">📖</span>How the program works<span class="arrow">›</span></button>
      <button data-sub="help"><span class="em">🩺</span>When to get a professional evaluation<span class="arrow">›</span></button>
      <button data-sub="settings"><span class="em">⚙️</span>Settings and backup<span class="arrow">›</span></button>
    </div>
    <p class="small muted" style="text-align:center">Educational program, not a diagnosis. Based on the work of Sally Goddard Blythe (INPP), A. Jean Ayres, Peg Dawson and Richard Guare, and Russell Barkley.</p>`;
    view.querySelectorAll("[data-sub]").forEach((b) => b.onclick = () => go("more", b.dataset.sub));
  }
  const backBtn = () => `<button class="back" id="back">‹ More</button>`;
  function bindBack() { const b = $("#back"); if (b) b.onclick = () => go("more"); }
  function bindGo() {
    view.querySelectorAll("[data-go]").forEach((el) => el.onclick = (ev) => {
      ev.preventDefault(); const [t, s] = el.dataset.go.split(":"); go(t, s || null);
    });
  }

  let checkpoint = null;
  function renderChecklist() {
    if (checkpoint === null) { const w = currentWeek(); checkpoint = CHECKPOINTS.filter((c) => c <= w).pop() ?? 0; }
    const O = S.observations[checkpoint] = S.observations[checkpoint] || { checks: {}, screens: {}, values: {} };
    const ticks = P.observation.filter((o) => O.checks[o.id]).length;
    const flagged = P.screens.filter((s) => O.screens[s.id] === "noticed").length;
    let html = `${backBtn()}<div class="card"><h2>👀 Observation checklist</h2>
      <div class="seg" id="cpSeg">${CHECKPOINTS.map((c) => `<button data-cp="${c}" class="${c === checkpoint ? "on" : ""}">${c === 0 ? "Week 0" : `Week ${c}`}</button>`).join("")}</div>
      <p class="small muted" style="margin-top:10px">Do this in week 0, then again at weeks 4, 8 and 12. Tick what you see <b>often</b> (most days), not once. Three or more ticks in one area show where to lean. These are home observations, not tests.</p>
      ${O.date ? `<p class="small">Last updated ${niceDate(O.date)}</p>` : ""}
      <h3>Daily life signs <span class="pill orange">${ticks} ticked</span></h3>
      ${P.observation.map((o) => `<label class="check"><input type="checkbox" data-obs="${o.id}" ${O.checks[o.id] ? "checked" : ""}><span class="box"></span>
        <span class="label">${esc(o.text)}${o.tag ? ` <span class="small muted">(${esc(o.tag)})</span>` : ""}</span></label>`).join("")}
    </div>
    <div class="card"><h2>Movement screens <span class="pill orange">${flagged} noticed</span></h2><p class="small muted">Watch, do not coach.</p>
      ${P.screens.map((s) => `
        <div style="padding:10px 0;border-bottom:1px solid var(--line)">
          <b>${esc(s.name)}</b>
          <div class="small">${esc(s.how)}</div>
          <div class="small muted">Look for: ${esc(s.notice)}</div>
          <div class="seg" style="margin-top:8px" data-screen="${s.id}">
            <button data-v="fine" class="${O.screens[s.id] === "fine" ? "on" : ""}">👍 Looks fine</button>
            <button data-v="noticed" class="${O.screens[s.id] === "noticed" ? "on" : ""}">👀 Noticed this</button>
          </div>
          ${s.measure ? `<label class="field small">${esc(s.measure)}<input type="number" min="0" data-val="${s.id}" value="${esc(O.values[s.id] ?? "")}"></label>` : ""}
        </div>`).join("")}
      <label class="field">Notes<textarea data-onote="1">${esc(O.notes || "")}</textarea></label>
    </div>
    ${compareBox()}`;
    view.innerHTML = html;
    bindBack();
    const touch = () => { O.date = todayISO(); save(); };
    view.querySelectorAll("[data-cp]").forEach((b) => b.onclick = () => { checkpoint = Number(b.dataset.cp); render(); });
    view.querySelectorAll("[data-obs]").forEach((el) => el.onchange = () => { O.checks[el.dataset.obs] = el.checked; touch(); render(); });
    view.querySelectorAll("[data-screen]").forEach((sg) => sg.querySelectorAll("button").forEach((b) => b.onclick = () => {
      O.screens[sg.dataset.screen] = O.screens[sg.dataset.screen] === b.dataset.v ? null : b.dataset.v; touch(); render();
    }));
    view.querySelectorAll("[data-val]").forEach((el) => el.oninput = () => { O.values[el.dataset.val] = el.value; touch(); });
    $("[data-onote]").oninput = (e) => { O.notes = e.target.value; touch(); };
  }
  function compareBox() {
    const done = CHECKPOINTS.filter((c) => S.observations[c] && (Object.values(S.observations[c].checks || {}).some(Boolean) || Object.values(S.observations[c].screens || {}).some(Boolean)));
    if (done.length < 2) return "";
    return `<div class="card"><h2>Compare checkpoints</h2><div class="table-wrap"><table>
      <thead><tr><th></th>${done.map((c) => `<th>Wk ${c}</th>`).join("")}</tr></thead><tbody>
      <tr><td>Signs ticked</td>${done.map((c) => `<td class="num">${P.observation.filter((o) => S.observations[c].checks[o.id]).length}</td>`).join("")}</tr>
      <tr><td>Screens noticed</td>${done.map((c) => `<td class="num">${P.screens.filter((s) => S.observations[c].screens[s.id] === "noticed").length}</td>`).join("")}</tr>
      ${P.screens.filter((s) => s.measure).map((s) => `<tr><td>${esc(s.name)} (s)</td>${done.map((c) => `<td class="num">${esc(S.observations[c].values?.[s.id] ?? "")}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div><p class="small muted">Fewer ticks over time is the direction you want.</p></div>`;
  }

  function renderHow() {
    view.innerHTML = `${backBtn()}
      <div class="card"><h2>📖 How to use the program</h2><ol class="small">
        <li><b>Week 0:</b> observe with the checklist and fill in the baseline check-in. No exercises yet.</li>
        <li><b>Weeks 1 to 12:</b> follow the phases in order.</li>
        <li><b>Same time every day.</b> Short and daily beats long and occasional. Five days a week is the minimum that tends to show change.</li>
        <li><b>Watch, do not correct constantly.</b> Three slow, controlled repetitions beat ten fast ones.</li>
        <li><b>Back off if he gets worse.</b> If tiredness, emotions or clumsiness rise for more than a few days, drop back a phase or halve the repetitions.</li>
      </ol></div>
      <div class="card"><h2>Rules for every session</h2><ul class="small">${P.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        <p class="small">Do it at a calm time (before school, or after an afternoon snack), never as a punishment, and not right before bed if it energizes him.</p></div>
      <div class="card"><h2>The three phases</h2>
        ${P.phases.map((p) => `<h3>${p.emoji} Phase ${p.id}: ${esc(p.name)} <span class="pill">${p.weeks}</span></h3>
          <ul class="small">${p.exercises.map((e) => `<li><b>${esc(e.name)}</b> (${esc(e.dose)}): ${esc(e.how)}</li>`).join("")}</ul>`).join("")}
        <div class="note small">${esc(P.phaseRule)} If the reflex screens still show strong responses at week 12, keep phase 2 going longer rather than pushing ahead; INPP programs often run 9 to 12 months.</div>
      </div>
      <div class="card"><h2>Why movement affects focus</h2><p class="small">Attention sits on top of a body that has to be organized first. If balance, posture and sensing the body take effort, there is less left over for listening and thinking. Sally Goddard Blythe (INPP) describes retained baby reflexes; A. Jean Ayres described sensory integration; Dawson, Guare and Barkley describe focus as a set of skills that grows with outside supports like timers and checklists.</p>
        <p class="small">Research on reflex and sensory programs is mixed, while daily exercise, good sleep and executive function supports have solid evidence. Use this as a low-risk foundation and track results honestly.</p></div>`;
    bindBack();
  }

  function renderHelp() {
    view.innerHTML = `${backBtn()}
      <div class="card"><h2>🩺 When to get a professional evaluation</h2>
        <p class="small">Seek help sooner rather than later. Starting this program does not mean waiting 12 weeks if any of these apply.</p>
        ${P.help.map((h) => `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b class="small">${esc(h.see)}</b><div class="small muted">→ ${esc(h.who)}</div></div>`).join("")}
        <p class="small" style="margin-top:12px">Bring the tracker (download it from Progress) to appointments; dated observations help professionals a lot.</p>
      </div>`;
    bindBack();
  }

  function renderSettings() {
    const w = currentWeek();
    view.innerHTML = `${backBtn()}
      <div class="card" id="cloudBox"></div>
      <div class="card"><h2>⚙️ Settings</h2>
        <label class="field">Child's name<input id="setName" value="${esc(P.childName)}"></label>
        <label class="field">Day 1 of exercises<input type="date" id="setStart" value="${S.startDate || ""}"></label>
        <p class="small muted">Today is ${w === 0 ? "week 0 (observation)" : `week ${w}`}. The app suggests phase ${defaultPhase(Math.max(1, w))} for this week.</p>
        <label class="field">Phase to show
          <select id="setPhase">
            <option value="">Automatic (by week)</option>
            ${P.phases.map((p) => `<option value="${p.id}" ${S.phaseOverride === p.id ? "selected" : ""}>Always phase ${p.id}: ${esc(p.name)}</option>`).join("")}
          </select></label>
        <p class="small muted">${esc(P.phaseRule)}</p>
        <label class="check"><input type="checkbox" id="setSound" ${S.settings.sound ? "checked" : ""}><span class="box"></span><span class="label">Sounds (timer beeps and chimes)</span></label>
      </div>
      <div class="card"><h2>💾 Backup</h2>
        <p class="small">Everything is stored only in this browser on this device. Download a backup now and then, and use it to move to a new phone or tablet.</p>
        <div class="row"><button class="btn ghost" id="exp">⬇ Download backup</button>
        <label class="btn plain">⬆ Restore backup<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
      </div>
      <div class="card"><h2>Start over</h2><p class="small">Erases all progress on this device.</p><button class="btn danger" id="reset">Erase everything</button></div>`;
    bindBack();
    if (window.Cloud) window.Cloud.renderBox($("#cloudBox"));
    $("#setName").oninput = (e) => { const n = e.target.value.trim(); if (n) { S.childName = n; P.childName = n; save(); header(); } };
    $("#setStart").onchange = (e) => { S.startDate = e.target.value || null; save(); trackWeek = null; checkpoint = null; render(); toast("Start date saved"); };
    $("#setPhase").onchange = (e) => { S.phaseOverride = e.target.value ? Number(e.target.value) : null; save(); render(); toast("Phase saved"); };
    $("#setSound").onchange = (e) => { S.settings.sound = e.target.checked; save(); };
    $("#exp").onclick = () => download(`${P.childName}-focus-backup-${todayISO()}.json`, JSON.stringify(S, null, 2), "application/json");
    $("#imp").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then((txt) => {
        const data = JSON.parse(txt);
        if (!data || typeof data !== "object" || !("sessions" in data)) throw new Error("bad");
        S = Object.assign(blank(), data); if (S.childName) P.childName = S.childName; save(); render(); toast("Backup restored");
      }).catch(() => toast("That file isn't a backup from this app"));
    };
    $("#reset").onclick = () => {
      const b = $("#reset");
      if (b.dataset.confirm) { localStorage.removeItem(KEY); S = blank(); P.childName = "Lennox"; trackWeek = null; checkpoint = null; go("today"); toast("Everything erased"); }
      else { b.dataset.confirm = "1"; b.textContent = "Tap again to erase everything"; }
    };
  }

  // Used by cloud.js to read and replace the saved data
  window.FocusApp = {
    get: () => S,
    replace(data) {
      S = Object.assign(blank(), data);
      P.childName = S.childName || P.childName;
      localStorage.setItem(KEY, JSON.stringify(S));
      trackWeek = null; checkpoint = null; render();
    }
  };

  // ---------- Boot ----------
  if (S.childName) P.childName = S.childName;
  document.addEventListener("visibilitychange", () => { if (!document.hidden && tab === "today" && overlay.hidden) render(); });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  render();
})();
