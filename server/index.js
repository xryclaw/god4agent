const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const fs = require('fs');
const { execSync, exec } = require('child_process');

const app = express();
const PORT = 3747;
const OPENCLAW_DIR = path.join(os.homedir(), '.openclaw');
const AGENTS_DIR = path.join(OPENCLAW_DIR, 'agents');
const CRON_JOBS_FILE = path.join(OPENCLAW_DIR, 'cron', 'jobs.json');
const CONFIG_FILE = path.join(OPENCLAW_DIR, 'openclaw.json');
const SKILLS_DIR = path.join(OPENCLAW_DIR, 'skills');
const WORKSPACE_SKILLS_DIR = path.join(OPENCLAW_DIR, 'workspace', 'skills');

// Agent Communication Storage
const MESSAGES_DIR = path.join(OPENCLAW_DIR, 'god4agent', 'messages');
const RELATIONS_FILE = path.join(OPENCLAW_DIR, 'god4agent', 'relations.json');

// Ensure directories exist
if (!fs.existsSync(MESSAGES_DIR)) {
  fs.mkdirSync(MESSAGES_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());

// ─── Helpers ───────────────────────────────────────────────────────────────

function safeReadJSON(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function safeReadFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function sanitizeConfig(config) {
  if (!config) return config;
  const sensitive = ['apiKey', 'api_key', 'token', 'secret', 'password', 'key'];
  const sanitized = JSON.parse(JSON.stringify(config));
  function redact(obj) {
    if (typeof obj !== 'object' || obj === null) return;
    for (const k of Object.keys(obj)) {
      if (sensitive.some(s => k.toLowerCase().includes(s))) {
        obj[k] = '***REDACTED***';
      } else {
        redact(obj[k]);
      }
    }
  }
  redact(sanitized);
  return sanitized;
}

// ─── Helpers for File Reading ─────────────────────────────────────────────

function extractSkillDescription(raw) {
  if (!raw) return '';
  // Check for YAML frontmatter
  if (raw.startsWith('---')) {
    const endIdx = raw.indexOf('---', 3);
    if (endIdx > 0) {
      // Extract description from frontmatter
      const frontmatter = raw.slice(3, endIdx);
      const descMatch = frontmatter.match(/description:\s*["']?(.+?)["']?\s*(\n|$)/);
      if (descMatch) return descMatch[1].trim().slice(0, 200);
      // Fallback: take body after frontmatter
      const body = raw.slice(endIdx + 3).trim();
      const bodyLines = body.split('\n').filter(l => l.trim() && !l.startsWith('#'));
      return bodyLines.slice(0, 2).join(' ').slice(0, 200);
    }
  }
  // No frontmatter, take non-heading lines
  const lines = raw.split('\n').filter(l => l.trim() && !l.startsWith('#'));
  return lines.slice(0, 2).join(' ').slice(0, 200);
}

// ─── Agents ────────────────────────────────────────────────────────────────

// GET /api/agents
app.get('/api/agents', (req, res) => {
  try {
    // Read agent list from main config (agents.list)
    const mainConfig = safeReadJSON(CONFIG_FILE) || {};
    const agentList = (mainConfig.agents && mainConfig.agents.list) || [];
    const defaults = (mainConfig.agents && mainConfig.agents.defaults) || {};
    const defaultModel = defaults.model && defaults.model.primary ? defaults.model.primary : 'unknown';

    // Build a map from config
    const configMap = {};
    for (const a of agentList) {
      configMap[a.id] = a;
    }

    // Also scan agents dir for any agents not in list
    let dirAgentIds = [];
    if (fs.existsSync(AGENTS_DIR)) {
      dirAgentIds = fs.readdirSync(AGENTS_DIR, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name);
    }

    const allIds = [...new Set([...Object.keys(configMap), ...dirAgentIds])];

    const agents = allIds.map(id => {
      const agentConf = configMap[id] || {};
      const agentDir = path.join(AGENTS_DIR, id);
      const sessionsDir = path.join(agentDir, 'sessions');

      // Session count
      let sessionCount = 0;
      if (fs.existsSync(sessionsDir)) {
        try { sessionCount = fs.readdirSync(sessionsDir).length; } catch {}
      }

      // Model: agent-specific or default
      let model = defaultModel;
      if (agentConf.model && typeof agentConf.model === 'string') {
        model = agentConf.model;
      } else if (agentConf.model && agentConf.model.primary) {
        model = agentConf.model.primary;
      }

      // Workspace
      const workspace = agentConf.workspace || agentConf.agentDir || agentDir;

      return {
        id,
        name: agentConf.name || id,
        model,
        workspace,
        sessionCount,
        status: sessionCount > 0 ? 'active' : 'idle',
        config: sanitizeConfig(agentConf),
      };
    });

    res.json(agents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agents/:id
app.get('/api/agents/:id', (req, res) => {
  try {
    const agentDir = path.join(AGENTS_DIR, req.params.id);
    if (!fs.existsSync(agentDir)) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    const configFile = path.join(agentDir, 'agent.json');
    const config = safeReadJSON(configFile) || {};

    // Read workspace files
    const workspaceDir = path.join(agentDir, 'workspace');
    let workspaceFiles = [];
    if (fs.existsSync(workspaceDir)) {
      try {
        workspaceFiles = fs.readdirSync(workspaceDir)
          .filter(f => f.endsWith('.md') || f.endsWith('.json'))
          .slice(0, 20);
      } catch {}
    }

    res.json({
      id: req.params.id,
      config: sanitizeConfig(config),
      workspaceDir: fs.existsSync(workspaceDir) ? workspaceDir : agentDir,
      workspaceFiles,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agents/:id/files - List workspace files
app.get('/api/agents/:id/files', (req, res) => {
  try {
    const mainConfig = safeReadJSON(CONFIG_FILE) || {};
    const agentList = (mainConfig.agents && mainConfig.agents.list) || [];
    const agentConf = agentList.find(a => a.id === req.params.id);

    if (!agentConf) {
      return res.status(404).json({ error: 'Agent not found in config' });
    }

    const workspaceDir = agentConf.workspace || path.join(AGENTS_DIR, req.params.id, 'workspace');
    if (!fs.existsSync(workspaceDir)) {
      return res.json([]);
    }

    const files = [];
    function scanDir(dir, baseDir) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          // Recursively scan subdirectories
          scanDir(fullPath, baseDir);
        } else if (entry.name.endsWith('.md') || entry.name.endsWith('.json')) {
          const stat = fs.statSync(fullPath);
          files.push({
            name: entry.name,
            path: fullPath,
            relPath: fullPath.replace(baseDir + '/', ''),
            size: stat.size,
            modified: stat.mtime.toISOString(),
          });
        }
      }
    }

    scanDir(workspaceDir, workspaceDir);

    // Sort by priority: key files first, then by modified time
    const priorityFiles = ['SOUL.md', 'AGENTS.md', 'MEMORY.md', 'USER.md', 'IDENTITY.md', 'TOOLS.md'];
    files.sort((a, b) => {
      const aPriority = priorityFiles.indexOf(a.name);
      const bPriority = priorityFiles.indexOf(b.name);
      if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
      if (aPriority !== -1) return -1;
      if (bPriority !== -1) return 1;
      return new Date(b.modified) - new Date(a.modified);
    });

    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agents/:id/file - Read file content
app.get('/api/agents/:id/file', (req, res) => {
  try {
    const filePath = req.query.path;
    if (!filePath) {
      return res.status(400).json({ error: 'path parameter required' });
    }

    const mainConfig = safeReadJSON(CONFIG_FILE) || {};
    const agentList = (mainConfig.agents && mainConfig.agents.list) || [];
    const agentConf = agentList.find(a => a.id === req.params.id);

    if (!agentConf) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const workspaceDir = agentConf.workspace || path.join(AGENTS_DIR, req.params.id, 'workspace');

    // Security check: ensure path is within workspace
    const resolvedPath = path.resolve(filePath);
    const resolvedWorkspace = path.resolve(workspaceDir);
    if (!resolvedPath.startsWith(resolvedWorkspace)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const content = safeReadFile(resolvedPath) || '';
    const stat = fs.statSync(resolvedPath);

    res.json({
      name: path.basename(resolvedPath),
      path: resolvedPath,
      content,
      size: stat.size,
      modified: stat.mtime.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agents/:id/restart - Restart agent gateway
app.post('/api/agents/:id/restart', (req, res) => {
  exec(`openclaw gateway restart 2>&1`, { timeout: 15000 }, (err, stdout) => {
    res.json({ success: !err, output: stdout || '', error: err?.message });
  });
});

// POST /api/agents/:id
app.post('/api/agents/:id', (req, res) => {
  try {
    const agentDir = path.join(AGENTS_DIR, req.params.id);
    if (!fs.existsSync(agentDir)) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    const configFile = path.join(agentDir, 'agent.json');
    const existing = safeReadJSON(configFile) || {};
    const updated = { ...existing, ...req.body };
    fs.writeFileSync(configFile, JSON.stringify(updated, null, 2), 'utf8');
    res.json({ success: true, config: sanitizeConfig(updated) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Cron Jobs ─────────────────────────────────────────────────────────────

// GET /api/cron/jobs
app.get('/api/cron/jobs', (req, res) => {
  try {
    const raw = safeReadJSON(CRON_JOBS_FILE);
    if (!raw) return res.json([]);
    // jobs.json format: { version: 1, jobs: [...] } or just an array
    let arr;
    if (raw.jobs && Array.isArray(raw.jobs)) {
      arr = raw.jobs;
    } else if (Array.isArray(raw)) {
      arr = raw;
    } else {
      arr = Object.values(raw);
    }
    // Enrich each job with readable schedule
    const enriched = arr.map(j => {
      let scheduleText = '';
      const sched = j.schedule || {};
      if (sched.kind === 'cron' && sched.expr) {
        scheduleText = `cron: ${sched.expr}` + (sched.tz ? ` (${sched.tz})` : '');
      } else if (sched.kind === 'every' && sched.everyMs) {
        const mins = Math.round(sched.everyMs / 60000);
        scheduleText = mins >= 60 ? `每 ${Math.round(mins / 60)} 小时` : `每 ${mins} 分钟`;
      }
      // Last run info
      const state = j.state || {};
      return {
        ...j,
        scheduleText,
        lastRunAt: state.lastRunAtMs ? new Date(state.lastRunAtMs).toISOString() : null,
        lastStatus: state.lastStatus || null,
        lastDurationMs: state.lastDurationMs || null,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cron/jobs/:id/toggle
app.post('/api/cron/jobs/:id/toggle', (req, res) => {
  try {
    if (!fs.existsSync(CRON_JOBS_FILE)) {
      return res.status(404).json({ error: 'jobs.json not found' });
    }
    let raw = safeReadJSON(CRON_JOBS_FILE);
    if (!raw) return res.status(500).json({ error: 'Failed to parse jobs.json' });

    let arr;
    const hasJobsKey = raw.jobs && Array.isArray(raw.jobs);
    if (hasJobsKey) {
      arr = raw.jobs;
    } else if (Array.isArray(raw)) {
      arr = raw;
    } else {
      arr = Object.values(raw);
    }

    const job = arr.find(j => j.id === req.params.id || j.name === req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    job.enabled = !job.enabled;

    // Write back
    if (hasJobsKey) {
      raw.jobs = arr;
    }
    const toWrite = hasJobsKey ? raw : (Array.isArray(raw) ? arr : raw);
    fs.writeFileSync(CRON_JOBS_FILE, JSON.stringify(toWrite, null, 2), 'utf8');
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Skills ────────────────────────────────────────────────────────────────

function listSkillsFromDir(dir) {
  if (!fs.existsSync(dir)) return [];
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => {
        const skillDir = path.join(dir, d.name);
        const skillMdPath = path.join(skillDir, 'SKILL.md');
        const raw = safeReadFile(skillMdPath);
        const description = extractSkillDescription(raw);
        return {
          name: d.name,
          path: skillDir,
          description,
          hasSkillMd: !!raw,
        };
      });
  } catch {
    return [];
  }
}

// GET /api/skills
app.get('/api/skills', (req, res) => {
  try {
    const shared = listSkillsFromDir(SKILLS_DIR).map(s => ({ ...s, source: 'shared' }));
    const workspace = listSkillsFromDir(WORKSPACE_SKILLS_DIR).map(s => ({ ...s, source: 'workspace' }));
    res.json([...shared, ...workspace]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/:name/content - Get SKILL.md content
app.get('/api/skills/:name/content', (req, res) => {
  try {
    const { name } = req.params;
    const paths = [
      path.join(SKILLS_DIR, name, 'SKILL.md'),
      path.join(WORKSPACE_SKILLS_DIR, name, 'SKILL.md'),
    ];
    for (const skillPath of paths) {
      if (fs.existsSync(skillPath)) {
        const content = safeReadFile(skillPath);
        return res.json({ name, path: skillPath, content: content || '' });
      }
    }
    res.status(404).json({ error: 'Skill not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/:name/files - List all files in skill directory
app.get('/api/skills/:name/files', (req, res) => {
  try {
    const { name } = req.params;
    const skillDirs = [path.join(SKILLS_DIR, name), path.join(WORKSPACE_SKILLS_DIR, name)];
    for (const skillDir of skillDirs) {
      if (fs.existsSync(skillDir)) {
        const files = [];
        function scanDir(dir, baseDir) {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              scanDir(fullPath, baseDir);
            } else {
              const stat = fs.statSync(fullPath);
              files.push({ name: entry.name, path: fullPath, relPath: fullPath.replace(baseDir + '/', ''), size: stat.size, modified: stat.mtime.toISOString() });
            }
          }
        }
        scanDir(skillDir, skillDir);
        files.sort((a, b) => (a.name === 'SKILL.md' ? -1 : b.name === 'SKILL.md' ? 1 : a.name.localeCompare(b.name)));
        return res.json(files);
      }
    }
    res.status(404).json({ error: 'Skill not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/:name/file - Get specific file content
app.get('/api/skills/:name/file', (req, res) => {
  try {
    const { name } = req.params;
    const { path: filePath } = req.query;
    if (!filePath) return res.status(400).json({ error: 'path parameter required' });
    const resolvedPath = path.resolve(filePath);
    const skillDirs = [path.join(SKILLS_DIR, name), path.join(WORKSPACE_SKILLS_DIR, name)];
    let isValid = false;
    for (const skillDir of skillDirs) {
      if (fs.existsSync(skillDir) && resolvedPath.startsWith(path.resolve(skillDir))) {
        isValid = true; break;
      }
    }
    if (!isValid) return res.status(403).json({ error: 'Access denied' });
    if (!fs.existsSync(resolvedPath)) return res.status(404).json({ error: 'File not found' });
    const content = safeReadFile(resolvedPath);
    const stat = fs.statSync(resolvedPath);
    res.json({ name: path.basename(resolvedPath), path: resolvedPath, content: content || '', size: stat.size, modified: stat.mtime.toISOString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/skills/:name
app.delete('/api/skills/:name', (req, res) => {
  try {
    const name = req.params.name;
    // Check both dirs
    const sharedPath = path.join(SKILLS_DIR, name);
    const workspacePath = path.join(WORKSPACE_SKILLS_DIR, name);

    let found = false;
    if (fs.existsSync(sharedPath)) {
      fs.rmSync(sharedPath, { recursive: true, force: true });
      found = true;
    }
    if (fs.existsSync(workspacePath)) {
      fs.rmSync(workspacePath, { recursive: true, force: true });
      found = true;
    }
    if (!found) return res.status(404).json({ error: 'Skill not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/skills/search?q=xxx
app.get('/api/skills/search', (req, res) => {
  const q = req.query.q || '';
  exec(`clawhub search ${q} 2>&1`, { timeout: 15000 }, (err, stdout) => {
    res.json({ output: stdout || '', error: err ? err.message : null });
  });
});

// POST /api/skills/install
app.post('/api/skills/install', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  exec(`clawhub install ${name} 2>&1`, { timeout: 60000 }, (err, stdout, stderr) => {
    res.json({
      success: !err,
      output: stdout || stderr || '',
      error: err ? err.message : null
    });
  });
});

// ─── Config ────────────────────────────────────────────────────────────────

// GET /api/config
app.get('/api/config', (req, res) => {
  try {
    const config = safeReadJSON(CONFIG_FILE);
    if (!config) return res.json({});
    res.json(sanitizeConfig(config));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Logs ──────────────────────────────────────────────────────────────────

// GET /api/logs?lines=100
app.get('/api/logs', (req, res) => {
  const lines = parseInt(req.query.lines) || 100;
  exec(`openclaw logs 2>&1 | tail -n ${lines}`, { timeout: 10000 }, (err, stdout, stderr) => {
    if (err && !stdout) {
      // Fallback: try reading log files directly
      const logDir = path.join(OPENCLAW_DIR, 'logs');
      if (fs.existsSync(logDir)) {
        try {
          const files = fs.readdirSync(logDir).filter(f => f.endsWith('.log')).sort().reverse();
          if (files.length > 0) {
            const content = safeReadFile(path.join(logDir, files[0])) || '';
            const logLines = content.split('\n').slice(-lines);
            return res.json({ logs: logLines.join('\n'), source: 'file' });
          }
        } catch {}
      }
      return res.json({ logs: `Error fetching logs: ${err.message}`, source: 'error' });
    }
    res.json({ logs: stdout || '', source: 'cli' });
  });
});

// ─── Sessions ──────────────────────────────────────────────────────────────

// GET /api/sessions
app.get('/api/sessions', (req, res) => {
  try {
    const sessions = [];
    if (!fs.existsSync(AGENTS_DIR)) return res.json([]);

    const agentDirs = fs.readdirSync(AGENTS_DIR, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);

    for (const agent of agentDirs) {
      const sessionsDir = path.join(AGENTS_DIR, agent, 'sessions');
      if (!fs.existsSync(sessionsDir)) continue;
      try {
        const sessionFiles = fs.readdirSync(sessionsDir, { withFileTypes: true });
        for (const sf of sessionFiles) {
          const sessionPath = path.join(sessionsDir, sf.name);
          let info = { id: sf.name, agent, path: sessionPath };
          // Try to read session metadata
          const metaFile = path.join(sessionPath, 'meta.json');
          const meta = safeReadJSON(metaFile);
          if (meta) info = { ...info, ...meta };
          sessions.push(info);
        }
      } catch {}
    }

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Agent Communication ───────────────────────────────────────────────────

// GET /api/messages - Get all messages (broadcasts and conversations)
app.get('/api/messages', (req, res) => {
  try {
    const { agentId, type, limit = 50 } = req.query;
    let messages = [];

    if (fs.existsSync(MESSAGES_DIR)) {
      const files = fs.readdirSync(MESSAGES_DIR)
        .filter(f => f.endsWith('.json'))
        .sort()
        .reverse()
        .slice(0, parseInt(limit));

      for (const file of files) {
        const msg = safeReadJSON(path.join(MESSAGES_DIR, file));
        if (msg) {
          if (agentId) {
            // Filter messages relevant to this agent
            if (msg.type === 'broadcast' ||
                msg.from === agentId ||
                msg.to === agentId ||
                (msg.participants && msg.participants.includes(agentId))) {
              messages.push(msg);
            }
          } else if (type) {
            if (msg.type === type) messages.push(msg);
          } else {
            messages.push(msg);
          }
        }
      }
    }

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages/broadcast - Send broadcast message
app.post('/api/messages/broadcast', (req, res) => {
  try {
    const { from, content, priority = 'normal' } = req.body;
    if (!from || !content) {
      return res.status(400).json({ error: 'from and content required' });
    }

    const message = {
      id: `broadcast_${Date.now()}_${from}`,
      type: 'broadcast',
      from,
      content,
      priority,
      timestamp: new Date().toISOString(),
      readBy: []
    };

    fs.writeFileSync(
      path.join(MESSAGES_DIR, `${message.id}.json`),
      JSON.stringify(message, null, 2)
    );

    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages/direct - Send direct message
app.post('/api/messages/direct', (req, res) => {
  try {
    const { from, to, content } = req.body;
    if (!from || !to || !content) {
      return res.status(400).json({ error: 'from, to, and content required' });
    }

    const message = {
      id: `dm_${Date.now()}_${from}_${to}`,
      type: 'direct',
      from,
      to,
      content,
      timestamp: new Date().toISOString(),
      read: false
    };

    fs.writeFileSync(
      path.join(MESSAGES_DIR, `${message.id}.json`),
      JSON.stringify(message, null, 2)
    );

    // Update relations
    updateAgentRelation(from, to, 'message');

    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages/:id/read - Mark message as read
app.post('/api/messages/:id/read', (req, res) => {
  try {
    const filePath = path.join(MESSAGES_DIR, `${req.params.id}.json`);
    const message = safeReadJSON(filePath);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const { agentId } = req.body;
    if (message.type === 'broadcast' && agentId) {
      if (!message.readBy.includes(agentId)) {
        message.readBy.push(agentId);
      }
    } else {
      message.read = true;
    }

    fs.writeFileSync(filePath, JSON.stringify(message, null, 2));
    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Agent Relations ───────────────────────────────────────────────────────

function updateAgentRelation(from, to, interactionType) {
  try {
    const relations = safeReadJSON(RELATIONS_FILE) || {};

    if (!relations[from]) relations[from] = {};
    if (!relations[from][to]) {
      relations[from][to] = {
        interactions: 0,
        lastInteraction: null,
        type: 'colleague'
      };
    }

    relations[from][to].interactions++;
    relations[from][to].lastInteraction = new Date().toISOString();

    // Symmetric relation
    if (!relations[to]) relations[to] = {};
    if (!relations[to][from]) {
      relations[to][from] = {
        interactions: 0,
        lastInteraction: null,
        type: 'colleague'
      };
    }

    relations[to][from].interactions = relations[from][to].interactions;
    relations[to][from].lastInteraction = relations[from][to].lastInteraction;

    fs.writeFileSync(RELATIONS_FILE, JSON.stringify(relations, null, 2));
  } catch (err) {
    console.error('Failed to update relations:', err);
  }
}

// GET /api/relations - Get agent relations graph
app.get('/api/relations', (req, res) => {
  try {
    const relations = safeReadJSON(RELATIONS_FILE) || {};

    // Convert to graph format
    const nodes = new Set();
    const edges = [];

    for (const [from, targets] of Object.entries(relations)) {
      nodes.add(from);
      for (const [to, data] of Object.entries(targets)) {
        nodes.add(to);
        edges.push({
          source: from,
          target: to,
          ...data
        });
      }
    }

    res.json({
      nodes: Array.from(nodes).map(id => ({ id })),
      edges
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/relations/:from/:to - Set relation type
app.post('/api/relations/:from/:to', (req, res) => {
  try {
    const { type } = req.body;
    const relations = safeReadJSON(RELATIONS_FILE) || {};

    if (!relations[req.params.from]) relations[req.params.from] = {};
    if (!relations[req.params.to]) relations[req.params.to] = {};

    if (!relations[req.params.from][req.params.to]) {
      relations[req.params.from][req.params.to] = { interactions: 0 };
    }
    if (!relations[req.params.to][req.params.from]) {
      relations[req.params.to][req.params.from] = { interactions: 0 };
    }

    relations[req.params.from][req.params.to].type = type;
    relations[req.params.to][req.params.from].type = type;

    fs.writeFileSync(RELATIONS_FILE, JSON.stringify(relations, null, 2));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── OpenClaw Control ──────────────────────────────────────────────────────

// POST /api/openclaw/restart - Restart OpenClaw
app.post('/api/openclaw/restart', (req, res) => {
  exec('openclaw restart 2>&1', { timeout: 30000 }, (err, stdout) => {
    res.json({ success: !err, output: stdout || '', error: err?.message });
  });
});

// GET /api/openclaw/status - Get OpenClaw status
app.get('/api/openclaw/status', (req, res) => {
  exec('openclaw status 2>&1', { timeout: 5000 }, (err, stdout) => {
    const running = !err && stdout.includes('running');
    res.json({
      running,
      output: stdout || '',
      error: err?.message
    });
  });
});

// ─── Health ────────────────────────────────────────────────────────────────

// GET /api/autostart/status - Check autostart status
app.get('/api/autostart/status', (req, res) => {
  const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.god4agent.app.plist');
  const enabled = fs.existsSync(plistPath);
  res.json({ enabled, plistPath });
});

// POST /api/autostart/enable - Enable autostart
app.post('/api/autostart/enable', (req, res) => {
  try {
    const scriptPath = path.join(__dirname, '..', 'start.sh');
    const logPath = path.join(os.homedir(), 'Library', 'Logs', 'god4agent.log');
    const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.god4agent.app.plist');

    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.god4agent.app</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${scriptPath}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
  <key>StandardOutPath</key>
  <string>${logPath}</string>
  <key>StandardErrorPath</key>
  <string>${logPath}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
</dict>
</plist>`;

    fs.writeFileSync(plistPath, plist, 'utf8');
    exec(`launchctl load "${plistPath}" 2>&1`, { timeout: 5000 }, (err, stdout) => {
      res.json({ success: !err, output: stdout || '', plistPath });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/autostart/disable - Disable autostart
app.post('/api/autostart/disable', (req, res) => {
  const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.god4agent.app.plist');
  if (!fs.existsSync(plistPath)) {
    return res.json({ success: true, message: 'Not installed' });
  }
  exec(`launchctl unload "${plistPath}" 2>&1`, { timeout: 5000 }, (err, stdout) => {
    try { fs.unlinkSync(plistPath); } catch {}
    res.json({ success: !err, output: stdout || '' });
  });
});

app.get('/api/health', (req, res) => {
  let openclawVersion = 'unknown';
  try {
    openclawVersion = execSync('openclaw --version 2>/dev/null || echo unknown', { timeout: 3000 })
      .toString().trim();
  } catch {}
  res.json({
    status: 'ok',
    openclawDir: OPENCLAW_DIR,
    openclawVersion,
    timestamp: new Date().toISOString(),
  });
});

// ─── Static Files (after API routes) ───────────────────────────────────────

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
}

// ─── SPA fallback ──────────────────────────────────────────────────────────

app.get('*', (req, res) => {
  const indexFile = path.join(clientDist, 'index.html');
  if (fs.existsSync(indexFile)) {
    res.sendFile(indexFile);
  } else {
    res.status(200).send(`
<!DOCTYPE html>
<html>
<head><title>God4Agent</title></head>
<body style="background:#0f1117;color:#888;font-family:monospace;padding:2rem">
  <h2 style="color:#4ade80">God4Agent API Server</h2>
  <p>API is running on port ${PORT}</p>
  <p>Frontend not built yet. Run: <code>cd client && npm install && npm run build</code></p>
  <ul>
    <li><a href="/api/health" style="color:#60a5fa">/api/health</a></li>
    <li><a href="/api/agents" style="color:#60a5fa">/api/agents</a></li>
    <li><a href="/api/skills" style="color:#60a5fa">/api/skills</a></li>
    <li><a href="/api/cron/jobs" style="color:#60a5fa">/api/cron/jobs</a></li>
    <li><a href="/api/logs" style="color:#60a5fa">/api/logs</a></li>
  </ul>
</body>
</html>`);
  }
});

// ─── Start ─────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 God4Agent server running at http://localhost:${PORT}`);
  console.log(`📁 OpenClaw dir: ${OPENCLAW_DIR}`);
  console.log(`\nAPI endpoints:`);
  console.log(`  GET  /api/health`);
  console.log(`  GET  /api/agents`);
  console.log(`  GET  /api/agents/:id`);
  console.log(`  GET  /api/agents/:id/files`);
  console.log(`  GET  /api/agents/:id/file?path=xxx`);
  console.log(`  POST /api/agents/:id/restart`);
  console.log(`  POST /api/agents/:id`);
  console.log(`  GET  /api/cron/jobs`);
  console.log(`  POST /api/cron/jobs/:id/toggle`);
  console.log(`  GET  /api/skills`);
  console.log(`  DELETE /api/skills/:name`);
  console.log(`  GET  /api/config`);
  console.log(`  GET  /api/logs?lines=100`);
  console.log(`  GET  /api/sessions`);
  console.log(`  GET  /api/messages`);
  console.log(`  POST /api/messages/broadcast`);
  console.log(`  POST /api/messages/direct`);
  console.log(`  GET  /api/relations`);
  console.log(`  POST /api/openclaw/restart`);
  console.log(`  GET  /api/openclaw/status`);
  console.log(`  GET  /api/autostart/status`);
  console.log(`  POST /api/autostart/enable`);
  console.log(`  POST /api/autostart/disable\n`);
});
