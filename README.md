# God4Agent 🤖

> OpenClaw Agent 管理 PWA 工具

一个基于 React PWA + Node.js Express 的 OpenClaw Agent 可视化管理面板。

## 功能

| 页面 | 功能 |
|------|------|
| 🤖 Agents | 查看所有 Agent 状态、配置、Session 数量 |
| ⏰ Cron 任务 | 查看/启用/禁用 Cron 任务 |
| 🧩 技能 | 浏览已安装技能，支持卸载 |
| 📋 日志 | 实时日志查看，支持搜索和着色 |

## 快速启动

```bash
cd /Users/xry/my-project/god4agent
./start.sh
```

访问 http://localhost:3747

## 开发模式

```bash
# 启动 API Server
cd server && npm install && npm start

# 启动 Vite dev server（新终端）
cd client && npm install && npm run dev
# 访问 http://localhost:5173
```

## 构建生产版本

```bash
cd client && npm install && npm run build
# 然后只需运行 server
cd ../server && node index.js
```

## 技术栈

- **前端**: React 18 + Vite + TailwindCSS (CDN)
- **后端**: Express.js + cors
- **数据源**: `~/.openclaw/`

## API 端点

```
GET  /api/health          系统状态
GET  /api/agents          所有 Agents
GET  /api/agents/:id      单个 Agent 详情
POST /api/agents/:id      更新 Agent 配置
GET  /api/cron/jobs       Cron 任务列表
POST /api/cron/jobs/:id/toggle  切换任务状态
GET  /api/skills          已安装技能
DELETE /api/skills/:name  卸载技能
GET  /api/config          主配置（脱敏）
GET  /api/logs?lines=100  最新日志
GET  /api/sessions        当前 Sessions
```

## 数据路径

```
~/.openclaw/
├── agents/           Agent 目录
├── cron/jobs.json    Cron 任务配置
├── openclaw.json     主配置
├── skills/           共享技能
└── workspace/skills/ 工作区技能
```
