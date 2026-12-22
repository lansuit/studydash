/* ============================================================
 *  app.js —— 入口：绑定事件、渲染、派生统计
 *  统计口径：
 *    streak = 从今天（或昨天）往前数，连续有专注记录的天数
 *    today  = 今天完成的 session 数
 *    week   = 最近 7 天 session 分钟总和
 * ============================================================ */
"use strict";

(function () {
  const $ = (id) => document.getElementById(id);

  const els = {
    ring: $("ring"), clock: $("timer-clock"), mode: $("timer-mode"),
    start: $("btn-start"), pause: $("btn-pause"), reset: $("btn-reset"),
    note: $("timer-note"), dots: $("cycle-dots"),
    form: $("task-form"), input: $("task-input"),
    priority: $("task-priority"), sort: $("task-sort"), list: $("task-list"),
    empty: $("task-empty"),
    bars: $("chart-bars"), heat: $("chart-heat"),
    streak: $("stat-streak"), today: $("stat-today"), week: $("stat-week"),
    exportBtn: $("btn-export"), importBtn: $("btn-import"), fileImport: $("file-import"),
  };

  const MODE_LABEL = { focus: "专注", short: "短休息", long: "长休息" };
  const MODE_COLOR = { focus: "#38bdf8", short: "#34d399", long: "#fbbf24" };

  /* ---------- 统计 ---------- */
  function computeStats() {
    const sessions = Store.state.sessions;
    const byDay = new Map();
    for (const s of sessions) {
      const k = Charts.dayKey(s.endedAt);
      byDay.set(k, (byDay.get(k) || 0) + 1);
    }
    let streak = 0;
    const d = new Date();
    if (!byDay.has(Charts.dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
    while (byDay.has(Charts.dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }

    const todayKey = Charts.dayKey(Date.now());
    const todayCount = byDay.get(todayKey) || 0;

    const weekAgo = Date.now() - 7 * 86400000;
    const weekMinutes = sessions
      .filter((s) => s.endedAt >= weekAgo)
      .reduce((sum, s) => sum + s.minutes, 0);

    return { streak, todayCount, weekMinutes };
  }

  function renderStats() {
    const s = computeStats();
    els.streak.textContent = s.streak;
    els.today.textContent = s.todayCount;
    els.week.textContent = s.weekMinutes;
    Charts.drawBars(els.bars, Store.state.sessions);
    Charts.drawHeat(els.heat, Store.state.sessions);
  }

  /* ---------- 番茄钟渲染 ---------- */
  function renderTimer(snap) {
    const s = snap || Timer.snapshot();
    const mins = Math.floor(s.remain / 60);
    const secs = s.remain % 60;
    els.clock.textContent = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
    els.mode.textContent = MODE_LABEL[s.mode];
    els.start.disabled = s.running;
    els.pause.disabled = !s.running;
    Charts.drawRing(els.ring, s.remain / s.total, MODE_COLOR[s.mode]);

    const n = Store.state.settings.cyclesPerLong;
    els.dots.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const dot = document.createElement("span");
      dot.className = "dot" + (i < (Timer.state.cycle % n || 0) ? " on" : "");
      els.dots.appendChild(dot);
    }
  }

  /* ---------- 任务渲染 ---------- */
  function renderTasks() {
    const items = Tasks.list(els.sort.value);
    els.list.innerHTML = "";
    for (const t of items) {
      const li = document.createElement("li");
      li.draggable = true;
      li.dataset.id = t.id;
      if (t.done) li.classList.add("done");

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = t.done;
      cb.addEventListener("change", () => { Tasks.toggle(t.id); renderTasks(); });

      const span = document.createElement("span");
      span.className = "task-text";
      span.textContent = t.text;

      const prio = document.createElement("span");
      prio.className = "task-prio p" + t.priority;
      prio.textContent = ["", "低", "中", "高"][t.priority];

      const del = document.createElement("button");
      del.type = "button";
      del.className = "task-del";
      del.textContent = "✕";
      del.addEventListener("click", () => { Tasks.remove(t.id); renderTasks(); });

      li.append(cb, span, prio, del);
      els.list.appendChild(li);
    }
    els.empty.style.display = items.length ? "none" : "block";
  }

  /* ---------- 拖拽重排 ---------- */
  let dragId = null;
  els.list.addEventListener("dragstart", (e) => {
    const li = e.target.closest("li"); if (!li) return;
    dragId = li.dataset.id; li.classList.add("dragging");
  });
  els.list.addEventListener("dragend", (e) => {
    const li = e.target.closest("li"); if (li) li.classList.remove("dragging");
    const ids = Array.from(els.list.querySelectorAll("li")).map((x) => x.dataset.id);
    if (dragId) Tasks.reorder(ids);
    dragId = null;
  });
  els.list.addEventListener("dragover", (e) => {
    e.preventDefault();
    const dragging = els.list.querySelector(".dragging"); if (!dragging) return;
    const after = getDragAfter(els.list, e.clientY);
    if (after == null) els.list.appendChild(dragging);
    else els.list.insertBefore(dragging, after);
  });
  function getDragAfter(list, y) {
    let closest = null, closestDist = Infinity;
    for (const child of list.querySelectorAll("li:not(.dragging)")) {
      const rect = child.getBoundingClientRect();
      const offset = y - rect.top - rect.height / 2;
      if (offset < 0 && Math.abs(offset) < closestDist) {
        closestDist = Math.abs(offset); closest = child;
      }
    }
    return closest;
  }

  /* ---------- 事件绑定 ---------- */
  els.start.addEventListener("click", () => Timer.start());
  els.pause.addEventListener("click", () => Timer.pause());
  els.reset.addEventListener("click", () => Timer.reset());

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.code === "Space") {
      e.preventDefault();
      Timer.state.running ? Timer.pause() : Timer.start();
    }
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = Tasks.add(els.input.value, els.priority.value);
    if (t) { els.input.value = ""; renderTasks(); }
  });
  els.sort.addEventListener("change", renderTasks);

  els.exportBtn.addEventListener("click", () => {
    const blob = new Blob([Store.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "studydash-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  els.importBtn.addEventListener("click", () => els.fileImport.click());
  els.fileImport.addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        Store.importJSON(r.result);
        renderTasks(); renderStats(); renderTimer();
        alert("导入成功");
      } catch (err) { alert("导入失败：" + err.message); }
    };
    r.readAsText(f);
    e.target.value = "";
  });

  /* ---------- 定时器事件 ---------- */
  Timer.on("tick", () => renderTimer());
  Timer.on("change", () => renderTimer());
  Timer.on("complete", () => {
    renderTimer(); renderStats();
    els.note.textContent = Timer.state.mode === "focus"
      ? "休息一下，伸个懒腰 ☕"
      : "休息结束，继续专注吧";
    try {
      if (Notification.permission === "granted")
        new Notification("StudyDash", { body: Timer.state.mode === "focus" ? "开始专注" : "休息结束" });
    } catch (_) {}
  });
  Timer.on("session", () => renderStats());

  /* ---------- 启动 ---------- */
  function init() {
    Timer.init();
    renderTimer();
    renderTasks();
    renderStats();
    if ("Notification" in window && Notification.permission === "default") {
      try { Notification.requestPermission(); } catch (_) {}
    }
  }

  init();
})();
