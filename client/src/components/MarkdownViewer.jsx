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
