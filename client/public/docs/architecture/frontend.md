# 前端架构

## 组件结构

```
App.jsx (主应用壳)
├── AgentList.jsx (Agent管理)
├── AgentCommunication.jsx (通信)
├── CronJobs.jsx (Cron任务)
├── SkillManager.jsx (技能管理)
├── LogViewer.jsx (日志查看)
└── SystemControl.jsx (系统控制)
```

## 状态管理

使用 React useState/useEffect，无全局状态管理库。

## 样式方案

TailwindCSS + 内联样式（主题色通过 style 属性）。
