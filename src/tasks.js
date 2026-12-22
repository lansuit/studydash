/* ============================================================
 *  tasks.js —— 任务 CRUD + 排序 + 拖拽重排
 *  排序器表：新增排序方式只需加一行。
 * ============================================================ */
"use strict";

window.Tasks = (function () {
  const SORTERS = {
    created: (a, b) => a.createdAt - b.createdAt,
    priority: (a, b) => b.priority - a.priority || a.createdAt - b.createdAt,
    due: (a, b) => (a.due || Infinity) - (b.due || Infinity) || a.createdAt - b.createdAt,
    alpha: (a, b) => a.text.localeCompare(b.text, "zh-CN"),
  };

  function list(sortKey) {
    const arr = Store.state.tasks.slice();
    arr.sort(SORTERS[sortKey] || SORTERS.created);
    return arr;
  }

  function add(text, priority) {
    if (!text.trim()) return null;
    const task = {
      id: Store.uid(),
      text: text.trim(),
      done: false,
      priority: Number(priority) || 2,
      createdAt: Date.now(),
      doneAt: null,
      due: null,
    };
    Store.state.tasks.push(task);
    Store.save();
    return task;
  }

  function toggle(id) {
    const t = Store.state.tasks.find((x) => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.doneAt = t.done ? Date.now() : null;
    Store.save();
  }

  function remove(id) {
    Store.state.tasks = Store.state.tasks.filter((x) => x.id !== id);
    Store.save();
  }

  function reorder(orderedIds) {
    const map = new Map(Store.state.tasks.map((t) => [t.id, t]));
    Store.state.tasks = orderedIds.map((id) => map.get(id)).filter(Boolean);
    Store.save();
  }

  return { list, add, toggle, remove, reorder };
})();
