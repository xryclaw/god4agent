import React, { useState, useEffect } from 'react';
import SkillDetail from './SkillDetail.jsx';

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

function SkillCard({ skill, onDelete, onClick }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    setDeleting(true);
    try {
      const r = await fetch(`/api/skills/${encodeURIComponent(skill.name)}`, { method: 'DELETE' });
      if (!r.ok) {
        const d = await r.json();
        throw new Error(d.error || `HTTP ${r.status}`);
      }
      onDelete(skill.name);
    } catch (err) {
      alert(`卸载失败: ${err.message}`);
      setDeleting(false);
    }
  };

  const sourceColors = {
    shared: { bg: 'rgba(96,165,250,0.1)', color: '#60a5fa', border: 'rgba(96,165,250,0.2)' },
    workspace: { bg: 'rgba(74,222,128,0.1)', color: '#4ade80', border: 'rgba(74,222,128,0.2)' },
  };
  const sc = sourceColors[skill.source] || sourceColors.shared;

  return (
    <div
      onClick={onClick}
      className="rounded-xl p-5 flex flex-col gap-3 transition-all cursor-pointer hover:border-accent"
      style={{
        background: '#1a1d27',
        border: '1px solid #2a2d3a',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl">🧩</span>
          <h3 className="font-semibold text-base truncate" style={{ color: '#e2e8f0' }}>
            {skill.name}
          </h3>
        </div>
        <span
          className="flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}
        >
          {skill.source === 'shared' ? '共享' : '工作区'}
        </span>
      </div>

      <p className="text-sm leading-relaxed flex-1" style={{ color: '#6b7280' }}>
        {skill.description || (
          <span className="italic" style={{ color: '#4b5563' }}>
            {skill.hasSkillMd ? '无描述' : '无 SKILL.md'}
          </span>
        )}
      </p>

      <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid #2a2d3a' }}>
        <span className="text-xs font-mono truncate" style={{ color: '#4b5563', maxWidth: 160 }}>
          {skill.path?.split('/').slice(-3).join('/')}
        </span>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-all"
          style={{
            background: confirming ? 'rgba(248,113,113,0.2)' : 'transparent',
            color: confirming ? '#f87171' : '#4b5563',
            border: `1px solid ${confirming ? 'rgba(248,113,113,0.3)' : '#2a2d3a'}`,
            cursor: deleting ? 'not-allowed' : 'pointer',
          }}
        >
          {deleting ? '卸载中...' : confirming ? '确认卸载?' : '🗑 卸载'}
        </button>
      </div>
    </div>
  );
}

export default function SkillManager() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  // Install panel state
  const [installExpanded, setInstallExpanded] = useState(false);
  const [installQuery, setInstallQuery] = useState('');
  const [installResults, setInstallResults] = useState([]);
  const [installSearching, setInstallSearching] = useState(false);
  const [installingName, setInstallingName] = useState(null);
  const [installOutput, setInstallOutput] = useState('');

  const fetchSkills = async () => {
    try {
      const r = await fetch('/api/skills');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      setSkills(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  const handleDelete = (name) => {
    setSkills(s => s.filter(sk => sk.name !== name));
  };
  const [selectedSkill, setSelectedSkill] = useState(null);

  // Parse clawhub search output into skill list
  const parseSearchOutput = (output) => {
    const lines = output.split('\n').filter(l => l.trim());
    const results = [];
    let current = null;

    for (const line of lines) {
      // Match pattern like "skill-name    Description text..."
      const match = line.match(/^(\S+)\s{2,}(.+)$/);
      if (match) {
        if (current) results.push(current);
        current = { name: match[1].trim(), description: match[2].trim() };
      } else if (current && line.startsWith(' ')) {
        current.description += ' ' + line.trim();
      } else if (!line.includes('─') && !line.includes('NAME') && !line.includes('No skills found')) {
        // Try simple word match as skill name
        const name = line.trim();
        if (name && !name.includes(' ')) {
          results.push({ name, description: '' });
        }
      }
    }
    if (current) results.push(current);
    return results;
  };

  const handleSearchSkills = async () => {
    if (!installQuery.trim()) return;
    setInstallSearching(true);
    setInstallResults([]);
    setInstallOutput('');
    try {
      const r = await fetch(`/api/skills/search?q=${encodeURIComponent(installQuery)}`);
      const data = await r.json();
      const parsed = parseSearchOutput(data.output || '');
      setInstallResults(parsed);
      if (parsed.length === 0) {
        setInstallOutput(data.output || '没有找到匹配的技能');
      }
    } catch (err) {
      setInstallOutput(`搜索失败: ${err.message}`);
    } finally {
      setInstallSearching(false);
    }
  };

  const handleInstall = async (name) => {
    setInstallingName(name);
    setInstallOutput(`正在安装 ${name}...`);
    try {
      const r = await fetch('/api/skills/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await r.json();
      if (data.success) {
        setInstallOutput(`✅ ${name} 安装成功\n${data.output || ''}`);
        // Refresh skills list
        await fetchSkills();
      } else {
        setInstallOutput(`❌ ${name} 安装失败\n${data.output || ''}\n${data.error || ''}`);
      }
    } catch (err) {
      setInstallOutput(`❌ 安装出错: ${err.message}`);
    } finally {
      setInstallingName(null);
    }
  };

  const filtered = skills.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.description || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || s.source === filter;
    return matchSearch && matchFilter;
  });

  const sharedCount = skills.filter(s => s.source === 'shared').length;
  const workspaceCount = skills.filter(s => s.source === 'workspace').length;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>技能管理</h1>
          <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
            共 {skills.length} 个技能（共享 {sharedCount}，工作区 {workspaceCount}）
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setInstallExpanded(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
            style={{
              background: installExpanded ? 'rgba(74,222,128,0.15)' : 'rgba(74,222,128,0.1)',
              color: '#4ade80',
              border: '1px solid rgba(74,222,128,0.3)',
            }}
          >
            {installExpanded ? '✕ 关闭' : '➕ 安装新技能'}
          </button>
          <button
            onClick={fetchSkills}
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
      </div>

      {/* Install Panel */}
      {installExpanded && (
        <div
          className="mb-6 p-4 rounded-xl"
          style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
        >
          <h3 className="text-sm font-medium mb-3" style={{ color: '#e2e8f0' }}>🔍 搜索并安装技能</h3>
          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1"
              style={{ background: '#13151f', border: '1px solid #2a2d3a' }}
            >
              <span style={{ color: '#4b5563' }}>🔍</span>
              <input
                type="text"
                value={installQuery}
                onChange={e => setInstallQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearchSkills()}
                placeholder="输入关键词搜索技能..."
                className="bg-transparent outline-none text-sm w-full"
                style={{ color: '#e2e8f0' }}
              />
            </div>
            <button
              onClick={handleSearchSkills}
              disabled={installSearching || !installQuery.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{
                background: installSearching ? '#2a2d3a' : 'rgba(99,102,241,0.2)',
                color: installSearching ? '#6b7280' : '#818cf8',
                border: '1px solid rgba(99,102,241,0.3)',
                cursor: installSearching ? 'not-allowed' : 'pointer',
              }}
            >
              {installSearching ? '搜索中...' : '搜索'}
            </button>
          </div>

          {/* Search Results */}
          {installResults.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-auto">
              {installResults.map((skill, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg"
                  style={{ background: '#13151f', border: '1px solid #2a2d3a' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm" style={{ color: '#e2e8f0' }}>{skill.name}</div>
                    {skill.description && (
                      <div className="text-xs mt-0.5 truncate" style={{ color: '#6b7280' }}>
                        {skill.description}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleInstall(skill.name)}
                    disabled={installingName === skill.name}
                    className="ml-3 px-3 py-1.5 rounded text-xs font-medium flex-shrink-0"
                    style={{
                      background: installingName === skill.name ? '#2a2d3a' : 'rgba(74,222,128,0.15)',
                      color: installingName === skill.name ? '#6b7280' : '#4ade80',
                      border: `1px solid ${installingName === skill.name ? '#2a2d3a' : 'rgba(74,222,128,0.3)'}`,
                      cursor: installingName === skill.name ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {installingName === skill.name ? '安装中...' : '安装'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Install Output */}
          {installOutput && (
            <div
              className="mt-3 p-3 rounded-lg text-xs font-mono whitespace-pre-wrap max-h-40 overflow-auto"
              style={{ background: '#0a0c14', color: '#9ca3af', border: '1px solid #2a2d3a' }}
            >
              {installOutput}
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: '总技能', value: skills.length, icon: '🧩', color: '#818cf8' },
          { label: '共享', value: sharedCount, icon: '🌐', color: '#60a5fa' },
          { label: '工作区', value: workspaceCount, icon: '📁', color: '#4ade80' },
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

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1"
          style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
        >
          <span style={{ color: '#4b5563' }}>🔍</span>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="搜索技能..."
            className="bg-transparent outline-none text-sm w-full"
            style={{ color: '#e2e8f0' }}
          />
        </div>
        <div className="flex gap-2">
          {[
            { id: 'all', label: '全部' },
            { id: 'shared', label: '共享' },
            { id: 'workspace', label: '工作区' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="px-3 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: filter === f.id ? 'rgba(99,102,241,0.15)' : '#1a1d27',
                color: filter === f.id ? '#818cf8' : '#6b7280',
                border: `1px solid ${filter === f.id ? 'rgba(99,102,241,0.3)' : '#2a2d3a'}`,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading && (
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

      {!loading && filtered.length === 0 && !error && (
        <div className="text-center py-16" style={{ color: '#4b5563' }}>
          <div className="text-4xl mb-3">🧩</div>
          <p>{search ? '未找到匹配的技能' : '暂无已安装技能'}</p>
        </div>
      )}

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
        {filtered.map(skill => (
          <SkillCard
            key={`${skill.source}-${skill.name}`}
            skill={skill}
            onDelete={handleDelete}
            onClick={() => setSelectedSkill(skill)}
          />
        ))}
      </div>

      {selectedSkill && (
        <SkillDetail skill={selectedSkill} onClose={() => setSelectedSkill(null)} />
      )}
    </div>
  );
}
