(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LEVELS = ["", "Easy", "Medium", "Challenge"];
  const MESS = ["", "Tidy", "Some mess", "Messy"];
  const BASICS = ["paper", "crayons", "markers", "pencils", "scissors", "glue", "tape", "ruler", "string", "pillows", "blankets", "chairs", "salt", "flour", "spoon", "mixing bowl", "measuring cups", "old socks", "coins", "timer"];

  // keep each category together in the "All" view
  const order = Object.keys(TYPES);
  ACTIVITIES.sort((p, q) => order.indexOf(p.type) - order.indexOf(q.type));

  // ---------- saved state ----------
  const KEY = "rainyDayHQ";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* ignore bad or blocked storage */ }
  const state = {
    have: new Set(saved.have), fav: new Set(saved.fav), plan: new Set(saved.plan), done: new Set(saved.done),
    steps: saved.steps || {}, players: saved.players || []
  };
  function save() {
    const out = { ...state };
    for (const k of ["have", "fav", "plan", "done"]) out[k] = [...state[k]];
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* private mode */ }
  }

  let typeFilter = "";
  let openId = null;
  const byId = id => ACTIVITIES.find(x => x.id === id);
  const missing = x => x.items.filter(i => !state.have.has(i.item));
  const players = x => x.players[0] === x.players[1] ? `${x.players[0]}` : `${x.players[0]}–${x.players[1]}`;

  // ---------- explore ----------
  function filtered() {
    const q = $("#search").value.trim().toLowerCase();
    const age = +$("#fAge").value, level = +$("#fLevel").value, time = +$("#fTime").value, n = +$("#fPlayers").value;
    return ACTIVITIES.filter(x =>
      (!typeFilter || x.type === typeFilter) &&
      (!q || [x.name, x.blurb, TYPES[x.type].label, ...x.items.map(i => i.item)].join(" ").toLowerCase().includes(q)) &&
      (!age || (age >= x.age[0] && age <= x.age[1])) &&
      (!level || x.level === level) &&
      (!time || x.time <= time) &&
      (!n || (n >= x.players[0] && n <= x.players[1])) &&
      (!$("#fCanMake").checked || !missing(x).length) &&
      (!$("#fTidy").checked || x.mess === 1) &&
      (!$("#fSolo").checked || !x.adult) &&
      (!$("#fFav").checked || state.fav.has(x.id)));
  }

  function card(x) {
    const t = TYPES[x.type], miss = missing(x).length;
    return `<article class="card" style="--accent:${t.color}">
      <button class="heart" data-fav="${x.id}" aria-pressed="${state.fav.has(x.id)}" aria-label="Favorite ${esc(x.name)}">${state.fav.has(x.id) ? "❤️" : "🤍"}</button>
      <button class="open" data-open="${x.id}">
        <span class="icon">${x.icon}</span>
        <span class="tag">${t.label}${state.done.has(x.id) ? " · ✅ Done" : ""}</span>
        <strong>${esc(x.name)}</strong>
        <span class="blurb">${esc(x.blurb)}</span>
        <span class="meta">${DIAGRAMS[x.id] ? "🖼️ Picture guide · " : ""}Ages ${x.age[0]}–${x.age[1]} · ${"⭐".repeat(x.level)} · ${x.time} min · 👥 ${players(x)}</span>
        <span class="have ${miss ? "" : "ready"}">${miss ? `Need ${miss} of ${x.items.length} items` : "✔ You have everything!"}</span>
      </button>
    </article>`;
  }

  function renderExplore() {
    const list = filtered();
    $("#resultCount").textContent = `${list.length} of ${ACTIVITIES.length} activities`;
    $("#cards").innerHTML = list.map(card).join("") ||
      `<p class="empty">Nothing matches. Try clearing a filter${$("#fCanMake").checked ? " or ticking more items in My Supplies" : ""}.</p>`;
    $("#typeChips").innerHTML = [["", { label: "All", icon: "🌟" }], ...Object.entries(TYPES)].map(([k, t]) =>
      `<button data-type="${k}" aria-pressed="${k === typeFilter}">${t.icon} ${t.label}</button>`).join("");
    $("#stats").textContent = state.done.size ? `🏅 ${state.done.size} completed · ${rank(state.done.size)}` : "";
    $("#planCount").textContent = state.plan.size ? `(${state.plan.size})` : "";
  }
  const rank = n => n >= 30 ? "Legend" : n >= 15 ? "Master Maker" : n >= 5 ? "Explorer" : "Rookie";

  // ---------- detail ----------
  function renderDetail() {
    const x = byId(openId);
    if (!x) return;
    const ticked = new Set(state.steps[x.id]);
    $("#detailBody").innerHTML = `
      <button class="close" data-close aria-label="Close">✕</button>
      <h2 id="detailTitle">${x.icon} ${esc(x.name)}</h2>
      <p>${esc(x.blurb)}</p>
      <p class="badges"><span>Ages ${x.age[0]}–${x.age[1]}</span><span>${LEVELS[x.level]}</span><span>${x.time} min</span><span>👥 ${players(x)}</span><span>${MESS[x.mess]}</span>${x.adult ? "<span class='warn'>🧑 Adult help</span>" : ""}</p>
      ${x.safety ? `<p class="safety">⚠️ ${esc(x.safety)}</p>` : ""}
      <h3>You'll need <small>(tick what you have)</small></h3>
      <ul class="checks">${x.items.map(i => `<li><label><input type="checkbox" data-have="${i.item}" ${state.have.has(i.item) ? "checked" : ""}> ${i.item}${i.amount ? ` <small>(${esc(i.amount)})</small>` : ""}</label></li>`).join("")}</ul>
      ${drawDiagram(x.id)}
      <h3>Steps <small id="progress">${ticked.size}/${x.steps.length}</small></h3>
      <progress max="${x.steps.length}" value="${ticked.size}"></progress>
      <ol class="checks">${x.steps.map((s, n) => `<li><label><input type="checkbox" data-step="${n}" ${ticked.has(n) ? "checked" : ""}> <span>${esc(s)}</span></label></li>`).join("")}</ol>
      <p><b>Make it easier:</b> ${esc(x.easier)}</p>
      <p><b>Level up:</b> ${esc(x.harder)}</p>
      <div class="actions">
        <button class="primary" data-plan="${x.id}">${state.plan.has(x.id) ? "✓ In My Plan (remove)" : "➕ Add to My Plan"}</button>
        <button data-fav="${x.id}">${state.fav.has(x.id) ? "❤️ Favorited" : "🤍 Favorite"}</button>
        <button data-done="${x.id}">${state.done.has(x.id) ? "✅ Completed (undo)" : "🏅 I did it!"}</button>
        <button data-print>🖨️ Print</button>
      </div>`;
  }
  function openDetail(id) {
    openId = id;
    renderDetail();
    $("#detail").showModal();
    $("#detail").scrollTop = 0;
  }

  // ---------- supplies ----------
  function renderSupplies() {
    $("#supplyGroups").innerHTML = Object.entries(ITEM_GROUPS).map(([group, items]) =>
      `<fieldset><legend>${esc(group)}</legend>${items.map(i =>
        `<label><input type="checkbox" data-have="${i}" ${state.have.has(i) ? "checked" : ""}> ${i}</label>`).join("")}</fieldset>`).join("");
  }

  // ---------- plan + shopping list ----------
  function renderPlan() {
    const list = [...state.plan].map(byId).filter(Boolean);
    if (!list.length) {
      $("#planList").innerHTML = `<p class="empty">Your plan is empty. Open an activity and tap <b>Add to My Plan</b> to build a day of fun and a combined item list.</p>`;
      return;
    }
    const need = new Map();
    list.forEach(x => x.items.forEach(i => {
      if (!need.has(i.item)) need.set(i.item, []);
      need.get(i.item).push(`${x.name}${i.amount ? ": " + i.amount : ""}`);
    }));
    const total = list.reduce((s, x) => s + x.time, 0);
    const rows = [...need].sort((p, q) => state.have.has(p[0]) - state.have.has(q[0]) || p[0].localeCompare(q[0]));
    $("#planList").innerHTML = `
      <h2>Activities <small>about ${Math.floor(total / 60)}h ${total % 60}m</small></h2>
      <ul class="planItems">${list.map(x => `<li><button data-open="${x.id}">${x.icon} ${esc(x.name)} <small>${x.time} min${x.adult ? " · adult help" : ""}</small></button><button class="ghost" data-plan="${x.id}" aria-label="Remove ${esc(x.name)}">✕</button></li>`).join("")}</ul>
      <h2>Item list <small>${rows.filter(r => !state.have.has(r[0])).length} still to gather</small></h2>
      <ul class="checks">${rows.map(([item, uses]) => `<li><label><input type="checkbox" data-have="${item}" ${state.have.has(item) ? "checked" : ""}> <span><b>${item}</b> <small>${esc(uses.join("; "))}</small></span></label></li>`).join("")}</ul>
      <div class="actions"><button class="primary" data-print>🖨️ Print list</button><button class="ghost" id="clearPlan">Clear plan</button></div>`;
  }

  // ---------- tabs ----------
  function showTab(name) {
    if (!["explore", "supplies", "plan", "tools"].includes(name)) name = "explore";
    $$("main > section").forEach(s => s.hidden = s.id !== name);
    $$("#tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === name ? "page" : "false"));
    if (name === "supplies") renderSupplies();
    if (name === "plan") renderPlan();
    if (name === "explore") renderExplore();
  }
  const activeTab = () => $$("main > section").find(s => !s.hidden).id;

  function toggle(set, id) { set.has(id) ? set.delete(id) : set.add(id); }
  function refresh() {
    save();
    renderExplore();
    if (activeTab() === "plan") renderPlan();
    if (activeTab() === "supplies") renderSupplies();
  }

  // ---------- events ----------
  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.tab) { history.replaceState(null, "", "#" + d.tab); showTab(d.tab); }
    else if (d.open) openDetail(d.open);
    else if ("close" in d) $("#detail").close();
    else if ("print" in d) window.print();
    else if (d.type !== undefined) { typeFilter = d.type; renderExplore(); }
    else if (d.fav || d.plan || d.done) {
      const key = d.fav ? "fav" : d.plan ? "plan" : "done";
      toggle(state[key], d[key]);
      refresh();
      if ($("#detail").open) renderDetail();
    }
    else if (b.id === "clearPlan") { if (confirm("Clear your whole plan?")) { state.plan.clear(); refresh(); } }
  });

  document.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.have) {
      t.checked ? state.have.add(t.dataset.have) : state.have.delete(t.dataset.have);
      save(); renderExplore();
      if (activeTab() === "plan") renderPlan();
    } else if (t.dataset.step !== undefined) {
      const ticked = new Set(state.steps[openId]);
      toggle(ticked, +t.dataset.step);
      state.steps[openId] = [...ticked];
      $("#progress").textContent = `${ticked.size}/${byId(openId).steps.length}`;
      $("#detail progress").value = ticked.size;
      save();
    } else if (t.closest(".filters, .toggles")) renderExplore();
  });

  $("#search").addEventListener("input", renderExplore);
  $("#detail").addEventListener("click", e => { if (e.target === $("#detail")) $("#detail").close(); });
  $("#reset").addEventListener("click", () => {
    $$(".filters select, #search").forEach(el => el.value = "");
    $$(".toggles input").forEach(el => el.checked = false);
    typeFilter = "";
    renderExplore();
  });
  $("#surprise").addEventListener("click", () => {
    const list = filtered();
    if (!list.length) return;
    const fresh = list.filter(x => !state.done.has(x.id));
    const pool = fresh.length ? fresh : list;
    openDetail(pool[Math.floor(Math.random() * pool.length)].id);
  });
  $("#basics").addEventListener("click", () => { BASICS.forEach(i => state.have.add(i)); refresh(); });
  $("#clearSupplies").addEventListener("click", () => { state.have.clear(); refresh(); });

  // ---------- game tools ----------
  const pick = list => list[Math.floor(Math.random() * list.length)];
  $("#promptButtons").innerHTML = Object.keys(PROMPTS).map(k => `<button data-prompt="${k}">${k}</button>`).join("");
  $("#promptButtons").addEventListener("click", e => {
    const k = e.target.dataset.prompt;
    if (!k) return;
    let next;
    do next = pick(PROMPTS[k]); while (next === $("#promptOut").textContent);
    $("#promptOut").textContent = next;
  });

  let duration = 60, left = 60, tick = null, audio = null;
  const showTime = () => $("#timerOut").textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "⏰ Time!";
  function stopTimer() { clearInterval(tick); tick = null; $("#timerGo").textContent = "Start"; }
  function beep() {
    if (!audio) return;
    const osc = audio.createOscillator();
    osc.connect(audio.destination);
    osc.frequency.value = 880;
    osc.start();
    osc.stop(audio.currentTime + 0.6);
  }
  $$("[data-sec]").forEach(b => b.addEventListener("click", () => { stopTimer(); duration = left = +b.dataset.sec; showTime(); }));
  $("#timerGo").addEventListener("click", () => {
    if (tick) return stopTimer();
    // audio has to be created from a tap for phones to allow the beep
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && !audio) audio = new Ctx();
    if (left <= 0) left = duration;
    const end = Date.now() + left * 1000;
    $("#timerGo").textContent = "Pause";
    showTime();
    tick = setInterval(() => {
      left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      showTime();
      if (!left) { stopTimer(); beep(); }
    }, 250);
  });

  $("#roll").addEventListener("click", () => {
    $("#diceOut").textContent = Array.from({ length: +$("#diceN").value }, () => pick([..."⚀⚁⚂⚃⚄⚅"])).join(" ");
  });

  function renderScores() {
    $("#scores").innerHTML = state.players.map((p, i) =>
      `<li><span>${esc(p.name)}</span><span><button data-score="${i}" data-by="-1" aria-label="Subtract point">−</button> <b>${p.score}</b> <button data-score="${i}" data-by="1" aria-label="Add point">+</button> <button class="ghost" data-remove="${i}" aria-label="Remove player">✕</button></span></li>`).join("");
  }
  $("#playerForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#playerName").value.trim();
    if (!name) return;
    state.players.push({ name, score: 0 });
    $("#playerName").value = "";
    save(); renderScores();
  });
  $("#scores").addEventListener("click", e => {
    const d = e.target.dataset;
    if (d.score !== undefined) state.players[d.score].score += +d.by;
    else if (d.remove !== undefined) state.players.splice(d.remove, 1);
    else return;
    save(); renderScores();
  });
  $("#resetScores").addEventListener("click", () => { state.players.forEach(p => p.score = 0); save(); renderScores(); });

  // ---------- start ----------
  $("#fAge").innerHTML = `<option value="">Any</option>` + Array.from({ length: 9 }, (_, i) => `<option>${i + 6}</option>`).join("");
  window.addEventListener("hashchange", () => showTab(location.hash.slice(1)));
  renderScores();
  renderExplore();
  showTab(location.hash.slice(1));
})();
