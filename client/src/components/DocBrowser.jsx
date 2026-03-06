import React, { useState, useEffect } from 'react';
import MarkdownViewer from './MarkdownViewer.jsx';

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
      const response = await fetch(`/docs/${file}`);
      if (response.ok) {
        setContent(await response.text());
      } else {
        setContent(`# 文档加载失败\n\n无法加载: \`${file}\`\n\n请确保文档文件存在。`);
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
        <div className="p-4 border-b" style={{ borderColor: '#2a2d3a' }}>
          <h1 className="font-bold text-lg" style={{ color: '#e2e8f0' }}>📚 文档</h1>
        </div>

        <div className="p-3 border-b" style={{ borderColor: '#2a2d3a' }}>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-lg"
            style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
          >
            <span style={{ color: '#4b5563' }}>🔍</span>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索文档..."
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: '#e2e8f0' }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-2">
          {filteredStructure.map(section => (
            <div key={section.title} className="mb-4">
              <h3
                className="text-xs font-medium uppercase tracking-wider px-3 py-2"
                style={{ color: '#4b5563' }}
              >
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.items.map(item => (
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
            <div className="animate-spin mb-2 text-2xl">⟳</div>
            <p>加载中...</p>
          </div>
        ) : (
          <MarkdownViewer content={content} />
        )}
      </div>
    </div>
  );
}
