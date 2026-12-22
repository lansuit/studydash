/* ============================================================
 *  charts.js —— 手写 Canvas 图表（不依赖任何库）
 *  drawBars：近 14 天每日专注分钟
 *  drawHeat：24 小时分布
 *  drawRing：番茄钟环形进度
 * ============================================================ */
"use strict";

window.Charts = (function () {
  function dayKey(ts) {
    const d = new Date(ts);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function groupByDay(sessions) {
    const m = new Map();
    for (const s of sessions) {
      const k = dayKey(s.endedAt);
      m.set(k, (m.get(k) || 0) + s.minutes);
    }
    return m;
  }

  function drawBars(canvas, sessions) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const padL = 30, padB = 26, padT = 10, padR = 8;
    ctx.clearRect(0, 0, W, H);

    const byDay = groupByDay(sessions);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      days.push({ label: (d.getMonth() + 1) + "/" + d.getDate(), value: byDay.get(k) || 0 });
    }
    const max = Math.max(60, ...days.map((d) => d.value));
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const bw = plotW / days.length;

    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.font = "10px system-ui"; ctx.textAlign = "right";
      ctx.fillText(Math.round(max * (1 - i / 4)) + "", padL - 4, y + 3);
    }

    days.forEach((d, i) => {
      const h = (d.value / max) * plotH;
      const x = padL + i * bw + bw * 0.15;
      const w = bw * 0.7;
      ctx.fillStyle = d.value > 0 ? "#38bdf8" : "#1e293b";
      ctx.fillRect(x, padT + plotH - h, w, Math.max(2, h));
      ctx.fillStyle = "#64748b"; ctx.font = "9px system-ui"; ctx.textAlign = "center";
      if (i % 2 === 0) ctx.fillText(d.label, padL + i * bw + bw / 2, H - 10);
    });
  }

  function drawHeat(canvas, sessions) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const buckets = new Array(24).fill(0);
    for (const s of sessions) {
      const h = new Date(s.startedAt).getHours();
      buckets[h] += s.minutes;
    }
    const max = Math.max(1, ...buckets);
    const cw = W / 24;
    for (let h = 0; h < 24; h++) {
      const v = buckets[h] / max;
      ctx.fillStyle = "rgba(56,189,248," + (0.1 + v * 0.9) + ")";
      ctx.fillRect(h * cw + 1, 10, cw - 2, H - 30);
    }
    ctx.fillStyle = "#64748b"; ctx.font = "10px system-ui"; ctx.textAlign = "center";
    for (let h = 0; h < 24; h += 3) ctx.fillText(h + "", h * cw + cw / 2, H - 6);
  }

  function drawRing(canvas, fraction, color) {
    const ctx = canvas.getContext("2d");
    const cx = canvas.width / 2, cy = canvas.height / 2, r = canvas.width / 2 - 16;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 16; ctx.lineCap = "round";
    ctx.strokeStyle = "#334155";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = color || "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, fraction)));
    ctx.stroke();
  }

  return { drawBars, drawHeat, drawRing, dayKey };
})();
