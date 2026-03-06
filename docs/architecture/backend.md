# 后端架构

## API 设计原则

- RESTful 风格
- 统一响应格式: `{ success, data, error }`
- 敏感信息脱敏 (sanitizeConfig)

## 核心模块

### 文件操作
- `safeReadJSON()` - 安全读取JSON
- `safeReadFile()` - 安全读取文件
- 路径验证防止目录遍历

### Agent 管理
- 从 `~/.openclaw/openclaw.json` 读取配置
- 扫描 `~/.openclaw/agents/` 目录
- 计算 session 数量判断状态
