# 系统架构概览

## 整体架构

```mermaid
graph TB
    User[用户] -->|HTTP| WebApp[Web App<br/>React + Vite]
    WebApp -->|REST API| Server[API Server<br/>Express.js]
    Server -->|读取| OpenClawDir[~/.openclaw/]
    Server -->|执行| CLI[openclaw CLI]
```

## 技术栈

### 前端
- React 18 + JSX
- Vite (构建工具)
- TailwindCSS (样式)

### 后端
- Express.js
- Node.js fs API (文件操作)
- child_process (CLI执行)

### 数据存储
- 文件系统 (~/.openclaw/)
- JSON 配置文件
