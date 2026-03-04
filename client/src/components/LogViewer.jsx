import React, { useState, useEffect, useRef, useCallback } from 'react';

const LOG_COLORS = {
  error: '#f87171',
  err: '#f87171',
  warn: '#facc15',
  warning: '#facc15',
  info: '#60a5fa',
  debug: '#9ca3af',
  success: '#4ade80',
  ok: '#4ade80',
};

function colorLine(line) {
  const lower = line.toLowerCase();
  for (const [key, color] of Object.entries(LOG_COLORS)) {
    if (lower.includes(key)) return color;
  }
  // Timestamp pattern → muted
  if (/^\d{4}-\d{2}-\d{2}/.test(line) || /^\[\d/.test(line)) return '#6b7280';
  return '#9ca3af';
}

function LogLine({ line, search }) {
  if (!line.trim()) return null;
  const color = colorLine(line);

  if (search && !line.toLowerCase().includes(search.toLowerCase())) {
    return null;
  }

  // Highlight search
  if (search) {
    const idx = line.toLowerCase().indexOf(search.toLowerCase());
    if (idx >= 0) {
      return (
        <div className="font-mono text-xs leading-5" style={{ color }}>
          {line.slice(0, idx)}
          <mark style={{ background: 'rgba(250,204,21,0.3)', color: '#facc15', borderRadius: 2 }}>
            {line.slice(idx, idx + search.length)}
          </mark>
          {line.slice(idx + search.length)}
        </div>
      );
    }
  }

  return (
    <div className="font-mono text-xs leading-5" style={{ color }}>
      {line}
    </div>
  );
}

export default function LogViewer() {
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [lines, setLines] = useState(200);
  const [autoScroll, setAutoScroll] = useState(true);
  const [lastFetch, setLastFetch] = useState(null);
  const logRef = useRef(null);

  const fetchLogs = useCallback(async () => {
    try {
      const r = await fetch(`/api/logs?lines=${lines}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      setLogs(data.logs || '');
      setLastFetch(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [lines]);

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const logLines = logs.split('\n');
  const filteredLines = search
    ? logLines.filter(l => l.toLowerCase().includes(search.toLowerCase()))
    : logLines;

  const matchCount = search ? filteredLines.length : null;
  const errorCount = logLines.filter(l => l.toLowerCase().includes('error')).length;
  const warnCount = logLines.filter(l => l.toLowerCase().includes('warn')).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-6 pb-4 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>日志</h1>
            <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
              {logLines.length} 行 · 每 5 秒自动刷新
              {lastFetch && (
                <span> · 最后更新 {lastFetch.toLocaleTimeString('zh-CN')}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchLogs}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium"
              style={{
                background: 'rgba(99,102,241,0.15)',
                color: '#818cf8',
                border: '1px solid rgba(99,102,241,0.3)',
              }}
            >
              🔄 刷新
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <span style={{ color: '#f87171' }}>● {errorCount} 错误</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span style={{ color: '#facc15' }}>● {warnCount} 警告</span>
          </div>
          {matchCount !== null && (
            <div className="text-sm" style={{ color: '#4ade80' }}>
              ● 找到 {matchCount} 条匹配
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <span style={{ color: '#4b5563' }}>🔍</span>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索日志..."
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: '#e2e8f0' }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ color: '#4b5563', fontSize: 16 }}>×</button>
            )}
          </div>

          {/* Lines selector */}
          <select
            value={lines}
            onChange={e => setLines(Number(e.target.value))}
            className="px-3 py-2 rounded-lg text-sm"
            style={{
              background: '#1a1d27',
              color: '#9ca3af',
              border: '1px solid #2a2d3a',
              outline: 'none',
            }}
          >
            <option value={50}>50 行</option>
            <option value={100}>100 行</option>
            <option value={200}>200 行</option>
            <option value={500}>500 行</option>
          </select>

          {/* Auto scroll toggle */}
          <button
            onClick={() => setAutoScroll(v => !v)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium"
            style={{
              background: autoScroll ? 'rgba(74,222,128,0.1)' : '#1a1d27',
              color: autoScroll ? '#4ade80' : '#6b7280',
              border: `1px solid ${autoScroll ? 'rgba(74,222,128,0.3)' : '#2a2d3a'}`,
            }}
          >
            {autoScroll ? '⬇ 自动滚动' : '⏸ 已暂停'}
          </button>
        </div>
      </div>

      {/* Log content */}
      <div
        ref={logRef}
        className="flex-1 overflow-auto mx-6 mb-6 p-4 rounded-xl"
        style={{ background: '#0a0c14', border: '1px solid #2a2d3a' }}
        onScroll={e => {
          const el = e.target;
          const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 50;
          if (!atBottom && autoScroll) setAutoScroll(false);
        }}
      >
        {loading && !logs && (
          <div className="text-center py-8" style={{ color: '#4b5563' }}>
            <p className="text-sm">加载中...</p>
          </div>
        )}

        {error && (
          <div className="text-sm font-mono" style={{ color: '#f87171' }}>
            ⚠️ 日志加载失败: {error}
          </div>
        )}

        {!loading && !error && !logs && (
          <div className="text-center py-8" style={{ color: '#4b5563' }}>
            <div className="text-3xl mb-2">📋</div>
            <p className="text-sm">暂无日志</p>
          </div>
        )}

        {(search ? filteredLines : logLines).map((line, i) => (
          <LogLine key={i} line={line} search={search} />
        ))}
      </div>
    </div>
  );
}
