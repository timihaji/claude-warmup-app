[github.com/timihaji/claude-warmup-app](https://github.com/timihaji/claude-warmup-app)

---

# Claude Warmup Scheduler

A local desktop app that automatically fires warmup pings into Claude Code sessions on a schedule, keeping your 5-hour usage window active.

![Terminal UI](https://github.com/timihaji/claude-warmup-app/raw/main/web/dist/screenshot.png)

## What it does

Claude Code usage windows last 5 hours from the first ping. This app lets you schedule recurring warmup pings so the window stays open during your workday — no manual intervention needed.

- Schedule pings at specific times, with optional auto-repeat every 5h until a cutoff
- Choose which Claude Code session to target (scanned from `~/.claude/projects/`)
- Set active days of the week (e.g. Mon–Fri only)
- Terminal-themed dashboard: timeline, inspector, activity log, 7-day sparkline
- Full keyboard navigation (`space` toggle, `f` fire, `a` add, `e` edit, `x` delete, `↑↓` select)

## Requirements

- Windows (uses a local Node.js API server)
- Node.js 18+
- Claude Code installed and run at least once (to populate `~/.claude/projects/`)

## Setup

```bash
# Install server dependencies
npm install

# Install web dependencies
cd web && npm install && cd ..
```

## Running

```bash
start.bat
```

This starts the API server on `http://127.0.0.1:4317` and the web UI on `http://127.0.0.1:5173`.

Or start them separately:

```bash
# API server
node server/index.js

# Web UI (dev)
cd web && npm run dev
```

## Project structure

```
server/
  index.js       Express API server (port 4317)
  routes.js      REST endpoints
  scheduler.js   Cron-based ping runner
  sessions.js    Scans ~/.claude/projects/
  store.js       JSON file persistence
  claude.js      Claude Code invocation

web/
  src/
    App.tsx                  Layout + state orchestration
    components/
      Header.tsx             Top bar (next ping, active window)
      StatsStrip.tsx         4-card summary row
      Timeline.tsx           Day view with ping rails
      ScheduleList.tsx       Sidebar list
      Inspector.tsx          Detail + actions pane
      ScheduleForm.tsx       Add / edit form
      ActivityLog.tsx        Grouped history feed
      Sparkline.tsx          7-day status dots
      StatusBar.tsx          Bottom hint bar
      Box.tsx                Terminal-bordered container
    lib/
      api.ts                 Fetch wrapper for the REST API
      time.ts                Time helpers, ping prediction
```

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/state` | All schedules + history + now |
| GET | `/api/sessions` | Available Claude Code sessions |
| POST | `/api/schedules` | Create a schedule |
| PUT | `/api/schedules/:id` | Update a schedule |
| DELETE | `/api/schedules/:id` | Delete a schedule |
| POST | `/api/schedules/:id/fire` | Fire a warmup immediately |

## Notes

- The PC must be on and the API server running for scheduled pings to fire.
- Schedule data is stored in `data/schedules.json` and `data/history.json`.
- The web UI polls the API every 15 seconds.
