/* Optional cloud sync with Supabase. If config.js is empty, the app works on this device only. */
(function () {
  "use strict";
  const C = window.CLOUD_CONFIG || {};
  const CHILD_KEY = "kidsApps.childId";
  const enabled = !!(C.url && C.key);
  let sb = null; // created once the Supabase library has loaded (in the background, so the app never waits for it)
  let user = null, childId = localStorage.getItem(CHILD_KEY), children = [], status = "", timer = null, ready = false;
  const A = () => window.FocusApp;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const setStatus = (s) => { status = s; const el = document.getElementById("cloudStatus"); if (el) el.textContent = s; };

  async function loadChildren() {
    const { data, error } = await sb.from("children").select("id,name").order("created_at");
    if (error) throw error;
    children = data || [];
  }
  async function ensureChild() {
    await loadChildren();
    if (childId && children.some((c) => c.id === childId)) return;
    const name = A().get().childName || window.PROGRAM.childName;
    const found = children.find((c) => c.name.toLowerCase() === String(name).toLowerCase());
    if (found) childId = found.id;
    else {
      const { data, error } = await sb.from("children").insert({ name }).select("id,name").single();
      if (error) throw error;
      children.push(data); childId = data.id;
    }
    localStorage.setItem(CHILD_KEY, childId);
  }

  // First sync after sign-in: whichever copy was changed most recently wins.
  async function pullOrPush() {
    setStatus("Syncing...");
    await ensureChild();
    const { data, error } = await sb.from("app_state").select("state,updated_at").eq("child_id", childId).eq("app", C.app).maybeSingle();
    if (error) throw error;
    const local = A().get();
    const remoteAt = data?.state?._updatedAt || 0, localAt = local._updatedAt || 0;
    if (data && remoteAt > localAt) { A().replace(data.state); setStatus("Loaded from the cloud ✓"); }
    else await push();
    ready = true;
  }

  function weekStart(state, w) {
    if (!state.startDate) return null;
    const [y, m, d] = state.startDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d + (w - 1) * 7);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }
  // Turn the app's saved state into simple history rows, for reports across apps.
  function events(state) {
    const rows = [];
    for (const [day, s] of Object.entries(state.sessions || {})) {
      if (s && s.complete) rows.push({ kind: "session_complete", occurred_on: day, data: { moves: Object.keys(s.done || {}).filter((k) => s.done[k]), note: s.note || null } });
    }
    for (const [w, r] of Object.entries(state.tracker || {})) {
      if (r && Object.keys(r).length) rows.push({ kind: "weekly_checkin", occurred_on: weekStart(state, Number(w)) || new Date().toISOString().slice(0, 10), data: { week: Number(w), ...r } });
    }
    for (const [cp, o] of Object.entries(state.observations || {})) {
      if (o && o.date) rows.push({ kind: "observation_week_" + cp, occurred_on: o.date, data: { checkpoint: Number(cp), ...o } });
    }
    return rows.map((r) => ({ ...r, child_id: childId, app: C.app }));
  }

  async function push() {
    if (!user || !childId) return;
    setStatus("Saving...");
    const state = A().get();
    const { error } = await sb.from("app_state").upsert({ child_id: childId, app: C.app, state }, { onConflict: "child_id,app" });
    if (error) { setStatus("Couldn't save to the cloud: " + error.message); return; }
    const ev = events(state);
    if (ev.length) {
      const r = await sb.from("activity_log").upsert(ev, { onConflict: "child_id,app,kind,occurred_on" });
      if (r.error) { setStatus("Saved, but history failed: " + r.error.message); return; }
    }
    setStatus("Saved to the cloud ✓ " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
  }

  function queue() {
    if (!enabled || !user || !ready) return;
    clearTimeout(timer); timer = setTimeout(push, 1500);
  }

  async function switchChild(id) {
    clearTimeout(timer); await push();
    childId = id; localStorage.setItem(CHILD_KEY, id);
    const { data } = await sb.from("app_state").select("state").eq("child_id", id).eq("app", C.app).maybeSingle();
    const kid = children.find((c) => c.id === id);
    A().replace(data?.state || { childName: kid?.name, _updatedAt: 0 });
    await push();
  }

  function renderBox(el) {
    if (!el) return;
    if (!enabled) {
      el.innerHTML = `<h2>☁️ Cloud sync</h2><p class="small muted">Not set up yet. Progress is saved on this device only. To sync across devices, add your Supabase details to <code>config.js</code> (see the README).</p>`;
      return;
    }
    if (!sb) {
      el.innerHTML = `<h2>☁️ Cloud sync</h2><p class="small muted" id="cloudStatus">${esc(status || "Connecting...")}</p>`;
      return;
    }
    if (!user) {
      el.innerHTML = `<h2>☁️ Cloud sync</h2>
        <p class="small">Sign in to save ${esc(window.PROGRAM.childName)}'s progress in your private database and use the app on more than one device.</p>
        <form id="authForm">
          <label class="field">Email<input type="email" id="authEmail" autocomplete="email" required></label>
          <label class="field">Password<input type="password" id="authPass" autocomplete="current-password" minlength="8" required></label>
          <div class="row"><button class="btn" type="submit">Sign in</button><button class="btn ghost" type="button" id="signUp">Create account</button></div>
        </form>
        <p class="small muted" id="cloudStatus">${esc(status)}</p>`;
      const creds = () => ({ email: el.querySelector("#authEmail").value.trim(), password: el.querySelector("#authPass").value });
      el.querySelector("#authForm").onsubmit = async (e) => {
        e.preventDefault(); setStatus("Signing in...");
        const { error } = await sb.auth.signInWithPassword(creds());
        if (error) setStatus(error.message);
      };
      el.querySelector("#signUp").onclick = async () => {
        const c = creds(); if (!c.email || c.password.length < 8) { setStatus("Enter an email and a password of 8+ characters."); return; }
        setStatus("Creating account...");
        const { data, error } = await sb.auth.signUp({ ...c, options: { emailRedirectTo: location.href.split("#")[0] } });
        if (error) setStatus(error.message);
        else if (!data.session) setStatus("Check your email and tap the confirmation link, then sign in here.");
      };
      return;
    }
    el.innerHTML = `<h2>☁️ Cloud sync</h2>
      <p class="small">Signed in as <b>${esc(user.email)}</b></p>
      <label class="field">Child
        <select id="childSel">${children.map((c) => `<option value="${c.id}" ${c.id === childId ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      <form id="addKid" class="row"><input class="text" id="kidNew" placeholder="Add another child" style="flex:1;margin:0" required><button class="btn ghost">Add</button></form>
      <div class="row" style="margin-top:10px"><button class="btn sm" id="syncNow">Sync now</button><button class="btn plain sm" id="signOut">Sign out</button></div>
      <p class="small muted" id="cloudStatus">${esc(status)}</p>`;
    el.querySelector("#childSel").onchange = (e) => switchChild(e.target.value).catch((er) => setStatus(er.message));
    el.querySelector("#addKid").onsubmit = async (e) => {
      e.preventDefault();
      const name = el.querySelector("#kidNew").value.trim(); if (!name) return;
      const { data, error } = await sb.from("children").insert({ name }).select("id,name").single();
      if (error) { setStatus(error.message); return; }
      children.push(data); await switchChild(data.id);
    };
    el.querySelector("#syncNow").onclick = () => push();
    el.querySelector("#signOut").onclick = async () => { await push(); await sb.auth.signOut(); };
  }

  function refreshBox() { renderBox(document.getElementById("cloudBox")); }

  function start() {
    sb = window.supabase.createClient(C.url, C.key);
    refreshBox();
    sb.auth.onAuthStateChange((event, session) => {
      const was = user?.id; user = session?.user || null;
      if (user && user.id !== was) {
        setTimeout(() => pullOrPush().then(refreshBox).catch((e) => { setStatus("Cloud error: " + e.message); refreshBox(); }), 0);
      }
      if (!user) { ready = false; refreshBox(); }
    });
  }
  if (enabled) {
    const tag = document.createElement("script");
    tag.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    tag.async = true;
    tag.onload = () => { try { start(); } catch (e) { setStatus("Cloud error: " + e.message); } };
    tag.onerror = () => { status = "Can't reach the cloud right now. Progress is still saved on this device."; refreshBox(); };
    document.head.appendChild(tag);
  }

  window.Cloud = { queue, renderBox, enabled };
})();
