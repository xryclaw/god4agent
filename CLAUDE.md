# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

God4Agent is an OpenClaw Agent management PWA built with React + Vite frontend and Express.js backend. It provides a visual interface for managing OpenClaw agents, cron jobs, skills, and logs.

## Architecture

**Monorepo Structure:**
- `client/` - React 18 + Vite frontend, uses TailwindCSS via CDN
- `server/` - Express.js API server
- `start.sh` - Production startup script (builds client if needed, starts server)

**Data Source:**
The server reads from `~/.openclaw/` directory:
- `agents/` - Agent directories with sessions
- `cron/jobs.json` - Cron task configurations
- `openclaw.json` - Main configuration (agents.list, agents.defaults)
- `skills/` - Shared skills
- `workspace/skills/` - Workspace-specific skills

**Key API Patterns:**
- All API routes prefixed with `/api/`
- Responses use `{ success, data, error }` pattern
- Sensitive config values are redacted via `sanitizeConfig()`
- File paths are validated to prevent directory traversal

## Common Commands

```bash
# Quick start (production)
./start.sh

# Development mode
cd server && npm install && npm run dev    # API server with watch
cd client && npm install && npm run dev    # Vite dev server on :5173

# Build production
cd client && npm run build

# Verify API
curl http://localhost:3747/api/health
curl http://localhost:3747/api/agents
```

## Key Files

- `server/index.js` - All API routes and business logic
- `client/src/App.jsx` - Main app shell with navigation
- `client/src/components/AgentList.jsx` - Agent management UI
- `client/src/components/LogViewer.jsx` - Log viewing with search
- `client/src/components/SkillManager.jsx` - Skill installation/management
- `client/src/components/CronJobs.jsx` - Cron task management

## Configuration

The server reads `~/.openclaw/openclaw.json` for agent configuration. Agents are defined in `agents.list` array with properties: `id`, `name`, `model`, `workspace`. Default model comes from `agents.defaults.model.primary`.

## Port Configuration

- Production: Server runs on port 3747
- Development: Vite dev server on 5173, proxies `/api` to 3747
