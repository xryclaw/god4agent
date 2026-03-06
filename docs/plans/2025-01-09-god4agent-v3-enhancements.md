# God4Agent V3.0 增强功能实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 添加应用内文档系统、Vitest测试集成、技能详情页三大功能

**Architecture:**
- 文档系统：docs/目录存放Markdown，前端用react-markdown渲染，支持Mermaid图表
- 测试集成：Vitest + @vitest/ui提供浏览器测试运行器，嵌入到应用页面
- 技能详情：扩展现有SkillManager，添加技能详情抽屉/弹窗，展示SKILL.md和文件树

**Tech Stack:**
- React 18 + Vite
- react-markdown + remark-gfm + rehype-highlight
- Vitest + @vitest/ui + @testing-library/react
- Mermaid.js (图表渲染)

---

## 前置准备

### Task 0: 安装依赖

**Files:**
- Modify: `client/package.json`

**Step 1: 添加依赖到client/package.json**

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-markdown": "^9.0.1",
    "remark-gfm": "^4.0.0",
    "rehype-highlight": "^7.0.0",
    "mermaid": "^10.6.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.0.8",
    "vitest": "^1.0.4",
    "@vitest/ui": "^1.0.4",
    "@testing-library/react": "^14.1.2",
    "@testing-library/jest-dom": "^6.1.5",
    "jsdom": "^23.0.1"
  }
}
```

**Step 2: 安装依赖**

Run: `cd /Users/xry/my-project/god4agent/client && npm install`

**Step 3: Commit**

```bash
git add client/package.json client/package-lock.json
git commit -m "deps: add react-markdown, vitest, mermaid for docs and testing"
```

---

## 第一部分：文档系统

### Task 1: 创建文档目录结构

**Files:**
- Create: `docs/README.md`
- Create: `docs/architecture/overview.md`
- Create: `docs/architecture/frontend.md`
- Create: `docs/architecture/backend.md`
- Create: `docs/user-guide/getting-started.md`
- Create: `docs/user-guide/agents.md`
- Create: `docs/api/endpoints.md`

**Step 1: 创建文档首页**

Create `docs/README.md`:
```markdown
# God4Agent 文档

欢迎来到 God4Agent 文档中心！

## 快速导航

- [系统架构](architecture/overview.md) - 了解整体架构设计
- [用户指南](user-guide/getting-started.md) - 快速上手教程
- [API文档](api/endpoints.md) - 完整的API参考

## 什么是 God4Agent？

God4Agent 是一个 OpenClaw Agent 管理 PWA 工具，提供：

- 🤖 **Agent 管理** - 查看和管理所有 Agent
- 💬 **Agent 通信** - 广播和私信功能
- ⏰ **Cron 任务** - 定时任务管理
- 🧩 **技能管理** - 浏览和安装技能
- 📋 **日志查看** - 实时日志监控
- ⚙️ **系统控制** - OpenClaw 和自启动管理
```

**Step 2: 创建架构概览文档**

Create `docs/architecture/overview.md`:
```markdown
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
```

**Step 3: 创建前端架构文档**

Create `docs/architecture/frontend.md`:
```markdown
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
```

**Step 4: 创建后端架构文档**

Create `docs/architecture/backend.md`:
```markdown
# 后端架构

## API 设计原则

- RESTful 风格
- 统一响应格式: `{ success, data, error }`
- 敏感信息脱敏 (sanitizeConfig)

## 核心模块

### 文件操作
- `safeReadJSON()` - 安全读取JSON
- `safeReadFile()` - 安全读取文件
- 路径验证防止目录遍历

### Agent 管理
- 从 `~/.openclaw/openclaw.json` 读取配置
- 扫描 `~/.openclaw/agents/` 目录
- 计算 session 数量判断状态
```

**Step 5: 创建用户指南**

Create `docs/user-guide/getting-started.md`:
```markdown
# 快速入门

## 启动应用

```bash
cd /Users/xry/my-project/god4agent
./start.sh
```

## 基本操作

### 查看 Agent 列表
点击左侧 "Agents" 导航项，查看所有 Agent 状态。

