import { useEffect, useRef, useState } from 'react';
import { api } from './lib/api';
import type { AppState, Schedule, Session } from './lib/api';
import { Header } from './components/Header';
import { StatusBar } from './components/StatusBar';
import { StatsStrip } from './components/StatsStrip';
import { Timeline } from './components/Timeline';
import { ScheduleList } from './components/ScheduleList';
import { ScheduleForm } from './components/ScheduleForm';
import { Inspector } from './components/Inspector';
import { ActivityLog } from './components/ActivityLog';
import { Box } from './components/Box';
import { colorForIndex } from './lib/time';

type FormMode = null | 'new' | { kind: 'edit'; schedule: Schedule };

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [now, setNow] = useState(new Date());
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const startedAtRef = useRef<Date>(new Date());

  async function refresh() {
    try {
      const s = await api.state();
      setState(s);
      setError(null);
      if (selId === null && s.schedules.length > 0) setSelId(s.schedules[0].id);
    } catch (e) {
      setError(String(e));
    }
  }

  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, 15_000);
    const tick = setInterval(() => setNow(new Date()), 30_000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  useEffect(() => {
    api.sessions().then(setSessions).catch(() => {});
  }, []);

  function handleEdit(s: Schedule) {
    setEditingId(s.id);
    setSelId(s.id);
    setFormOpen(true);
  }

  function handleAdd() {
    setEditingId(null);
    setFormOpen(true);
  }

  function closeForm() {
    setEditingId(null);
    setFormOpen(false);
  }

  async function toggleEnabled(s: Schedule) {
    await api.updateSchedule(s.id, { enabled: !s.enabled });
    refresh();
  }
  async function fireNow(s: Schedule) {
    await api.fireNow(s.id);
    refresh();
  }
  async function remove(s: Schedule) {
    if (!confirm(`Delete "${s.label || s.startTime}"?`)) return;
    await api.deleteSchedule(s.id);
    if (selId === s.id) setSelId(null);
    if (editingId === s.id) closeForm();
    refresh();
  }

  // Keyboard shortcuts (skip when typing in inputs/selects)
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
      const list = state?.schedules ?? [];
      const sel = list.find((s) => s.id === selId);
      if (e.key === 'a') handleAdd();
      else if (e.key === 'e' && sel) handleEdit(sel);
      else if (e.key === 'x' && sel) remove(sel);
      else if (e.key === ' ' && sel) {
        e.preventDefault();
        toggleEnabled(sel);
      } else if (e.key === 'f' && sel) {
        fireNow(sel);
      } else if (e.key === 'Escape') {
        closeForm();
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
        e.preventDefault();
        const idx = list.findIndex((s) => s.id === selId);
        const next = e.key === 'ArrowDown'
          ? Math.min(list.length - 1, (idx < 0 ? 0 : idx + 1))
          : Math.max(0, (idx < 0 ? 0 : idx - 1));
        setSelId(list[next].id);
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selId, state, editingId]);

  const schedules = state?.schedules ?? [];
  const history = state?.history ?? [];
  const editingSchedule = schedules.find((s) => s.id === editingId) || null;
  const sel = schedules.find((s) => s.id === selId) || null;
  const selIdx = schedules.findIndex((s) => s.id === selId);
  const selColor = selIdx >= 0 ? colorForIndex(selIdx) : 'var(--green)';

  const centerTitle = formOpen
    ? editingSchedule
      ? `edit · ${editingSchedule.label}`
      : 'add schedule'
    : sel
    ? `inspect · ${sel.label}`
    : 'inspector';
  const centerColor = formOpen ? 'var(--cyan)' : sel ? selColor : 'var(--dim)';

  return (
    <div className="app">
      <Header now={now} schedules={schedules} history={history} apiOk={!error} />

      {error && <div className="error-banner">Server error: {error}. Is the API on http://127.0.0.1:4317?</div>}

      <div className="app-main">
        {!state ? (
          <div className="empty">loading…</div>
        ) : (
          <>
            <StatsStrip schedules={schedules} history={history} now={now} />
            <Timeline schedules={schedules} now={now} />

            <div className="main-grid">
              <ScheduleList
                schedules={schedules}
                history={history}
                now={now}
                selId={selId}
                onSelect={(id) => {
                  setSelId(id);
                  setFormOpen(false);
                }}
                onAdd={handleAdd}
              />

              <Box title={centerTitle} color={centerColor}>
                {formOpen ? (
                  <ScheduleForm
                    editing={editingSchedule}
                    onSaved={() => {
                      closeForm();
                      refresh();
                    }}
                    onCancel={closeForm}
                  />
                ) : sel ? (
                  <Inspector
                    s={sel}
                    history={history}
                    now={now}
                    sessions={sessions}
                    color={selColor}
                    onEdit={() => handleEdit(sel)}
                    onFire={() => fireNow(sel)}
                    onToggle={() => toggleEnabled(sel)}
                    onDelete={() => remove(sel)}
                  />
                ) : (
                  <div className="empty">
                    select a schedule · <span className="kbd">[a]</span> to add
                  </div>
                )}
              </Box>

              <ActivityLog history={history} schedules={schedules} now={now} />
            </div>
          </>
        )}
      </div>

      <StatusBar startedAt={startedAtRef.current} now={now} />
    </div>
  );
}
