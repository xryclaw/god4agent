import React, { useState, useEffect } from 'react';
import AgentList from './components/AgentList.jsx';
import CronJobs from './components/CronJobs.jsx';
import SkillManager from './components/SkillManager.jsx';
import LogViewer from './components/LogViewer.jsx';
import AgentCommunication from './components/AgentCommunication.jsx';
import SystemControl from './components/SystemControl.jsx';
import DocBrowser from './components/DocBrowser.jsx';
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

export default function App() {
  const [page, setPage] = useState('agents');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const r = await fetch('/api/health');
        const data = await r.json();
        setHealth(data);
      } catch {
        setHealth({ status: 'error' });
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: '#0f1117' }}>
      {/* Top status bar */}
      <header
        className="flex items-center justify-between px-6 py-3 border-b flex-shrink-0"
        style={{ background: '#13151f', borderColor: '#2a2d3a' }}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">🤖</span>
          <span className="font-bold text-lg tracking-tight" style={{ color: '#818cf8' }}>
            God4Agent
          </span>
          <span className="text-sm" style={{ color: '#4b5563' }}>OpenClaw 管理中心</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
            style={{
              background: health?.status === 'ok' ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)',
              color: health?.status === 'ok' ? '#4ade80' : '#f87171',
              border: `1px solid ${health?.status === 'ok' ? 'rgba(74,222,128,0.3)' : 'rgba(248,113,113,0.3)'}`,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: health?.status === 'ok' ? '#4ade80' : '#f87171' }}
            />
            {health?.status === 'ok' ? 'OpenClaw 在线' : health ? '连接异常' : '检测中...'}
          </span>
          {health?.openclawVersion && health.openclawVersion !== 'unknown' && (
            <span className="text-xs" style={{ color: '#4b5563' }}>
              v{health.openclawVersion}
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav
          className="flex-shrink-0 flex flex-col py-4 gap-1 border-r"
          style={{ width: 240, background: '#13151f', borderColor: '#2a2d3a' }}
        >
          <div className="px-4 pb-2 mb-2 border-b" style={{ borderColor: '#2a2d3a' }}>
            <p className="text-xs font-medium uppercase tracking-widest" style={{ color: '#4b5563' }}>
              导航
            </p>
          </div>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className="flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
              style={{
                background: page === item.id ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: page === item.id ? '#818cf8' : '#6b7280',
                border: page === item.id ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}

          <div className="flex-1" />
          <div className="px-4 py-2 border-t" style={{ borderColor: '#2a2d3a' }}>
            <p className="text-xs" style={{ color: '#4b5563' }}>
              {health?.openclawDir?.replace('/Users/', '~/')?.replace(process.env.HOME, '~') ||
                '~/.openclaw'}
            </p>
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-auto" style={{ background: '#0f1117' }}>
          {page === 'agents' && <AgentList />}
          {page === 'communication' && <AgentCommunication />}
          {page === 'cron' && <CronJobs />}
          {page === 'skills' && <SkillManager />}
          {page === 'logs' && <LogViewer />}
          {page === 'docs' && <DocBrowser />}
          {page === 'tests' && <TestRunner />}
          {page === 'system' && <SystemControl />}
        </main>
      </div>
    </div>
  );
}
