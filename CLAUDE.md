# Claude Warmup Scheduler

## What this project is
A local Windows desktop tool that fires warmup pings into Claude Code sessions on a schedule, keeping the 5-hour usage window active. Tim runs it on his Threadripper workstation.

- **API server**: Node/Express on `http://127.0.0.1:4317`
- **Web UI**: React/Vite dev server on `http://127.0.0.1:5173`
- **GitHub**: https://github.com/timihaji/claude-warmup-app
- **Live demo** (mock data, GitHub Pages): https://timihaji.github.io/claude-warmup-app/

## How to run it
```
start.bat          # starts both API server and web UI
```
Or separately:
```
node server/index.js          # API server
cd web && npm run dev          # web UI
```
Dev server launch config is in `.claude/launch.json` (name: `web`, port 5173).

## Project structure
```
server/
  index.js        Express entry point
  routes.js       REST API endpoints
  scheduler.js    Cron-based ping runner
  store.js        JSON file persistence (data/)
  sessions.js     Scans ~/.claude/projects/ for Claude Code sessions
  claude.js       Invokes Claude Code CLI

web/
  src/
    App.tsx                   Layout + state orchestration — API/state logic lives here
    lib/api.ts                Fetch wrapper; VITE_DEMO=true switches to mock data
    lib/time.ts               Time helpers, ping prediction, palette
    lib/mock.ts               Demo mock data (used by GitHub Pages build only)
    components/
      Header.tsx              Top bar (next ping, active window, clock)
      StatsStrip.tsx          4-card summary row
      Timeline.tsx            Day-view ping rails
      ScheduleList.tsx        Left sidebar schedule list
      Inspector.tsx           Detail/actions pane (middle, inspect mode)
      ScheduleForm.tsx        Add/edit form (middle, form mode)
      ActivityLog.tsx         Right sidebar history feed
      Sparkline.tsx           7-day status dots
      StatusBar.tsx           Bottom hint bar
      Box.tsx                 Terminal-bordered container
    styles.css                Full terminal theme (JetBrains Mono, green-on-black)
```

## UI design
Terminal aesthetic: JetBrains Mono, `#0b0e0a` background, `#7cf06b` green, `#5be0c7` cyan, `#ff7ad9` magenta. Colour tokens are CSS variables in `styles.css`. Schedule palette is in `lib/time.ts` → `PALETTE`.

Layout: Header → StatsStrip → Timeline → 3-column grid (ScheduleList | Inspector/Form | ActivityLog) → StatusBar.

Keyboard shortcuts: `space` toggle, `f` fire, `a` add, `e` edit, `x` delete, `↑↓` select.

## GitHub Pages demo
Built with `VITE_DEMO=true VITE_BASE_PATH=/claude-warmup-app/`. The GitHub Actions workflow (`.github/workflows/deploy.yml`) runs this automatically on every push to `main`. No manual steps needed.

## Key rules
- Keep all API calls and state management (`useState`, `useEffect`, `refresh()`) inside `App.tsx` — components receive data as props
- Do not use modern Python type syntax (not relevant here but noted in global config)
- Avoid unicode in console output; browser UI unicode is fine
