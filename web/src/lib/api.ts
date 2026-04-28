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

export const api = {
  state: () => req<AppState>('GET', '/state'),
  sessions: () => req<Session[]>('GET', '/sessions'),
  createSchedule: (s: Partial<Schedule>) => req<Schedule>('POST', '/schedules', s),
  updateSchedule: (id: string, s: Partial<Schedule>) => req<Schedule>('PUT', `/schedules/${id}`, s),
  deleteSchedule: (id: string) => req<void>('DELETE', `/schedules/${id}`),
  fireNow: (id: string) => req<unknown>('POST', `/schedules/${id}/fire`),
};
