/* ============================================================
 *  timer.js —— 番茄钟状态机
 *  idle → focusing → shortBreak / longBreak → idle
 *  用「结束时间戳」而不是累加计数，标签页切走也不丢时间。
 * ============================================================ */
"use strict";

window.Timer = (function () {
  const emitter = new EventTarget();

  const T = {
    mode: "focus",      // focus | short | long
    running: false,
    endAt: 0,
    remain: 0,
    cycle: 0,
    raf: 0,
  };

  function durationOf(mode) {
    const s = Store.state.settings;
    return (mode === "focus" ? s.focusMin : mode === "short" ? s.shortMin : s.longMin) * 60;
  }

  function emit(name) { emitter.dispatchEvent(new CustomEvent(name, { detail: snapshot() })); }
  function on(name, fn) { emitter.addEventListener(name, fn); return () => emitter.removeEventListener(name, fn); }

  function snapshot() {
    return {
      mode: T.mode, running: T.running,
      remain: Math.max(0, Math.ceil(T.remain)),
      cycle: T.cycle, total: durationOf(T.mode),
    };
  }

  function tick() {
    if (!T.running) return;
    T.remain = Math.max(0, (T.endAt - Date.now()) / 1000);
    if (T.remain <= 0) { complete(); return; }
    emit("tick");
    T.raf = requestAnimationFrame(tick);
  }

  function start() {
    if (T.running) return;
    if (T.remain <= 0) T.remain = durationOf(T.mode);
    T.endAt = Date.now() + T.remain * 1000;
    T.running = true;
    emit("change");
    T.raf = requestAnimationFrame(tick);
  }

  function pause() {
    if (!T.running) return;
    T.remain = Math.max(0, (T.endAt - Date.now()) / 1000);
    T.running = false;
    cancelAnimationFrame(T.raf);
    emit("change");
  }

  function reset() {
    T.running = false;
    cancelAnimationFrame(T.raf);
    T.remain = durationOf(T.mode);
    emit("change");
  }

  function complete() {
    T.running = false;
    cancelAnimationFrame(T.raf);

    if (T.mode === "focus") {
      const s = Store.state.settings;
      Store.state.sessions.push({
        id: Store.uid(),
        startedAt: Date.now() - s.focusMin * 60000,
        endedAt: Date.now(),
        minutes: s.focusMin,
      });
      Store.save();
      T.cycle += 1;
      T.mode = T.cycle % s.cyclesPerLong === 0 ? "long" : "short";
      emit("session");
    } else {
      T.mode = "focus";
    }
    T.remain = durationOf(T.mode);
    emit("change");
    emit("complete");
  }

  function setMode(mode) {
    T.running = false;
    cancelAnimationFrame(T.raf);
    T.mode = mode;
    T.remain = durationOf(mode);
    emit("change");
  }

  function init() {
    T.remain = durationOf(T.mode);
    setInterval(() => {
      if (!T.running) {
        const r = durationOf(T.mode);
        if (r !== T.remain) T.remain = r;
      }
    }, 500);
  }

  return { start, pause, reset, complete, setMode, on, snapshot, init, get state() { return T; } };
})();