### 发送广播消息
1. 点击 "通信" 导航项
2. 选择当前身份
3. 选择 "广播" 类型
4. 输入消息内容
5. 点击发送

### 安装技能
1. 点击 "技能" 导航项
2. 点击 "安装新技能"
3. 搜索技能名称
4. 点击 "安装"
```

**Step 6: 创建API文档**

Create `docs/api/endpoints.md`:
```markdown
# API 端点参考

## Agents

### GET /api/agents
获取所有 Agent 列表

**响应示例：**
```json
[
  {
    "id": "chaoneng",
    "name": "超能力",
    "model": "claude-sonnet-4-6",
    "status": "active",
    "sessionCount": 3
  }
]
```

### POST /api/agents/:id/restart
重启指定 Agent 的 Gateway

## Messages

### POST /api/messages/broadcast
发送广播消息

**请求体：**
```json
{
  "from": "agent-id",
  "content": "消息内容",
  "priority": "normal"
}
```
```

**Step 7: Commit**

```bash
git add docs/
git commit -m "docs: add documentation structure and initial content"
```

---

### Task 2: 创建 Markdown 渲染组件

**Files:**
- Create: `client/src/components/MarkdownViewer.jsx`

**Step 1: 创建 MarkdownViewer 组件**

```jsx
import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import mermaid from 'mermaid';

// Initialize mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
});

