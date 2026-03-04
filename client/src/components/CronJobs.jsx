import React, { useState, useEffect } from 'react';

function Toggle({ enabled, onChange, disabled }) {
  return (
    <button
      onClick={onChange}
      disabled={disabled}
      className="relative inline-flex items-center rounded-full transition-colors flex-shrink-0"
      style={{
        width: 44,
        height: 24,
        background: enabled ? '#6366f1' : '#2a2d3a',
        cursor: disabled ? 'not-allowed' : 'pointer',
        border: 'none',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span
        className="absolute rounded-full transition-transform"
        style={{
          width: 18,
          height: 18,
          background: 'white',
          top: 3,
          left: enabled ? 23 : 3,
          transition: 'left 0.2s',
        }}
      />
    </button>
  );
}

function StatusBadge({ status }) {
  const styles = {
    ok: { bg: 'rgba(74,222,128,0.1)', color: '#4ade80', border: 'rgba(74,222,128,0.3)', label: 'OK' },
    success: { bg: 'rgba(74,222,128,0.1)', color: '#4ade80', border: 'rgba(74,222,128,0.3)', label: '成功' },
    error: { bg: 'rgba(248,113,113,0.1)', color: '#f87171', border: 'rgba(248,113,113,0.3)', label: '错误' },
    failed: { bg: 'rgba(248,113,113,0.1)', color: '#f87171', border: 'rgba(248,113,113,0.3)', label: '失败' },
    running: { bg: 'rgba(96,165,250,0.1)', color: '#60a5fa', border: 'rgba(96,165,250,0.3)', label: '运行中' },
    pending: { bg: 'rgba(250,204,21,0.1)', color: '#facc15', border: 'rgba(250,204,21,0.3)', label: '待运行' },
    timeout: { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: 'rgba(245,158,11,0.3)', label: '超时' },
  };
  const s = styles[status?.toLowerCase()] || styles.pending;
  return (
    <span
      className="inline-block px-2 py-0.5 rounded text-xs font-medium"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}
    >
      {s.label}
    </span>
  );
}

function formatInterval(job) {
  // Use scheduleText from backend if available
  if (job.scheduleText) return job.scheduleText;
  if (job.interval) return `${job.interval}`;
  if (job.schedule) return job.schedule;
  if (job.cron) return job.cron;
  if (job.intervalMs) return `${Math.round(job.intervalMs / 60000)}分钟`;
  return '—';
}

function formatTime(ts, job) {
  // Prefer lastRunAt from backend if available
  const timeToFormat = ts || job?.lastRunAt;
  if (!timeToFormat) return '从未';
  try {
    const d = new Date(timeToFormat);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return String(timeToFormat);
  }
}

export default function CronJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState({});

  const fetchJobs = async () => {
    try {
      const r = await fetch('/api/cron/jobs');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      setJobs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleToggle = async (job) => {
    const id = job.id || job.name;
    setToggling(t => ({ ...t, [id]: true }));
    try {
      const r = await fetch(`/api/cron/jobs/${encodeURIComponent(id)}/toggle`, { method: 'POST' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      await fetchJobs();
    } catch (err) {
      alert(`切换失败: ${err.message}`);
    } finally {
      setToggling(t => ({ ...t, [id]: false }));
    }
  };

  const enabledCount = jobs.filter(j => j.enabled !== false).length;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>Cron 任务</h1>
          <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
            共 {jobs.length} 个任务，{enabledCount} 个启用
          </p>
        </div>
        <button
          onClick={fetchJobs}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{
            background: 'rgba(99,102,241,0.15)',
            color: '#818cf8',
            border: '1px solid rgba(99,102,241,0.3)',
          }}
        >
          🔄 刷新
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: '总任务', value: jobs.length, icon: '⏰', color: '#818cf8' },
          { label: '已启用', value: enabledCount, icon: '✅', color: '#4ade80' },
          { label: '已禁用', value: jobs.length - enabledCount, icon: '⏸', color: '#6b7280' },
        ].map(stat => (
          <div
            key={stat.label}
            className="p-4 rounded-xl"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <div className="flex items-center gap-2 mb-1">
              <span>{stat.icon}</span>
              <span className="text-xs" style={{ color: '#4b5563' }}>{stat.label}</span>
            </div>
            <div className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {loading && jobs.length === 0 && (
        <div className="text-center py-16" style={{ color: '#4b5563' }}>
          <p>加载中...</p>
        </div>
      )}

      {error && (
        <div
          className="p-4 rounded-xl mb-4 text-sm"
          style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.2)' }}
        >
          ⚠️ {error}
        </div>
      )}

      {!loading && jobs.length === 0 && !error && (
        <div className="text-center py-16" style={{ color: '#4b5563' }}>
          <div className="text-4xl mb-3">⏰</div>
          <p>暂无 Cron 任务</p>
          <p className="text-xs mt-1">检查 ~/.openclaw/cron/jobs.json</p>
        </div>
      )}

      {jobs.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #2a2d3a' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#13151f', borderBottom: '1px solid #2a2d3a' }}>
                {['任务名', 'Agent', '间隔', '上次运行', '最后状态', '启用'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: '#4b5563' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((job, i) => {
                const id = job.id || job.name || String(i);
                const isEnabled = job.enabled !== false;
                return (
                  <tr
                    key={id}
                    style={{
                      background: i % 2 === 0 ? '#1a1d27' : '#1e2130',
                      borderBottom: '1px solid #2a2d3a',
                    }}
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: '#e2e8f0' }}>
                      {job.name || job.id || '未命名'}
                      {job.description && (
                        <div className="text-xs mt-0.5" style={{ color: '#4b5563' }}>
                          {job.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-0.5 rounded text-xs"
                        style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}
                      >
                        {job.agent || job.agentId || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: '#9ca3af' }}>
                      {formatInterval(job)}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: '#6b7280' }}>
                      {formatTime(job.lastRun || job.lastRunAt, job)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={job.lastStatus || job.status} />
                    </td>
                    <td className="px-4 py-3">
                      <Toggle
                        enabled={isEnabled}
                        disabled={toggling[id]}
                        onChange={() => handleToggle(job)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
