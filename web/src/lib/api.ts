import { mockState, mockSessions } from './mock';

export type Schedule = {
  id: string;
  label: string;
  sessionId: string;
  cwd: string | null;
  startTime: string;
  repeatUntil: string | null;
  daysOfWeek: string[];
  enabled: boolean;
  createdAt: string;
};

export type HistoryEntry = {
  id: string;
  scheduleId: string;
  scheduledFor: string;
  firedAt: string | null;
  kind: 'scheduled' | 'repeat' | 'manual' | 'recovered' | 'missed';
  ok: boolean;
  exitCode: number | null;
  durationMs: number;
  message: string;
  error: string | null;
};

export type Session = {
  id: string;
  project: string;
  cwd: string | null;
  label: string;
  modifiedAt: number;
};

export type AppState = {
  schedules: Schedule[];
  history: HistoryEntry[];
  now: string;
};

const DEMO = import.meta.env.VITE_DEMO === 'true';
const BASE = '/api';

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${res.status}: ${txt}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Demo store — mutations update this in-memory so the UI stays responsive.
let _demoState = mockState();

function demoDelay<T>(v: T): Promise<T> {
  return new Promise((r) => setTimeout(() => r(v), 180));
}

const demoApi = {
  state: () => demoDelay({ ..._demoState, now: new Date().toISOString() }),
  sessions: () => demoDelay(mockSessions),
  createSchedule: (s: Partial<Schedule>) => {
    const created: Schedule = {
      id: Math.random().toString(36).slice(2),
      label: s.label ?? 'New schedule',
      sessionId: s.sessionId ?? mockSessions[0].id,
      cwd: s.cwd ?? null,
      startTime: s.startTime ?? '09:00',
      repeatUntil: s.repeatUntil ?? null,
      daysOfWeek: s.daysOfWeek ?? ['mon', 'tue', 'wed', 'thu', 'fri'],
      enabled: s.enabled ?? true,
      createdAt: new Date().toISOString(),
    };
    _demoState = { ..._demoState, schedules: [..._demoState.schedules, created] };
    return demoDelay(created);
  },
  updateSchedule: (id: string, s: Partial<Schedule>) => {
    _demoState = {
      ..._demoState,
      schedules: _demoState.schedules.map((x) => (x.id === id ? { ...x, ...s } : x)),
    };
    return demoDelay(_demoState.schedules.find((x) => x.id === id)!);
  },
  deleteSchedule: (id: string) => {
    _demoState = { ..._demoState, schedules: _demoState.schedules.filter((x) => x.id !== id) };
    return demoDelay(undefined as void);
  },
  fireNow: (id: string) => {
    const entry: HistoryEntry = {
      id: Math.random().toString(36).slice(2),
      scheduleId: id,
      scheduledFor: new Date().toISOString(),
      firedAt: new Date().toISOString(),
      kind: 'manual',
      ok: true,
      exitCode: 0,
      durationMs: 3200 + Math.floor(Math.random() * 2000),
      message: 'warmup sent',
      error: null,
    };
    _demoState = { ..._demoState, history: [..._demoState.history, entry] };
    return demoDelay(entry);
  },
};

const liveApi = {
  state: () => req<AppState>('GET', '/state'),
  sessions: () => req<Session[]>('GET', '/sessions'),
  createSchedule: (s: Partial<Schedule>) => req<Schedule>('POST', '/schedules', s),
  updateSchedule: (id: string, s: Partial<Schedule>) => req<Schedule>('PUT', `/schedules/${id}`, s),
  deleteSchedule: (id: string) => req<void>('DELETE', `/schedules/${id}`),
  fireNow: (id: string) => req<unknown>('POST', `/schedules/${id}/fire`),
};

export const api = DEMO ? demoApi : liveApi;