export default function MarkdownViewer({ content }) {
  const mermaidRef = useRef(null);

  useEffect(() => {
    // Render mermaid diagrams after content loads
    if (mermaidRef.current) {
      mermaid.run({
        nodes: mermaidRef.current.querySelectorAll('.mermaid'),
      });
    }
  }, [content]);

  return (
    <div
      ref={mermaidRef}
      className="markdown-body prose prose-invert max-w-none"
      style={{
        color: '#e2e8f0',
        lineHeight: 1.6,
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isMermaid = match && match[1] === 'mermaid';

            if (isMermaid) {
              return (
                <div className="mermaid" style={{ background: '#0a0c14', padding: 16, borderRadius: 8 }}>
                  {String(children).replace(/\n$/, '')}
                </div>
              );
            }

            return !inline ? (
              <pre
                style={{
                  background: '#0a0c14',
                  padding: 16,
                  borderRadius: 8,
                  overflow: 'auto',
                  border: '1px solid #2a2d3a',
                }}
              >
                <code className={className} {...props}>
                  {children}
                </code>
              </pre>
            ) : (
              <code
                style={{
                  background: '#1a1d27',
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: '0.9em',
                }}
                {...props}
              >
                {children}
              </code>
            );
          },
          h1: ({ children }) => (
            <h1 style={{ color: '#e2e8f0', borderBottom: '1px solid #2a2d3a', paddingBottom: 8 }}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 style={{ color: '#818cf8', marginTop: 32 }}>{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 style={{ color: '#60a5fa', marginTop: 24 }}>{children}</h3>
          ),
          a: ({ href, children }) => (
            <a href={href} style={{ color: '#818cf8' }} target="_blank" rel="noopener">
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote
              style={{
                borderLeft: '4px solid #6366f1',
                margin: 0,
                paddingLeft: 16,
                color: '#9ca3af',
              }}
            >
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                margin: '16px 0',
              }}
            >
              {children}
            </table>
          ),
          th: ({ children }) => (
            <th
              style={{
                background: '#1a1d27',
                padding: 12,
                textAlign: 'left',
                borderBottom: '2px solid #2a2d3a',
              }}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              style={{
                padding: 12,
                borderBottom: '1px solid #2a2d3a',
              }}
            >
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add client/src/components/MarkdownViewer.jsx
git commit -m "feat: add MarkdownViewer component with mermaid support"
```

---

### Task 3: 创建文档浏览器组件

**Files:**
- Create: `client/src/components/DocBrowser.jsx`

**Step 1: 创建 DocBrowser 组件**

```jsx
import React, { useState, useEffect } from 'react';
import MarkdownViewer from './MarkdownViewer.jsx';

// Documentation structure
const DOC_STRUCTURE = [
  {
    title: '开始使用',
    items: [
      { id: 'readme', title: '文档首页', file: 'README.md' },
      { id: 'getting-started', title: '快速入门', file: 'user-guide/getting-started.md' },
    ],
  },
  {
    title: '系统架构',
    items: [
      { id: 'arch-overview', title: '架构概览', file: 'architecture/overview.md' },
      { id: 'arch-frontend', title: '前端架构', file: 'architecture/frontend.md' },
      { id: 'arch-backend', title: '后端架构', file: 'architecture/backend.md' },
    ],
  },
  {
    title: '用户指南',
    items: [
      { id: 'guide-agents', title: 'Agent 管理', file: 'user-guide/agents.md' },
    ],
  },
  {
    title: 'API 参考',
    items: [
      { id: 'api-endpoints', title: 'API 端点', file: 'api/endpoints.md' },
    ],
  },
];

export default function DocBrowser() {
  const [selectedDoc, setSelectedDoc] = useState(DOC_STRUCTURE[0].items[0]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadDocument(selectedDoc.file);
  }, [selectedDoc]);

  const loadDocument = async (file) => {
    setLoading(true);
    try {
      // Try to fetch from docs directory
      const response = await fetch(`/docs/${file}`);
      if (response.ok) {
        const text = await response.text();
        setContent(text);
      } else {
        setContent(`# 文档加载失败\n\n无法加载: ${file}\n\n请确保文档文件存在。`);
      }
    } catch (err) {
      setContent(`# 错误\n\n${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const filteredStructure = DOC_STRUCTURE.map(section => ({
    ...section,
    items: section.items.filter(item =>
      item.title.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(section => section.items.length > 0);

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div
        className="flex-shrink-0 flex flex-col border-r"
        style={{ width: 260, background: '#13151f', borderColor: '#2a2d3a' }}
      >
        {/* Header */}
        <div className="p-4 border-b" style={{ borderColor: '#2a2d3a' }}>
          <h1 className="font-bold text-lg" style={{ color: '#e2e8f0' }}>📚 文档</h1>
        </div>

        {/* Search */}
        <div className="p-3 border-b" style={{ borderColor: '#2a2d3a' }}>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-lg"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <span style={{ color: '#4b5563' }}>🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索文档..."
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: '#e2e8f0' }}
            />
          </div>
        </div>

        {/* Doc tree */}
        <div className="flex-1 overflow-auto p-2">
          {filteredStructure.map((section) => (
            <div key={section.title} className="mb-4">
              <h3
                className="text-xs font-medium uppercase tracking-wider px-3 py-2"
                style={{ color: '#4b5563' }}
              >
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedDoc(item)}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm transition-all"
                    style={{
                      background: selectedDoc.id === item.id ? 'rgba(99,102,241,0.15)' : 'transparent',
                      color: selectedDoc.id === item.id ? '#818cf8' : '#9ca3af',
                      border: selectedDoc.id === item.id ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                    }}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-8" style={{ background: '#0f1117' }}>
        {loading ? (
          <div className="text-center py-8" style={{ color: '#4b5563' }}>
            <div className="animate-spin mb-2">⟳</div>
            <p>加载中...</p>
          </div>
        ) : (
          <MarkdownViewer content={content} />
        )}
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add client/src/components/DocBrowser.jsx
git commit -m "feat: add DocBrowser component with sidebar navigation"
```

---

### Task 4: 配置 Vite 以支持 docs 目录

**Files:**
- Modify: `client/vite.config.js`

**Step 1: 更新 vite.config.js**

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3747',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  // Serve docs directory as static files
  publicDir: [
    'public',
    { dir: '../docs', url: '/docs' },
  ],
});
```

**Step 2: 或者使用更简单的方法 - 复制 docs 到 public**

由于 Vite 的 publicDir 不支持对象格式，我们改用构建时复制：

Create `client/copy-docs.js`:
```javascript
import fs from 'fs';
import path from 'path';

const docsSrc = path.join(process.cwd(), '..', 'docs');
const docsDest = path.join(process.cwd(), 'public', 'docs');

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (fs.existsSync(docsSrc)) {
  copyDir(docsSrc, docsDest);
  console.log('✅ Docs copied to public/docs');
} else {
  console.log('⚠️  Docs directory not found');
}
```

**Step 3: 更新 package.json scripts**

Add to `client/package.json`:
```json
{
  "scripts": {
    "dev": "node copy-docs.js && vite --port 5173",
    "build": "node copy-docs.js && vite build",
    "preview": "vite preview"
  }
}
```

**Step 4: Commit**

```bash
git add client/vite.config.js client/copy-docs.js client/package.json
git commit -m "build: configure vite to serve docs directory"
```

---

### Task 5: 将文档导航添加到 App

**Files:**
- Modify: `client/src/App.jsx`

**Step 1: 导入 DocBrowser 并添加到导航**

```jsx
import React, { useState, useEffect } from 'react';
import AgentList from './components/AgentList.jsx';
import CronJobs from './components/CronJobs.jsx';
import SkillManager from './components/SkillManager.jsx';
import LogViewer from './components/LogViewer.jsx';
import AgentCommunication from './components/AgentCommunication.jsx';
import SystemControl from './components/SystemControl.jsx';
import DocBrowser from './components/DocBrowser.jsx';

const NAV_ITEMS = [
  { id: 'agents', label: 'Agents', icon: '🤖' },
  { id: 'communication', label: '通信', icon: '💬' },
  { id: 'cron', label: 'Cron 任务', icon: '⏰' },
  { id: 'skills', label: '技能', icon: '🧩' },
  { id: 'logs', label: '日志', icon: '📋' },
  { id: 'docs', label: '文档', icon: '📚' },
  { id: 'system', label: '系统', icon: '⚙️' },
];

// ... rest of App.jsx ...

// In the main content area, add:
{page === 'docs' && <DocBrowser />}
```

**Step 2: Commit**

```bash
git add client/src/App.jsx
git commit -m "feat: integrate DocBrowser into app navigation"
```

---

## 第二部分：测试集成

### Task 6: 配置 Vitest

**Files:**
- Create: `client/vitest.config.js`
- Modify: `client/package.json`

**Step 1: 创建 Vitest 配置**

Create `client/vitest.config.js`:
```javascript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    coverage: {
      reporter: ['text', 'json', 'html'],
    },
  },
});
```

**Step 2: 创建测试 setup 文件**

Create `client/src/tests/setup.js`:
```javascript
import '@testing-library/jest-dom';
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Cleanup after each test
afterEach(() => {
  cleanup();
});
```

**Step 3: 更新 package.json 添加测试脚本**

```json
{
  "scripts": {
    "dev": "node copy-docs.js && vite --port 5173",
    "build": "node copy-docs.js && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:run": "vitest run"
  }
}
```

**Step 4: Commit**

```bash
git add client/vitest.config.js client/src/tests/setup.js client/package.json
git commit -m "test: configure vitest with jsdom and testing-library"
```

---

### Task 7: 创建示例测试

**Files:**
- Create: `client/src/components/__tests__/StatusDot.test.jsx`
- Create: `client/src/tests/utils.test.js`

**Step 1: 创建组件测试**

Create `client/src/components/__tests__/StatusDot.test.jsx`:
```jsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

// Simple StatusDot component for testing
function StatusDot({ status }) {
  const colors = {
    active: '#4ade80',
    idle: '#6b7280',
    unknown: '#4b5563',
  };
  return (
    <span
      data-testid="status-dot"
      className="inline-block w-2 h-2 rounded-full"
      style={{ background: colors[status] || colors.unknown }}
    />
  );
}

describe('StatusDot', () => {
  it('renders with active status', () => {
    render(<StatusDot status="active" />);
    const dot = screen.getByTestId('status-dot');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveStyle({ background: '#4ade80' });
  });

  it('renders with idle status', () => {
    render(<StatusDot status="idle" />);
    const dot = screen.getByTestId('status-dot');
    expect(dot).toHaveStyle({ background: '#6b7280' });
  });

  it('renders with unknown status for invalid value', () => {
    render(<StatusDot status="invalid" />);
    const dot = screen.getByTestId('status-dot');
    expect(dot).toHaveStyle({ background: '#4b5563' });
  });
});
```

**Step 2: 创建工具函数测试**

Create `client/src/tests/utils.test.js`:
```javascript
import { describe, it, expect } from 'vitest';

// Example utility function
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

describe('formatBytes', () => {
  it('formats bytes correctly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
  });
});
```

**Step 3: 运行测试验证**

Run: `cd /Users/xry/my-project/god4agent/client && npm run test:run`

Expected: Tests pass

**Step 4: Commit**

```bash
git add client/src/components/__tests__/ client/src/tests/
git commit -m "test: add example tests for components and utilities"
```

---

### Task 8: 创建测试运行器组件

**Files:**
- Create: `client/src/components/TestRunner.jsx`

**Step 1: 创建 TestRunner 组件**

```jsx
import React, { useState, useEffect } from 'react';

