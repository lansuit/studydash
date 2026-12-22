/* ============================================================
 *  store.js —— 持久层（localStorage + 导入导出）
 *  数据结构（版本化）：
 *  {
 *    version: 1,
 *    tasks: [{ id, text, done, priority, createdAt, doneAt, due }],
 *    sessions: [{ id, startedAt, endedAt, minutes }],
 *    settings: { focusMin, shortMin, longMin, cyclesPerLong }
 *  }
 * ============================================================ */
"use strict";

window.Store = (function () {
  const KEY = "studydash.v1";

  const DEFAULTS = {
    version: 1,
    tasks: [],
    sessions: [],
    settings: { focusMin: 25, shortMin: 5, longMin: 15, cyclesPerLong: 4 },
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
      const data = JSON.parse(raw);
      return Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), data);
    } catch (e) {
      console.warn("读取数据失败，使用默认值", e);
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }

  let state = load();

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || !Array.isArray(data.tasks))
      throw new Error("不是有效的 StudyDash 备份文件");
    state = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), data);
    state.version = 1;
    save();
    return state;
  }

  return {
    get state() { return state; },
    save, uid, exportJSON, importJSON,
    resetAll() { state = JSON.parse(JSON.stringify(DEFAULTS)); save(); },
  };
})();
