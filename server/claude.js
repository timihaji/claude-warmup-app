const { spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');

function resolveClaudeBinary() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  if (process.platform === 'win32') {
    const appdata = process.env.APPDATA;
    const candidates = [
      appdata && path.join(appdata, 'npm', 'claude.cmd'),
      appdata && path.join(appdata, 'npm', 'claude.exe'),
      'claude.cmd',
      'claude',
    ].filter(Boolean);
    for (const c of candidates) {
      if (path.isAbsolute(c) && fs.existsSync(c)) return c;
    }
    return 'claude.cmd';
  }
  return 'claude';
}

function sendWarmup({ sessionId, message, cwd, timeoutMs = 120000 }) {
  return new Promise((resolve) => {
    const bin = resolveClaudeBinary();
    const args = ['--resume', sessionId, '--print', message];
    const startedAt = Date.now();
    let stdout = '';
    let stderr = '';
    let workingDir = cwd && fs.existsSync(cwd) ? cwd : os.homedir();
    let child;
    try {
      child = spawn(bin, args, {
        cwd: workingDir,
        windowsHide: true,
        shell: process.platform === 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      return resolve({
        ok: false,
        exitCode: null,
        stdout: '',
        stderr: String(err && err.message || err),
        durationMs: 0,
      });
    }
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
    }, timeoutMs);

    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        ok: false,
        exitCode: null,
        stdout,
        stderr: stderr + '\n' + String(err && err.message || err),
        durationMs: Date.now() - startedAt,
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        ok: code === 0,
        exitCode: code,
        stdout,
        stderr,
        durationMs: Date.now() - startedAt,
      });
    });
  });
}

module.exports = { sendWarmup, resolveClaudeBinary };
