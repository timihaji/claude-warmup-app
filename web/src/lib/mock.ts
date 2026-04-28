import type { AppState, Session } from './api';

function hoursAgo(h: number, base = new Date()): string {
  return new Date(base.getTime() - h * 3_600_000).toISOString();
}
function todayHM(h: number, m = 0): string {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export function mockState(): AppState {
  const now = new Date();

  const schedules = [
    {
      id: 'aaa-111',
      label: 'Workday warmup',
      sessionId: 'sess-abc',
      cwd: 'C:\\Users\\demo\\Projects\\my-app',
      startTime: '07:00',
      repeatUntil: '00:00',
      daysOfWeek: ['mon', 'tue', 'wed', 'thu', 'fri'],
      enabled: true,
      createdAt: hoursAgo(72),
    },
    {
      id: 'bbb-222',
      label: 'Late session',
      sessionId: 'sess-def',
      cwd: 'C:\\Users\\demo\\Projects\\side-project',
      startTime: '14:00',
      repeatUntil: null,
      daysOfWeek: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      enabled: true,
      createdAt: hoursAgo(48),
    },
    {
      id: 'ccc-333',
      label: 'Weekend push',
      sessionId: 'sess-abc',
      cwd: null,
      startTime: '10:00',
      repeatUntil: null,
      daysOfWeek: ['sat', 'sun'],
      enabled: false,
      createdAt: hoursAgo(24),
    },
  ];

  const history = [
    { id: 'h1',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(1.2),  firedAt: hoursAgo(1.2),  kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 4120, message: 'warmup sent', error: null },
    { id: 'h2',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(6.2),  firedAt: hoursAgo(6.2),  kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 3887, message: 'warmup sent', error: null },
    { id: 'h3',  scheduleId: 'bbb-222', scheduledFor: hoursAgo(4),    firedAt: hoursAgo(4),    kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 5802, message: 'warmup sent', error: null },
    { id: 'h4',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(11.2), firedAt: hoursAgo(11.2), kind: 'scheduled' as const, ok: false, exitCode: 1,  durationMs: 2100, message: '', error: 'Warning: no stdin data received in 3s, proceeding without it.' },
    { id: 'h5',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(16.2), firedAt: hoursAgo(16.2), kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 6210, message: 'warmup sent', error: null },
    { id: 'h6',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(21.2), firedAt: null,           kind: 'missed'    as const, ok: false, exitCode: null, durationMs: 0,   message: '', error: null },
    { id: 'h7',  scheduleId: 'bbb-222', scheduledFor: hoursAgo(28),   firedAt: hoursAgo(28),   kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 4950, message: 'warmup sent', error: null },
    { id: 'h8',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(26.2), firedAt: hoursAgo(26.2), kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 3300, message: 'warmup sent', error: null },
    { id: 'h9',  scheduleId: 'aaa-111', scheduledFor: hoursAgo(31.2), firedAt: hoursAgo(31.2), kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 4410, message: 'warmup sent', error: null },
    { id: 'h10', scheduleId: 'aaa-111', scheduledFor: hoursAgo(36.2), firedAt: null,           kind: 'missed'    as const, ok: false, exitCode: null, durationMs: 0,   message: '', error: null },
    { id: 'h11', scheduleId: 'bbb-222', scheduledFor: hoursAgo(52),   firedAt: hoursAgo(52),   kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 5100, message: 'warmup sent', error: null },
    { id: 'h12', scheduleId: 'aaa-111', scheduledFor: hoursAgo(51.2), firedAt: hoursAgo(51.2), kind: 'manual'    as const, ok: true,  exitCode: 0,  durationMs: 3890, message: 'warmup sent', error: null },
    { id: 'h13', scheduleId: 'aaa-111', scheduledFor: hoursAgo(56.2), firedAt: hoursAgo(56.2), kind: 'scheduled' as const, ok: true,  exitCode: 0,  durationMs: 4220, message: 'warmup sent', error: null },
  ];

  return { schedules, history, now: now.toISOString() };
}

export const mockSessions: Session[] = [
  { id: 'sess-abc', project: 'my-app',      cwd: 'C:\\Users\\demo\\Projects\\my-app',      label: 'my-app',      modifiedAt: Date.now() - 3_600_000 },
  { id: 'sess-def', project: 'side-project', cwd: 'C:\\Users\\demo\\Projects\\side-project', label: 'side-project', modifiedAt: Date.now() - 7_200_000 },
];
