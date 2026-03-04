import React, { useState, useEffect } from 'react';

function StatusDot({ status }) {
  const colors = {
    active: '#4ade80',
    idle: '#6b7280',
    unknown: '#4b5563',
  };
  return (
    <span
      className="inline-block w-2 h-2 rounded-full"
      style={{ background: colors[status] || colors.unknown }}
    />
  );
}

function StatusBadge({ status }) {
  const styles = {
    active: { bg: 'rgba(74,222,128,0.1)', color: '#4ade80', label: '活跃' },
    idle: { bg: 'rgba(107,114,128,0.15)', color: '#6b7280', label: '空闲' },
  };
  const s = styles[status] || styles.idle;
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

// Agent card in left sidebar
function AgentSidebarCard({ agent, selected, onClick }) {
  return (
    <div
      onClick={onClick}
      className="p-3 rounded-lg cursor-pointer transition-all"
      style={{
        background: selected ? 'rgba(99,102,241,0.15)' : 'transparent',
        border: selected ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <StatusDot status={agent.status} />
        <span className="font-medium text-sm truncate" style={{ color: selected ? '#818cf8' : '#e2e8f0' }}>
          {agent.name || agent.id}
        </span>
      </div>
      <div className="flex items-center justify-between text-xs" style={{ color: '#6b7280' }}>
        <span>{agent.model}</span>
        <span>{agent.sessionCount} sessions</span>
      </div>
    </div>
  );
}

// File item in file browser
function FileItem({ file, isOpen, onToggle }) {
  const priorityFiles = ['SOUL.md', 'AGENTS.md', 'MEMORY.md', 'USER.md', 'IDENTITY.md', 'TOOLS.md'];
  const isPriority = priorityFiles.includes(file.name);

  return (
    <div style={{ borderBottom: '1px solid #2a2d3a' }}>
      <div
        onClick={onToggle}
        className="flex items-center gap-2 p-3 cursor-pointer hover:bg-opacity-50 transition-all"
        style={{ background: isPriority ? 'rgba(99,102,241,0.05)' : 'transparent' }}
      >
        <span style={{ color: isPriority ? '#818cf8' : '#6b7280' }}>
          {isOpen ? '📂' : '📄'}
        </span>
        <span
          className="text-sm flex-1 truncate"
          style={{ color: isPriority ? '#818cf8' : '#9ca3af', fontWeight: isPriority ? 500 : 400 }}
        >
          {file.name}
        </span>
        {isPriority && (
          <span
            className="text-xs px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}
          >
            关键
          </span>
        )}
        <span style={{ color: '#4b5563', fontSize: 12 }}>
          {(file.size / 1024).toFixed(1)} KB
        </span>
      </div>

      {isOpen && file.content !== undefined && (
        <div
          className="p-4 overflow-auto font-mono text-xs"
          style={{
            background: '#0a0c14',
            maxHeight: 400,
            color: '#9ca3af',
            borderTop: '1px solid #2a2d3a',
          }}
        >
          {file.content ? (
            <pre className="whitespace-pre-wrap break-all">{file.content}</pre>
          ) : (
            <span style={{ color: '#4b5563' }}>加载中...</span>
          )}
        </div>
      )}
    </div>
  );
}

// Detail panel for selected agent
function AgentDetailPanel({ agent, onClose }) {
  const [files, setFiles] = useState([]);
  const [openFiles, setOpenFiles] = useState({});
  const [fileContents, setFileContents] = useState({});
  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(false);
  const [restartResult, setRestartResult] = useState(null);
  const [configExpanded, setConfigExpanded] = useState(false);

  useEffect(() => {
    fetchFiles();
  }, [agent.id]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const r = await fetch(`/api/agents/${agent.id}/files`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      setFiles(data);
    } catch (err) {
      console.error('Failed to fetch files:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleFile = async (file) => {
    const isOpen = openFiles[file.path];
    if (isOpen) {
      setOpenFiles(prev => ({ ...prev, [file.path]: false }));
      return;
    }

    // Open and load content if not cached
    setOpenFiles(prev => ({ ...prev, [file.path]: true }));

    if (fileContents[file.path] === undefined) {
      try {
        const r = await fetch(`/api/agents/${agent.id}/file?path=${encodeURIComponent(file.path)}`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        setFileContents(prev => ({ ...prev, [file.path]: data.content }));
        setFiles(prev => prev.map(f =>
          f.path === file.path ? { ...f, content: data.content } : f
        ));
      } catch (err) {
        setFileContents(prev => ({ ...prev, [file.path]: `Error: ${err.message}` }));
      }
    }
  };

  const handleRestart = async () => {
    setRestarting(true);
    setRestartResult(null);
    try {
      const r = await fetch(`/api/agents/${agent.id}/restart`, { method: 'POST' });
      const data = await r.json();
      setRestartResult(data);
    } catch (err) {
      setRestartResult({ success: false, error: err.message });
    } finally {
      setRestarting(false);
    }
  };

  const handleOpenInFinder = () => {
    const workspace = agent.workspace || agent.config?.workspace;
    if (workspace) {
      window.open(`file://${workspace}`, '_blank');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-6 border-b" style={{ borderColor: '#2a2d3a' }}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <StatusDot status={agent.status} />
              <h2 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>
                {agent.name || agent.id}
              </h2>
              <StatusBadge status={agent.status} />
            </div>
            <p className="text-sm font-mono" style={{ color: '#6b7280' }}>
              ID: {agent.id}
            </p>
          </div>
        </div>

        {/* Overview stats */}
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="p-3 rounded-lg" style={{ background: '#1a1d27' }}>
            <div className="text-xs mb-1" style={{ color: '#4b5563' }}>模型</div>
            <div className="text-sm font-medium truncate" style={{ color: '#818cf8' }}>
              {agent.model}
            </div>
          </div>
          <div className="p-3 rounded-lg" style={{ background: '#1a1d27' }}>
            <div className="text-xs mb-1" style={{ color: '#4b5563' }}>Sessions</div>
            <div className="text-sm font-medium" style={{ color: '#4ade80' }}>
              {agent.sessionCount}
            </div>
          </div>
          <div className="p-3 rounded-lg" style={{ background: '#1a1d27' }}>
            <div className="text-xs mb-1" style={{ color: '#4b5563' }}>文件</div>
            <div className="text-sm font-medium" style={{ color: '#60a5fa' }}>
              {files.length}
            </div>
          </div>
          <div className="p-3 rounded-lg" style={{ background: '#1a1d27' }}>
            <div className="text-xs mb-1" style={{ color: '#4b5563' }}>路径</div>
            <div
              className="text-xs font-mono truncate cursor-pointer hover:underline"
              style={{ color: '#9ca3af' }}
              title={agent.workspace}
              onClick={handleOpenInFinder}
            >
              {agent.workspace?.replace('/Users/', '~/').split('/').slice(-3).join('/')}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleRestart}
            disabled={restarting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              background: restarting ? '#2a2d3a' : 'rgba(99,102,241,0.15)',
              color: restarting ? '#6b7280' : '#818cf8',
              border: '1px solid rgba(99,102,241,0.3)',
              cursor: restarting ? 'not-allowed' : 'pointer',
            }}
          >
            {restarting ? '⏳ 重启中...' : '🔄 重启 Gateway'}
          </button>
          <button
            onClick={handleOpenInFinder}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              background: 'rgba(96,165,250,0.1)',
              color: '#60a5fa',
              border: '1px solid rgba(96,165,250,0.3)',
            }}
          >
            📁 在 Finder 中打开
          </button>
        </div>

        {/* Restart result */}
        {restartResult && (
          <div
            className="mt-3 p-3 rounded-lg text-xs font-mono"
            style={{
              background: restartResult.success ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)',
              color: restartResult.success ? '#4ade80' : '#f87171',
              border: `1px solid ${restartResult.success ? 'rgba(74,222,128,0.3)' : 'rgba(248,113,113,0.3)'}`,
            }}
          >
            {restartResult.success ? '✅ 重启成功' : '❌ 重启失败'}
            {restartResult.output && (
              <pre className="mt-2 whitespace-pre-wrap">{restartResult.output}</pre>
            )}
            {restartResult.error && (
              <div className="mt-2">{restartResult.error}</div>
            )}
          </div>
        )}
      </div>

      {/* Config section (collapsible) */}
      <div className="border-b" style={{ borderColor: '#2a2d3a' }}>
        <button
          onClick={() => setConfigExpanded(!configExpanded)}
          className="w-full flex items-center justify-between p-4 text-left"
          style={{ background: '#13151f' }}
        >
          <span className="font-medium text-sm" style={{ color: '#e2e8f0' }}>
            ⚙️ 配置信息
          </span>
          <span style={{ color: '#6b7280' }}>{configExpanded ? '▼' : '▶'}</span>
        </button>
        {configExpanded && (
          <div
            className="p-4 overflow-auto font-mono text-xs"
            style={{ background: '#0a0c14', maxHeight: 300 }}
          >
            <pre className="whitespace-pre-wrap break-all" style={{ color: '#9ca3af' }}>
              {JSON.stringify(agent.config, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* File browser */}
      <div className="flex-1 overflow-auto">
        <div className="p-4 border-b" style={{ borderColor: '#2a2d3a' }}>
          <h3 className="font-medium text-sm" style={{ color: '#e2e8f0' }}>
            📂 Workspace 文件
          </h3>
          <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
            点击文件名查看内容 · 关键文件已高亮
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center" style={{ color: '#4b5563' }}>
            <div className="animate-spin mb-2">⟳</div>
            <p className="text-sm">加载文件中...</p>
          </div>
        ) : files.length === 0 ? (
          <div className="p-8 text-center" style={{ color: '#4b5563' }}>
            <p className="text-sm">暂无文件</p>
          </div>
        ) : (
          <div>
            {files.map(file => (
              <FileItem
                key={file.path}
                file={file}
                isOpen={openFiles[file.path]}
                onToggle={() => toggleFile(file)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AgentList() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState(null);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const r = await fetch('/api/agents');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      setAgents(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
    const interval = setInterval(fetchAgents, 15000);
    return () => clearInterval(interval);
  }, []);

  const activeCount = agents.filter(a => a.status === 'active').length;

  return (
    <div className="flex h-full">
      {/* Left sidebar - Agent list */}
      <div
        className="flex-shrink-0 flex flex-col border-r"
        style={{ width: 280, background: '#13151f', borderColor: '#2a2d3a' }}
      >
        {/* Header */}
        <div className="p-4 border-b" style={{ borderColor: '#2a2d3a' }}>
          <div className="flex items-center justify-between mb-2">
            <h1 className="font-bold text-lg" style={{ color: '#e2e8f0' }}>Agents</h1>
            <button
              onClick={fetchAgents}
              className="text-sm px-2 py-1 rounded transition-all"
              style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}
            >
              🔄
            </button>
          </div>
          <p className="text-xs" style={{ color: '#6b7280' }}>
            共 {agents.length} 个 · {activeCount} 个活跃
          </p>
        </div>

        {/* Stats */}
        <div className="p-3 grid grid-cols-2 gap-2 border-b" style={{ borderColor: '#2a2d3a' }}>
          <div className="p-2 rounded text-center" style={{ background: '#1a1d27' }}>
            <div className="text-lg font-bold" style={{ color: '#818cf8' }}>{agents.length}</div>
            <div className="text-xs" style={{ color: '#4b5563' }}>总 Agents</div>
          </div>
          <div className="p-2 rounded text-center" style={{ background: '#1a1d27' }}>
            <div className="text-lg font-bold" style={{ color: '#4ade80' }}>{activeCount}</div>
            <div className="text-xs" style={{ color: '#4b5563' }}>活跃</div>
          </div>
        </div>

        {/* Agent list */}
        <div className="flex-1 overflow-auto p-2">
          {loading && agents.length === 0 && (
            <div className="text-center py-8" style={{ color: '#4b5563' }}>
              <div className="animate-spin mb-2">⟳</div>
              <p className="text-xs">加载中...</p>
            </div>
          )}

          {error && (
            <div className="p-3 m-2 rounded text-xs" style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171' }}>
              ⚠️ {error}
            </div>
          )}

          {!loading && agents.length === 0 && !error && (
            <div className="text-center py-8" style={{ color: '#4b5563' }}>
              <p className="text-xs">未找到 Agent</p>
            </div>
          )}

          <div className="space-y-1">
            {agents.map(agent => (
              <AgentSidebarCard
                key={agent.id}
                agent={agent}
                selected={selectedAgent?.id === agent.id}
                onClick={() => setSelectedAgent(agent)}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t text-xs" style={{ borderColor: '#2a2d3a', color: '#4b5563' }}>
          总 Sessions: {agents.reduce((acc, a) => acc + (a.sessionCount || 0), 0)}
        </div>
      </div>

      {/* Right panel - Agent details */}
      <div className="flex-1 overflow-hidden" style={{ background: '#0f1117' }}>
        {selectedAgent ? (
          <AgentDetailPanel
            agent={selectedAgent}
            onClose={() => setSelectedAgent(null)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: '#4b5563' }}>
            <div className="text-5xl mb-4">🤖</div>
            <p className="text-lg" style={{ color: '#6b7280' }}>选择一个 Agent 查看详情</p>
            <p className="text-sm mt-2">从左侧列表中点击选择一个 Agent</p>
          </div>
        )}
      </div>
    </div>
  );
}
