# StudyDash · 学习仪表盘

计算思维导论（Fall 2026）期末项目。

一个**单页 Web 应用**：番茄专注计时 + 任务管理 + 数据可视化 + 成就统计，
所有数据保存在浏览器本地（localStorage），支持 JSON 备份导出/导入。

## 怎么跑

**不需要安装任何东西，不需要联网，不需要服务器。**

1. 下载本仓库后，保持如下目录结构：

   ```
   studydash/
   ├── index.html
   ├── src/
   │   ├── style.css
   │   ├── store.js
   │   ├── timer.js
   │   ├── tasks.js
   │   ├── charts.js
   │   └── app.js
   ├── README.md
   └── LICENSE
   ```

2. 双击打开 `index.html`（Chrome / Edge / Firefox / Safari 均可）。

> ⚠️ `src` 必须是一个**文件夹**，里面有那 6 个文件。不能把所有文件平铺在同一层，
> 否则页面会没有样式、按钮无反应（因为 `src/...` 路径加载不到）。

## 功能

| 模块 | 能做什么 |
| --- | --- |
| 番茄钟 | 25 分钟专注 / 5 分钟短休息 / 15 分钟长休息；开始·暂停·重置；空格键快捷开始 |
| 任务 | 添加 / 勾选完成 / 删除；优先级 低中高；4 种排序；拖拽调整顺序 |
| 统计 | 🔥 连续天数、🍅 今日完成数、⏱ 本周分钟数 |
| 图表 | 近 14 天柱状图、24 小时分布热力条、番茄钟环形进度（纯 Canvas 手写） |
| 数据 | localStorage 自动保存；JSON 导出 / 导入备份 |

## 数据格式

```json
{
  "version": 1,
  "tasks": [{ "id": "...", "text": "...", "done": false, "priority": 2,
              "createdAt": 0, "doneAt": null, "due": null }],
  "sessions": [{ "id": "...", "startedAt": 0, "endedAt": 0, "minutes": 25 }],
  "settings": { "focusMin": 25, "shortMin": 5, "longMin": 15, "cyclesPerLong": 4 }
}
```

## 项目结构说明

* `src/store.js` —— 持久层：localStorage 读写 + JSON 导入导出 + 版本号
* `src/timer.js` —— 番茄钟状态机：`focus → short/long → focus`，用结束时间戳计时
* `src/tasks.js` —— 任务 CRUD + 排序器表 + 拖拽重排
* `src/charts.js` —— 3 个手写 Canvas 图表（柱状 / 热力 / 环形）
* `src/app.js` —— 入口：事件绑定、渲染、统计派生

## 引用与原创声明

代码为本队原创，未使用任何现成的模板或库。

## 许可

MIT，见 `LICENSE`。