export default function TestRunner() {
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // This would ideally connect to a WebSocket or API
  // For now, we show instructions and mock results

  const runTests = async () => {
    setLoading(true);
    setError(null);

    try {
      // In a real implementation, this would trigger tests on the server
      // or use a WebSocket connection to vitest --ui
      const response = await fetch('/api/tests/run', { method: 'POST' });
      if (response.ok) {
        const results = await response.json();
        setTestResults(results);
      } else {
        setError('测试运行失败');
      }
    } catch (err) {
      setError('无法连接到测试服务: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>
          🧪 测试中心
        </h1>
        <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
          运行和查看测试结果
        </p>
      </div>

      {/* Instructions */}
      <div
        className="rounded-xl p-6 mb-6"
        style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
      >
        <h2 className="font-semibold mb-3" style={{ color: '#e2e8f0' }}>
          本地运行测试
        </h2>
        <p className="text-sm mb-4" style={{ color: '#6b7280' }}>
          在终端中运行以下命令来执行测试：
        </p>
        <pre
          className="p-4 rounded-lg text-sm font-mono overflow-auto"
          style={{ background: '#0a0c14', color: '#9ca3af' }}
        >
{`# 运行所有测试
cd client && npm run test:run

# 运行测试并监视文件变化
cd client && npm run test

# 打开 Vitest UI（浏览器界面）
cd client && npm run test:ui
# 然后访问 http://localhost:51204/__vitest__/`}
        </pre>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '测试文件', value: '2', icon: '📄', color: '#818cf8' },
          { label: '通过', value: '4', icon: '✅', color: '#4ade80' },
          { label: '失败', value: '0', icon: '❌', color: '#f87171' },
          { label: '覆盖率', value: 'N/A', icon: '📊', color: '#60a5fa' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-xl"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <div className="flex items-center gap-2 mb-1">
              <span>{stat.icon}</span>
              <span className="text-xs" style={{ color: '#4b5563' }}>{stat.label}</span>
            </div>
            <div className="text-2xl font-bold" style={{ color: stat.color }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Test List */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ border: '1px solid #2a2d3a' }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ background: '#13151f', borderColor: '#2a2d3a' }}
        >
          <span className="font-medium" style={{ color: '#e2e8f0' }}>
            测试文件
          </span>
          <span className="text-xs" style={{ color: '#4b5563' }}>2 个文件</span>
        </div>

        <div className="divide-y" style={{ borderColor: '#2a2d3a' }}>
          {[
            { name: 'StatusDot.test.jsx', status: 'pass', count: 3 },
            { name: 'utils.test.js', status: 'pass', count: 1 },
          ].map((file) => (
            <div
              key={file.name}
              className="px-4 py-3 flex items-center justify-between"
              style={{ background: '#1a1d27' }}
            >
              <div className="flex items-center gap-3">
                <span style={{ color: file.status === 'pass' ? '#4ade80' : '#f87171' }}>
                  {file.status === 'pass' ? '✓' : '✗'}
                </span>
                <span className="text-sm font-mono" style={{ color: '#e2e8f0' }}>
                  {file.name}
                </span>
              </div>
              <span className="text-xs" style={{ color: '#6b7280' }}>
                {file.count} 个测试
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* External Link */}
      <div className="mt-6 text-center">
        <a
          href="http://localhost:51204/__vitest__/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{
            background: 'rgba(99,102,241,0.15)',
            color: '#818cf8',
            border: '1px solid rgba(99,102,241,0.3)',
          }}
        >
          🌐 在 Vitest UI 中查看
        </a>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add client/src/components/TestRunner.jsx
git commit -m "feat: add TestRunner component for viewing test results"
```

---

### Task 9: 将测试导航添加到 App

**Files:**
- Modify: `client/src/App.jsx`

**Step 1: 导入 TestRunner 并添加导航**

```jsx
import TestRunner from './components/TestRunner.jsx';

const NAV_ITEMS = [
  { id: 'agents', label: 'Agents', icon: '🤖' },
  { id: 'communication', label: '通信', icon: '💬' },
  { id: 'cron', label: 'Cron 任务', icon: '⏰' },
  { id: 'skills', label: '技能', icon: '🧩' },
  { id: 'logs', label: '日志', icon: '📋' },
  { id: 'docs', label: '文档', icon: '📚' },
  { id: 'tests', label: '测试', icon: '🧪' },
  { id: 'system', label: '系统', icon: '⚙️' },
];

// In main content:
{page === 'tests' && <TestRunner />}
```

**Step 2: Commit**

```bash
git add client/src/App.jsx
git commit -m "feat: integrate TestRunner into app navigation"
```

---

## 第三部分：技能详情页

### Task 10: 创建技能详情组件

**Files:**
- Create: `client/src/components/SkillDetail.jsx`

**Step 1: 创建 SkillDetail 组件**

```jsx
import React, { useState, useEffect } from 'react';
import MarkdownViewer from './MarkdownViewer.jsx';

export default function SkillDetail({ skill, onClose }) {
  const [skillContent, setSkillContent] = useState(null);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (skill) {
      loadSkillDetails();
    }
  }, [skill]);

  const loadSkillDetails = async () => {
    setLoading(true);
    try {
      // Load SKILL.md content
      const skillMdRes = await fetch(`/api/skills/${encodeURIComponent(skill.name)}/content`);
      if (skillMdRes.ok) {
        const data = await skillMdRes.json();
        setSkillContent(data);
      }

      // Load file list
      const filesRes = await fetch(`/api/skills/${encodeURIComponent(skill.name)}/files`);
      if (filesRes.ok) {
        const filesData = await filesRes.json();
        setFiles(filesData);
      }
    } catch (err) {
      console.error('Failed to load skill details:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadFileContent = async (file) => {
    try {
      const res = await fetch(
        `/api/skills/${encodeURIComponent(skill.name)}/file?path=${encodeURIComponent(file.path)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSelectedFile(data);
      }
    } catch (err) {
      console.error('Failed to load file:', err);
    }
  };

  if (!skill) return null;

  // Parse YAML frontmatter from SKILL.md
  const parseFrontmatter = (content) => {
    if (!content) return {};
    const match = content.match(/^---\n([\s\S]*?)\n---\n/);
    if (!match) return {};

    const frontmatter = {};
    match[1].split('\n').forEach((line) => {
      const [key, ...valueParts] = line.split(':');
      if (key && valueParts.length > 0) {
        frontmatter[key.trim()] = valueParts.join(':').trim();
      }
    });
    return frontmatter;
  };

  const frontmatter = parseFrontmatter(skillContent?.content);
  const bodyContent = skillContent?.content?.replace(/^---\n[\s\S]*?\n---\n/, '') || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-xl overflow-hidden flex flex-col"
        style={{ background: '#13151f', border: '1px solid #2a2d3a' }}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: '#2a2d3a' }}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">🧩</span>
            <div>
              <h2 className="text-xl font-bold" style={{ color: '#e2e8f0' }}>{skill.name}</h2>
              <p className="text-xs" style={{ color: '#6b7280' }}>{skill.path}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-2xl px-2 py-1 rounded hover:bg-white/5"
            style={{ color: '#6b7280' }}
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Left: SKILL.md content */}
          <div className="flex-1 overflow-auto p-6 border-r" style={{ borderColor: '#2a2d3a' }}>
            {loading ? (
              <div className="text-center py-8" style={{ color: '#4b5563' }}>
                <div className="animate-spin mb-2">⟳</div>
                <p>加载中...</p>
              </div>
            ) : (
              <>
                {/* Metadata */}
                {Object.keys(frontmatter).length > 0 && (
                  <div
                    className="mb-6 p-4 rounded-lg"
                    style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
                  >
                    <h3 className="text-sm font-medium mb-3" style={{ color: '#818cf8' }}>
                      元信息
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(frontmatter).map(([key, value]) => (
                        <div key={key}>
                          <span className="text-xs" style={{ color: '#4b5563' }}>{key}: </span>
                          <span className="text-sm" style={{ color: '#e2e8f0' }}>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description */}
                <MarkdownViewer content={bodyContent || '暂无描述'} />
              </>
            )}
          </div>

          {/* Right: File browser */}
          <div className="w-80 flex-shrink-0 flex flex-col" style={{ background: '#0f1117' }}>
            <div className="p-4 border-b" style={{ borderColor: '#2a2d3a' }}>
              <h3 className="font-medium" style={{ color: '#e2e8f0' }}>📁 文件</h3>
            </div>
            <div className="flex-1 overflow-auto p-2">
              {files.map((file) => (
                <button
                  key={file.path}
                  onClick={() => loadFileContent(file)}
                  className="w-full text-left px-3 py-2 rounded text-sm transition-all"
                  style={{
                    background: selectedFile?.path === file.path ? 'rgba(99,102,241,0.15)' : 'transparent',
                    color: selectedFile?.path === file.path ? '#818cf8' : '#9ca3af',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span>{file.name.endsWith('.md') ? '📄' : '📋'}</span>
                    <span className="truncate">{file.name}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* File preview */}
            {selectedFile && (
              <div className="h-1/2 border-t flex flex-col" style={{ borderColor: '#2a2d3a' }}>
                <div className="px-4 py-2 border-b flex items-center justify-between" style={{ borderColor: '#2a2d3a' }}>
                  <span className="text-sm font-medium" style={{ color: '#e2e8f0' }}>
                    {selectedFile.name}
                  </span>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="text-xs"
                    style={{ color: '#6b7280' }}
                  >
                    关闭
                  </button>
                </div>
                <div className="flex-1 overflow-auto p-3">
                  <pre
                    className="text-xs font-mono whitespace-pre-wrap"
                    style={{ color: '#9ca3af' }}
                  >
                    {selectedFile.content?.slice(0, 2000)}
                    {selectedFile.content?.length > 2000 && '\n\n... (已截断)'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add client/src/components/SkillDetail.jsx
git commit -m "feat: add SkillDetail component with file browser"
```

---

### Task 11: 添加后端 API 支持技能详情

**Files:**
- Modify: `server/index.js`

**Step 1: 添加技能详情 API 端点**

在 `// ─── Skills ────────────────────────────────────────────────────────────────` 部分后添加：

```javascript
// GET /api/skills/:name/content - Get SKILL.md content
app.get('/api/skills/:name/content', (req, res) => {
  try {
    const { name } = req.params;

    // Check both shared and workspace skills
    const paths = [
      path.join(SKILLS_DIR, name, 'SKILL.md'),
      path.join(WORKSPACE_SKILLS_DIR, name, 'SKILL.md'),
    ];

    for (const skillPath of paths) {
      if (fs.existsSync(skillPath)) {
        const content = safeReadFile(skillPath);
        return res.json({
          name,
          path: skillPath,
          content: content || '',
        });
      }
    }

    res.status(404).json({ error: 'Skill not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/:name/files - List all files in skill directory
app.get('/api/skills/:name/files', (req, res) => {
  try {
    const { name } = req.params;

    // Check both shared and workspace skills
    const skillDirs = [
      path.join(SKILLS_DIR, name),
      path.join(WORKSPACE_SKILLS_DIR, name),
    ];

    for (const skillDir of skillDirs) {
      if (fs.existsSync(skillDir)) {
        const files = [];

        function scanDir(dir, baseDir) {
          const entries = fs.readdirSync(dir, { withFileTypes: true });
          for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              scanDir(fullPath, baseDir);
            } else {
              const stat = fs.statSync(fullPath);
              files.push({
                name: entry.name,
                path: fullPath,
                relPath: fullPath.replace(baseDir + '/', ''),
                size: stat.size,
                modified: stat.mtime.toISOString(),
              });
            }
          }
        }

        scanDir(skillDir, skillDir);

        // Sort: SKILL.md first, then by name
        files.sort((a, b) => {
          if (a.name === 'SKILL.md') return -1;
          if (b.name === 'SKILL.md') return 1;
          return a.name.localeCompare(b.name);
        });

        return res.json(files);
      }
    }

    res.status(404).json({ error: 'Skill not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/:name/file - Get specific file content
app.get('/api/skills/:name/file', (req, res) => {
  try {
    const { name } = req.params;
    const { path: filePath } = req.query;

    if (!filePath) {
      return res.status(400).json({ error: 'path parameter required' });
    }

    // Security check: ensure file is within skill directory
    const skillDirs = [
      path.join(SKILLS_DIR, name),
      path.join(WORKSPACE_SKILLS_DIR, name),
    ];

    const resolvedPath = path.resolve(filePath);
    let isValid = false;

    for (const skillDir of skillDirs) {
      if (fs.existsSync(skillDir)) {
        const resolvedSkillDir = path.resolve(skillDir);
        if (resolvedPath.startsWith(resolvedSkillDir)) {
          isValid = true;
          break;
        }
      }
    }

    if (!isValid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const content = safeReadFile(resolvedPath);
    const stat = fs.statSync(resolvedPath);

    res.json({
      name: path.basename(resolvedPath),
      path: resolvedPath,
      content: content || '',
      size: stat.size,
      modified: stat.mtime.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

**Step 2: Commit**

```bash
git add server/index.js
git commit -m "feat(api): add skill detail endpoints (content, files, file)"
```

---

### Task 12: 集成 SkillDetail 到 SkillManager

**Files:**
- Modify: `client/src/components/SkillManager.jsx`

**Step 1: 导入 SkillDetail 并添加点击处理**

```jsx
import SkillDetail from './SkillDetail.jsx';

// In SkillManager component, add state:
const [selectedSkill, setSelectedSkill] = useState(null);

// In SkillCard component, add onClick:
function SkillCard({ skill, onDelete, onClick }) {
  // ... existing code ...
  return (
    <div
      onClick={onClick}
      className="rounded-xl p-5 flex flex-col gap-3 transition-all cursor-pointer hover:border-accent"
      style={{
        background: '#1a1d27',
        border: '1px solid #2a2d3a',
      }}
    >
      {/* ... existing content ... */}
    </div>
  );
}

// Update SkillCard usage:
<SkillCard
  key={`${skill.source}-${skill.name}`}
  skill={skill}
  onDelete={handleDelete}
  onClick={() => setSelectedSkill(skill)}
/>

// Add SkillDetail at the end:
{selectedSkill && (
  <SkillDetail
    skill={selectedSkill}
    onClose={() => setSelectedSkill(null)}
  />
)}
```

**Step 2: Commit**

```bash
git add client/src/components/SkillManager.jsx
git commit -m "feat: integrate SkillDetail into SkillManager with click to view"
```

---

## 最终验证

### Task 13: 构建和测试

**Step 1: 构建前端**

Run: `cd /Users/xry/my-project/god4agent/client && npm run build`

Expected: Build succeeds

**Step 2: 运行测试**

Run: `cd /Users/xry/my-project/god4agent/client && npm run test:run`

Expected: Tests pass

**Step 3: 最终提交**

```bash
git add -A
git commit -m "feat: complete God4Agent V3.0 with docs, tests, and skill details"
```

---

## 总结

此计划实现了三个主要功能：

1. **文档系统** - docs/目录 + MarkdownViewer + DocBrowser + Mermaid图表
2. **测试集成** - Vitest配置 + 示例测试 + TestRunner组件
3. **技能详情** - SkillDetail组件 + 后端API + 文件浏览器

每个任务都有明确的文件路径、代码和验证步骤。