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
      const skillMdRes = await fetch(`/api/skills/${encodeURIComponent(skill.name)}/content`);
      if (skillMdRes.ok) {
        setSkillContent(await skillMdRes.json());
      }
      const filesRes = await fetch(`/api/skills/${encodeURIComponent(skill.name)}/files`);
      if (filesRes.ok) {
        setFiles(await filesRes.json());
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
        setSelectedFile(await res.json());
      }
    } catch (err) {
      console.error('Failed to load file:', err);
    }
  };

  if (!skill) return null;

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
                {Object.keys(frontmatter).length > 0 && (
                  <div
                    className="mb-6 p-4 rounded-lg"
                    style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
                  >
                    <h3 className="text-sm font-medium mb-3" style={{ color: '#818cf8' }}>元信息</h3>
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

            {selectedFile && (
              <div className="h-1/2 border-t flex flex-col" style={{ borderColor: '#2a2d3a' }}>
                <div className="px-4 py-2 border-b flex items-center justify-between" style={{ borderColor: '#2a2d3a' }}>
                  <span className="text-sm font-medium" style={{ color: '#e2e8f0' }}>{selectedFile.name}</span>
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
