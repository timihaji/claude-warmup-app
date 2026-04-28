const fs = require('fs');
const path = require('path');
const os = require('os');

const PROJECTS_DIR = path.join(os.homedir(), '.claude', 'projects');

function readSessionMeta(jsonlPath) {
  let firstMessage = '(empty)';
  let cwd = null;
  try {
    const raw = fs.readFileSync(jsonlPath, 'utf8');
    const lines = raw.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        if (!cwd && typeof obj.cwd === 'string') cwd = obj.cwd;
        if (firstMessage === '(empty)') {
          if (obj.type === 'queue-operation' && typeof obj.content === 'string') {
            firstMessage = obj.content;
          } else if (obj.type === 'user' && obj.message) {
            if (typeof obj.message.content === 'string') {
              firstMessage = obj.message.content;
            } else if (Array.isArray(obj.message.content)) {
              const text = obj.message.content.find((c) => c.type === 'text');
              if (text) firstMessage = text.text;
            }
          }
        }
        if (cwd && firstMessage !== '(empty)') break;
      } catch {
        // ignore malformed lines
      }
    }
  } catch {
    // ignore unreadable files
  }
  return { firstMessage, cwd };
}

function listSessions() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const projects = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  const sessions = [];
  for (const project of projects) {
    const projectPath = path.join(PROJECTS_DIR, project.name);
    let entries;
    try {
      entries = fs.readdirSync(projectPath, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue;
      const filePath = path.join(projectPath, entry.name);
      let stat;
      try {
        stat = fs.statSync(filePath);
      } catch {
        continue;
      }
      const id = entry.name.replace(/\.jsonl$/, '');
      const { firstMessage, cwd } = readSessionMeta(filePath);
      const label = firstMessage.replace(/\s+/g, ' ').trim().slice(0, 80) || '(empty)';
      sessions.push({
        id,
        project: project.name,
        cwd,
        label,
        modifiedAt: stat.mtimeMs,
      });
    }
  }
  sessions.sort((a, b) => b.modifiedAt - a.modifiedAt);
  return sessions;
}

module.exports = { listSessions };
