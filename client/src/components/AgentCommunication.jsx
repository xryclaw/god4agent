import React, { useState, useEffect, useRef } from 'react';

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

// Message bubble component
function MessageBubble({ message, currentAgent, onMarkRead }) {
  const isFromMe = message.from === currentAgent;
  const isBroadcast = message.type === 'broadcast';

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      className={`mb-3 ${isFromMe ? 'text-right' : 'text-left'}`}
    >
      <div
        className="inline-block max-w-[80%] px-4 py-2 rounded-lg text-left"
        style={{
          background: isBroadcast
            ? 'rgba(250,204,21,0.1)'
            : isFromMe
            ? 'rgba(99,102,241,0.2)'
            : '#1a1d27',
          border: `1px solid ${
            isBroadcast
              ? 'rgba(250,204,21,0.3)'
              : isFromMe
              ? 'rgba(99,102,241,0.3)'
              : '#2a2d3a'
          }`,
        }}
      >
        <div className="flex items-center gap-2 mb-1">
          {isBroadcast && (
            <span style={{ color: '#facc15', fontSize: 12 }}>📢 广播</span>
          )}
          <span className="text-xs font-medium" style={{ color: isFromMe ? '#818cf8' : '#9ca3af' }}>
            {isFromMe ? '我' : message.from}
          </span>
          <span className="text-xs" style={{ color: '#4b5563' }}>
            {formatTime(message.timestamp)}
          </span>
          {message.priority === 'high' && (
            <span style={{ color: '#f87171', fontSize: 10 }}>⚠️ 紧急</span>
          )}
        </div>
        <p className="text-sm" style={{ color: '#e2e8f0', whiteSpace: 'pre-wrap' }}>
          {message.content}
        </p>
        {isBroadcast && message.readBy && (
          <div className="mt-2 text-xs" style={{ color: '#4b5563' }}>
            已读: {message.readBy.length} 人
          </div>
        )}
        {!isBroadcast && !message.read && !isFromMe && (
          <button
            onClick={() => onMarkRead(message.id)}
            className="mt-2 text-xs px-2 py-1 rounded"
            style={{ background: 'rgba(74,222,128,0.1)', color: '#4ade80' }}
          >
            标记已读
          </button>
        )}
      </div>
    </div>
  );
}

// Agent selector
function AgentSelector({ agents, selected, onSelect, exclude }) {
  return (
    <div className="space-y-1 max-h-40 overflow-auto">
      {agents
        .filter(a => a.id !== exclude)
        .map(agent => (
          <div
            key={agent.id}
            onClick={() => onSelect(agent.id)}
            className="flex items-center gap-2 p-2 rounded cursor-pointer transition-all"
            style={{
              background: selected === agent.id ? 'rgba(99,102,241,0.15)' : 'transparent',
              border: selected === agent.id ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
            }}
          >
            <StatusDot status={agent.status} />
            <span className="text-sm" style={{ color: selected === agent.id ? '#818cf8' : '#e2e8f0' }}>
              {agent.name || agent.id}
            </span>
          </div>
        ))}
    </div>
  );
}

// Relations graph visualization
function RelationsGraph({ relations, agents }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !relations) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 60;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    const nodeCount = relations.nodes?.length || 0;
    if (nodeCount === 0) {
      ctx.fillStyle = '#4b5563';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无关系数据', centerX, centerY);
      return;
    }

    // Calculate node positions
    const nodePositions = {};
    relations.nodes.forEach((node, i) => {
      const angle = (i / nodeCount) * 2 * Math.PI - Math.PI / 2;
      nodePositions[node.id] = {
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
        ...node
      };
    });

    // Draw edges
    relations.edges?.forEach(edge => {
      const from = nodePositions[edge.source];
      const to = nodePositions[edge.target];
      if (from && to) {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = edge.type === 'collaborator' ? '#4ade80' :
                          edge.type === 'manager' ? '#818cf8' :
                          edge.type === 'subordinate' ? '#f87171' : '#2a2d3a';
        ctx.lineWidth = Math.min(edge.interactions / 5 + 1, 4);
        ctx.stroke();

        // Draw interaction count
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        ctx.fillStyle = '#0f1117';
        ctx.fillRect(midX - 10, midY - 8, 20, 16);
        ctx.fillStyle = '#6b7280';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(edge.interactions.toString(), midX, midY + 3);
      }
    });

    // Draw nodes
    Object.values(nodePositions).forEach(node => {
      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, 20, 0, 2 * Math.PI);
      ctx.fillStyle = '#1a1d27';
      ctx.fill();
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Node label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.id.slice(0, 8), node.x, node.y + 4);
    });
  }, [relations]);

  return (
    <div className="relative w-full h-64">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ background: '#0a0c14', borderRadius: 8 }}
      />
      <div className="absolute bottom-2 left-2 flex gap-3 text-xs" style={{ color: '#6b7280' }}>
        <span><span style={{ color: '#4ade80' }}>●</span> 协作者</span>
        <span><span style={{ color: '#818cf8' }}>●</span> 管理者</span>
        <span><span style={{ color: '#f87171' }}>●</span> 下属</span>
      </div>
    </div>
  );
}

