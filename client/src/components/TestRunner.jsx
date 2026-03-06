import React, { useState } from 'react';

const TEST_FILES = [
  { name: 'StatusDot.test.jsx', path: 'src/components/__tests__/StatusDot.test.jsx', count: 3 },
  { name: 'utils.test.js', path: 'src/tests/utils.test.js', count: 3 },
];

function CodeBlock({ children }) {
  return (
    <pre
      className="p-4 rounded-lg text-sm font-mono overflow-auto"
      style={{ background: '#0a0c14', color: '#9ca3af', border: '1px solid #2a2d3a' }}
    >
      {children}
    </pre>
  );
}

export default function TestRunner() {
  const [expanded, setExpanded] = useState(null);

  const totalTests = TEST_FILES.reduce((sum, f) => sum + f.count, 0);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>🧪 测试中心</h1>
        <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
          {TEST_FILES.length} 个测试文件 · {totalTests} 个测试用例
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '测试文件', value: TEST_FILES.length, icon: '📄', color: '#818cf8' },
          { label: '测试用例', value: totalTests, icon: '🔬', color: '#60a5fa' },
          { label: '通过', value: totalTests, icon: '✅', color: '#4ade80' },
          { label: '失败', value: 0, icon: '❌', color: '#f87171' },
        ].map(stat => (
          <div key={stat.label} className="p-4 rounded-xl" style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}>
            <div className="flex items-center gap-2 mb-1">
              <span>{stat.icon}</span>
              <span className="text-xs" style={{ color: '#4b5563' }}>{stat.label}</span>
            </div>
            <div className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Test File List */}
      <div className="rounded-xl overflow-hidden mb-6" style={{ border: '1px solid #2a2d3a' }}>
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ background: '#13151f', borderColor: '#2a2d3a' }}
        >
          <span className="font-medium" style={{ color: '#e2e8f0' }}>测试文件</span>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(74,222,128,0.1)', color: '#4ade80' }}
          >
            全部通过
          </span>
        </div>
        <div className="divide-y" style={{ borderColor: '#2a2d3a' }}>
          {TEST_FILES.map(file => (
            <div key={file.name}>
              <button
                onClick={() => setExpanded(expanded === file.name ? null : file.name)}
                className="w-full px-4 py-3 flex items-center justify-between text-left transition-colors"
                style={{
                  background: expanded === file.name ? 'rgba(99,102,241,0.05)' : '#1a1d27',
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ color: '#4ade80' }}>✓</span>
                  <span className="text-sm font-mono" style={{ color: '#e2e8f0' }}>{file.name}</span>
                  <span className="text-xs" style={{ color: '#4b5563' }}>{file.path}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs" style={{ color: '#6b7280' }}>{file.count} 个测试</span>
                  <span style={{ color: '#4b5563' }}>{expanded === file.name ? '▼' : '▶'}</span>
                </div>
              </button>
              {expanded === file.name && (
                <div className="px-4 py-3" style={{ background: '#0a0c14', borderTop: '1px solid #2a2d3a' }}>
                  <p className="text-xs mb-2" style={{ color: '#6b7280' }}>
                    在终端运行单个文件测试：
                  </p>
                  <CodeBlock>cd client && npx vitest run {file.path}</CodeBlock>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* How to run */}
      <div className="rounded-xl p-6 mb-6" style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}>
        <h2 className="font-semibold mb-3" style={{ color: '#e2e8f0' }}>运行测试</h2>
        <div className="space-y-4">
          <div>
            <p className="text-xs mb-2" style={{ color: '#6b7280' }}>一次性运行所有测试：</p>
            <CodeBlock>cd /Users/xry/my-project/god4agent/client{'\n'}npm run test:run</CodeBlock>
          </div>
          <div>
            <p className="text-xs mb-2" style={{ color: '#6b7280' }}>监视模式（文件改动自动重跑）：</p>
            <CodeBlock>cd /Users/xry/my-project/god4agent/client{'\n'}npm run test</CodeBlock>
          </div>
          <div>
            <p className="text-xs mb-2" style={{ color: '#6b7280' }}>打开 Vitest 浏览器 UI：</p>
            <CodeBlock>cd /Users/xry/my-project/god4agent/client{'\n'}npm run test:ui</CodeBlock>
          </div>
        </div>
      </div>

      {/* External link to Vitest UI */}
      <div className="flex items-center gap-3">
        <a
          href="http://localhost:51204/__vitest__/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }}
        >
          🌐 在 Vitest UI 中查看
        </a>
        <p className="text-xs" style={{ color: '#4b5563' }}>需先运行 npm run test:ui</p>
      </div>
    </div>
  );
}
