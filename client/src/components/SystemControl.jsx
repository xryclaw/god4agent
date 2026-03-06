import React, { useState, useEffect } from 'react';

export default function SystemControl() {
  const [openclawStatus, setOpenclawStatus] = useState(null);
  const [autostartStatus, setAutostartStatus] = useState(null);
  const [restarting, setRestarting] = useState(false);
  const [restartResult, setRestartResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const [openclawRes, autostartRes] = await Promise.all([
        fetch('/api/openclaw/status'),
        fetch('/api/autostart/status'),
      ]);

      if (openclawRes.ok) setOpenclawStatus(await openclawRes.json());
      if (autostartRes.ok) setAutostartStatus(await autostartRes.json());
    } catch (err) {
      console.error('Failed to fetch status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRestartOpenClaw = async () => {
    if (!confirm('确定要重启 OpenClaw 吗？这将中断所有正在运行的 Agent。')) return;

    setRestarting(true);
    setRestartResult(null);
    try {
      const res = await fetch('/api/openclaw/restart', { method: 'POST' });
      const data = await res.json();
      setRestartResult(data);
      if (data.success) {
        setTimeout(fetchStatus, 3000);
      }
    } catch (err) {
      setRestartResult({ success: false, error: err.message });
    } finally {
      setRestarting(false);
    }
  };

  const handleToggleAutostart = async () => {
    const enabling = !autostartStatus?.enabled;
    const endpoint = enabling ? '/api/autostart/enable' : '/api/autostart/disable';

    try {
      const res = await fetch(endpoint, { method: 'POST' });
      if (res.ok) {
        fetchStatus();
      }
    } catch (err) {
      console.error('Failed to toggle autostart:', err);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>系统控制</h1>
        <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
          管理 OpenClaw 和 God4Agent 系统设置
        </p>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: '#4b5563' }}>
          <div className="animate-spin mb-2">⟳</div>
          <p>加载中...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* OpenClaw Status Card */}
          <div
            className="rounded-xl p-6"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🦞</span>
                <div>
                  <h2 className="font-semibold" style={{ color: '#e2e8f0' }}>OpenClaw</h2>
                  <p className="text-xs" style={{ color: '#6b7280' }}>Agent 运行时环境</p>
                </div>
              </div>
              <span
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  background: openclawStatus?.running
                    ? 'rgba(74,222,128,0.1)'
                    : 'rgba(248,113,113,0.1)',
                  color: openclawStatus?.running ? '#4ade80' : '#f87171',
                  border: `1px solid ${
                    openclawStatus?.running
                      ? 'rgba(74,222,128,0.3)'
                      : 'rgba(248,113,113,0.3)'
                  }`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: openclawStatus?.running ? '#4ade80' : '#f87171' }}
                />
                {openclawStatus?.running ? '运行中' : '已停止'}
              </span>
            </div>

            {openclawStatus?.output && (
              <pre
                className="text-xs p-3 rounded mb-4 overflow-auto max-h-32 font-mono"
                style={{ background: '#0a0c14', color: '#6b7280' }}
              >
                {openclawStatus.output}
              </pre>
            )}

            <button
              onClick={handleRestartOpenClaw}
              disabled={restarting}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: restarting ? '#2a2d3a' : 'rgba(248,113,113,0.15)',
                color: restarting ? '#6b7280' : '#f87171',
                border: '1px solid rgba(248,113,113,0.3)',
                cursor: restarting ? 'not-allowed' : 'pointer',
              }}
            >
              {restarting ? '⏳ 重启中...' : '🔄 重启 OpenClaw'}
            </button>

            {restartResult && (
              <div
                className="mt-4 p-3 rounded-lg text-xs"
                style={{
                  background: restartResult.success
                    ? 'rgba(74,222,128,0.1)'
                    : 'rgba(248,113,113,0.1)',
                  color: restartResult.success ? '#4ade80' : '#f87171',
                  border: `1px solid ${
                    restartResult.success
                      ? 'rgba(74,222,128,0.3)'
                      : 'rgba(248,113,113,0.3)'
                  }`,
                }}
              >
                {restartResult.success ? '✅ 重启成功' : '❌ 重启失败'}
                {restartResult.output && (
                  <pre className="mt-2 whitespace-pre-wrap">{restartResult.output}</pre>
                )}
                {restartResult.error && <div className="mt-2">{restartResult.error}</div>}
              </div>
            )}
          </div>

          {/* Autostart Card */}
          <div
            className="rounded-xl p-6"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🚀</span>
                <div>
                  <h2 className="font-semibold" style={{ color: '#e2e8f0' }}>开机自启动</h2>
                  <p className="text-xs" style={{ color: '#6b7280' }}>登录时自动启动 God4Agent</p>
                </div>
              </div>
              <span
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  background: autostartStatus?.enabled
                    ? 'rgba(74,222,128,0.1)'
                    : 'rgba(107,114,128,0.1)',
                  color: autostartStatus?.enabled ? '#4ade80' : '#6b7280',
                  border: `1px solid ${
                    autostartStatus?.enabled
                      ? 'rgba(74,222,128,0.3)'
                      : 'rgba(107,114,128,0.3)'
                  }`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: autostartStatus?.enabled ? '#4ade80' : '#6b7280' }}
                />
                {autostartStatus?.enabled ? '已启用' : '未启用'}
              </span>
            </div>

            {autostartStatus?.plistPath && (
              <div
                className="text-xs p-3 rounded mb-4 font-mono"
                style={{ background: '#0a0c14', color: '#6b7280' }}
              >
                {autostartStatus.plistPath}
              </div>
            )}

            <button
              onClick={handleToggleAutostart}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: autostartStatus?.enabled
                  ? 'rgba(107,114,128,0.15)'
                  : 'rgba(74,222,128,0.15)',
                color: autostartStatus?.enabled ? '#6b7280' : '#4ade80',
                border: `1px solid ${
                  autostartStatus?.enabled
                    ? 'rgba(107,114,128,0.3)'
                    : 'rgba(74,222,128,0.3)'
                }`,
              }}
            >
              {autostartStatus?.enabled ? '⏸ 禁用自启动' : '▶️ 启用自启动'}
            </button>
          </div>

          {/* Quick Actions */}
          <div
            className="rounded-xl p-6"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <h2 className="font-semibold mb-4" style={{ color: '#e2e8f0' }}>快捷操作</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => window.open('http://localhost:3747', '_blank')}
                className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium"
                style={{
                  background: 'rgba(96,165,250,0.1)',
                  color: '#60a5fa',
                  border: '1px solid rgba(96,165,250,0.3)',
                }}
              >
                🌐 打开管理面板
              </button>
              <button
                onClick={() => window.open('file://' + autostartStatus?.plistPath?.replace('/com.god4agent.app.plist', '') || '~/.openclaw', '_blank')}
                className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium"
                style={{
                  background: 'rgba(99,102,241,0.1)',
                  color: '#818cf8',
                  border: '1px solid rgba(99,102,241,0.3)',
                }}
              >
                📁 打开配置目录
              </button>
            </div>
          </div>

          {/* System Info */}
          <div
            className="rounded-xl p-6"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <h2 className="font-semibold mb-4" style={{ color: '#e2e8f0' }}>系统信息</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: '#6b7280' }}>God4Agent 端口</span>
                <span style={{ color: '#e2e8f0' }}>3747</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: '#6b7280' }}>OpenClaw 目录</span>
                <span style={{ color: '#e2e8f0' }}>~/.openclaw</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: '#6b7280' }}>消息存储</span>
                <span style={{ color: '#e2e8f0' }}>~/.openclaw/god4agent/messages</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