export default function AgentCommunication() {
  const [agents, setAgents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [relations, setRelations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentAgent, setCurrentAgent] = useState('');
  const [activeTab, setActiveTab] = useState('chat'); // chat, relations

  // Message input state
  const [messageType, setMessageType] = useState('broadcast'); // broadcast, direct
  const [targetAgent, setTargetAgent] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [priority, setPriority] = useState('normal');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const fetchData = async () => {
    try {
      const [agentsRes, messagesRes, relationsRes] = await Promise.all([
        fetch('/api/agents'),
        fetch('/api/messages?limit=50'),
        fetch('/api/relations'),
      ]);

      if (agentsRes.ok) setAgents(await agentsRes.json());
      if (messagesRes.ok) setMessages(await messagesRes.json());
      if (relationsRes.ok) setRelations(await relationsRes.json());
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!currentAgent || !messageContent.trim()) return;

    setSending(true);
    try {
      const endpoint = messageType === 'broadcast' ? '/api/messages/broadcast' : '/api/messages/direct';
      const body = messageType === 'broadcast'
        ? { from: currentAgent, content: messageContent, priority }
        : { from: currentAgent, to: targetAgent, content: messageContent };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setMessageContent('');
        fetchData();
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (messageId) => {
    try {
      await fetch(`/api/messages/${messageId}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: currentAgent }),
      });
      fetchData();
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-6 pb-4 flex-shrink-0 border-b" style={{ borderColor: '#2a2d3a' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#e2e8f0' }}>Agent 通信</h1>
            <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
              {messages.length} 条消息 · {agents.length} 个 Agent
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('chat')}
              className="px-3 py-2 rounded-lg text-sm font-medium"
              style={{
                background: activeTab === 'chat' ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: activeTab === 'chat' ? '#818cf8' : '#6b7280',
                border: `1px solid ${activeTab === 'chat' ? 'rgba(99,102,241,0.3)' : '#2a2d3a'}`,
              }}
            >
              💬 消息
            </button>
            <button
              onClick={() => setActiveTab('relations')}
              className="px-3 py-2 rounded-lg text-sm font-medium"
              style={{
                background: activeTab === 'relations' ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: activeTab === 'relations' ? '#818cf8' : '#6b7280',
                border: `1px solid ${activeTab === 'relations' ? 'rgba(99,102,241,0.3)' : '#2a2d3a'}`,
              }}
            >
              🕸️ 关系图
            </button>
          </div>
        </div>

        {/* Current Agent Selector */}
        <div className="flex items-center gap-3">
          <span className="text-sm" style={{ color: '#6b7280' }}>当前身份:</span>
          <select
            value={currentAgent}
            onChange={(e) => setCurrentAgent(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm"
            style={{
              background: '#1a1d27',
              color: '#e2e8f0',
              border: '1px solid #2a2d3a',
              outline: 'none',
            }}
          >
            <option value="">选择 Agent...</option>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>{agent.name || agent.id}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'chat' ? (
        <div className="flex flex-1 overflow-hidden">
          {/* Messages area */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-auto p-4">
              {loading ? (
                <div className="text-center py-8" style={{ color: '#4b5563' }}>
                  <div className="animate-spin mb-2">⟳</div>
                  <p className="text-sm">加载中...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8" style={{ color: '#4b5563' }}>
                  <div className="text-4xl mb-3">💬</div>
                  <p>暂无消息</p>
                </div>
              ) : (
                <>
                  {messages.map(msg => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      currentAgent={currentAgent}
                      onMarkRead={handleMarkRead}
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Message input */}
            {currentAgent && (
              <div className="p-4 border-t" style={{ borderColor: '#2a2d3a', background: '#13151f' }}>
                <div className="flex items-center gap-2 mb-3">
                  <button
                    onClick={() => setMessageType('broadcast')}
                    className="px-3 py-1 rounded text-xs"
                    style={{
                      background: messageType === 'broadcast' ? 'rgba(250,204,21,0.15)' : '#1a1d27',
                      color: messageType === 'broadcast' ? '#facc15' : '#6b7280',
                      border: `1px solid ${messageType === 'broadcast' ? 'rgba(250,204,21,0.3)' : '#2a2d3a'}`,
                    }}
                  >
                    📢 广播
                  </button>
                  <button
                    onClick={() => setMessageType('direct')}
                    className="px-3 py-1 rounded text-xs"
                    style={{
                      background: messageType === 'direct' ? 'rgba(99,102,241,0.15)' : '#1a1d27',
                      color: messageType === 'direct' ? '#818cf8' : '#6b7280',
                      border: `1px solid ${messageType === 'direct' ? 'rgba(99,102,241,0.3)' : '#2a2d3a'}`,
                    }}
                  >
                    💬 私信
                  </button>
                  {messageType === 'broadcast' && (
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="px-2 py-1 rounded text-xs ml-auto"
                      style={{
                        background: '#1a1d27',
                        color: '#9ca3af',
                        border: '1px solid #2a2d3a',
                        outline: 'none',
                      }}
                    >
                      <option value="normal">普通</option>
                      <option value="high">紧急</option>
                    </select>
                  )}
                </div>

                {messageType === 'direct' && (
                  <div className="mb-3">
                    <AgentSelector
                      agents={agents}
                      selected={targetAgent}
                      onSelect={setTargetAgent}
                      exclude={currentAgent}
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <textarea
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    placeholder={messageType === 'broadcast' ? '发送广播消息...' : '发送私信...'}
                    className="flex-1 px-3 py-2 rounded-lg text-sm resize-none"
                    style={{
                      background: '#1a1d27',
                      color: '#e2e8f0',
                      border: '1px solid #2a2d3a',
                      outline: 'none',
                      minHeight: 60,
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.metaKey) {
                        handleSendMessage();
                      }
                    }}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || !messageContent.trim() || (messageType === 'direct' && !targetAgent)}
                    className="px-4 py-2 rounded-lg text-sm font-medium"
                    style={{
                      background: sending ? '#2a2d3a' : 'rgba(99,102,241,0.2)',
                      color: sending ? '#6b7280' : '#818cf8',
                      border: '1px solid rgba(99,102,241,0.3)',
                      cursor: sending ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {sending ? '发送中...' : '发送'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-4">
          <RelationsGraph relations={relations} agents={agents} />

          {/* Relations list */}
          <div className="mt-4">
            <h3 className="text-sm font-medium mb-3" style={{ color: '#e2e8f0' }}>关系详情</h3>
            {relations?.edges?.length === 0 ? (
              <p className="text-sm" style={{ color: '#4b5563' }}>暂无关系数据</p>
            ) : (
              <div className="space-y-2">
                {relations?.edges?.map((edge, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-lg"
                    style={{ background: '#1a1d27', border: '1px solid #2a2d3a' }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium" style={{ color: '#818cf8' }}>{edge.source}</span>
                      <span style={{ color: '#4b5563' }}>→</span>
                      <span className="text-sm font-medium" style={{ color: '#818cf8' }}>{edge.target}</span>
                      <span
                        className="text-xs px-2 py-0.5 rounded"
                        style={{
                          background: edge.type === 'collaborator' ? 'rgba(74,222,128,0.1)' :
                                     edge.type === 'manager' ? 'rgba(99,102,241,0.1)' :
                                     'rgba(248,113,113,0.1)',
                          color: edge.type === 'collaborator' ? '#4ade80' :
                                 edge.type === 'manager' ? '#818cf8' :
                                 '#f87171',
                        }}
                      >
                        {edge.type === 'collaborator' ? '协作者' :
                         edge.type === 'manager' ? '管理者' :
                         edge.type === 'subordinate' ? '下属' : '同事'}
                      </span>
                    </div>
                    <div className="text-xs" style={{ color: '#6b7280' }}>
                      {edge.interactions} 次交互
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
