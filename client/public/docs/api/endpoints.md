# API 端点参考

## Agents

### GET /api/agents
获取所有 Agent 列表

**响应示例：**
```json
[
  {
    "id": "chaoneng",
    "name": "超能力",
    "model": "claude-sonnet-4-6",
    "status": "active",
    "sessionCount": 3
  }
]
```

### POST /api/agents/:id/restart
重启指定 Agent 的 Gateway

## Messages

### POST /api/messages/broadcast
发送广播消息

**请求体：**
```json
{
  "from": "agent-id",
  "content": "消息内容",
  "priority": "normal"
}
```
