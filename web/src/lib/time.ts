import type { HistoryEntry, Schedule } from './api';

export const WINDOW_MS = 5 * 60 * 60 * 1000;
export const GRACE_MS = 30 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

// Schedule colour palette (matches the terminal spec).
export const PALETTE = [
  '#5be0c7', // cyan
  '#ff7ad9', // mag
  '#ffd84d', // yellow
  '#7ab8ff', // blue
  '#7cf06b', // green
];

export function colorForIndex(i: number): string {
  return PALETTE[i % PALETTE.length];
}

const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function format12h(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')}${ampm}`;
}

export function formatHM(hm: string): string {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return format12h(d);
}

export function parseHM(hm: string): { h: number; m: number } {
  const [h, m] = hm.split(':').map(Number);
  return { h, m };
}

export function todayAt(hm: string, base: Date = new Date()): Date {
  const { h, m } = parseHM(hm);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

export function endOfDay(base: Date = new Date()): Date {
  const d = new Date(base);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function minutesSinceMidnight(d: Date): number {
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function pctAcrossDay(d: Date): number {
  return (minutesSinceMidnight(d) / 1440) * 100;
}

export function relTime(t: Date, now: Date): string {
  const diff = t.getTime() - now.getTime();
  const abs = Math.abs(diff);
  const sign = diff < 0 ? -1 : 1;
  const min = Math.round(abs / 60000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (abs < 60000) return sign < 0 ? 'just now' : '<1m';
  if (h === 0) return sign < 0 ? `${m}m ago` : `in ${m}m`;
  const hm = `${h}h${m ? ' ' + m + 'm' : ''}`;
  return sign < 0 ? `${hm} ago` : `in ${hm}`;
}

export function timeLeft(end: Date, now: Date): string | null {
  const ms = end.getTime() - now.getTime();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export function barString(p: number, w = 16, fg = '█', bg = '░'): string {
  const n = Math.round(Math.min(100, Math.max(0, p)) / 100 * w);
  return fg.repeat(n) + bg.repeat(w - n);
}

export function predictPings(
  schedule: { startTime: string; repeatUntil: string | null; daysOfWeek: string[]; enabled: boolean },
  base: Date = new Date(),
  ignoreEnabled = false,
): Date[] {
  if (!ignoreEnabled && !schedule.enabled) return [];
  const dayName = DAY_NAMES[base.getDay()];
  if (schedule.daysOfWeek.length && !schedule.daysOfWeek.includes(dayName)) return [];

  const start = todayAt(schedule.startTime, base);
  const out: Date[] = [start];
  if (!schedule.repeatUntil) return out;
  const cutoff =
    schedule.repeatUntil === '00:00'
      ? endOfDay(base)
      : todayAt(schedule.repeatUntil, base);
  let next = new Date(start.getTime() + WINDOW_MS);
  while (next <= cutoff) {
    out.push(new Date(next));
    next = new Date(next.getTime() + WINDOW_MS);
  }
  return out;
}

export function findNext(
  schedules: Schedule[],
  now: Date,
): { time: Date; schedule: Schedule } | null {
  let best: { time: Date; schedule: Schedule } | null = null;
  for (let offset = 0; offset < 8; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    day.setHours(0, 0, 0, 0);
    for (const s of schedules) {
      if (!s.enabled) continue;
      for (const p of predictPings(s, day)) {
        if (p > now && (!best || p < best.time)) best = { time: p, schedule: s };
      }
    }
  }
  return best;
}

export function findNextFor(s: Schedule, now: Date): Date | null {
  for (let offset = 0; offset < 8; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    day.setHours(0, 0, 0, 0);
    for (const p of predictPings(s, day, true)) {
      if (p > now) return p;
    }
  }
  return null;
}

export function activeWindow(
  history: HistoryEntry[],
  now: Date,
): { start: Date; end: Date } | null {
  const fired = history
    .filter((h) => h.firedAt && h.ok)
    .sort((a, b) => new Date(b.firedAt!).getTime() - new Date(a.firedAt!).getTime());
  for (const h of fired) {
    const start = new Date(h.firedAt!);
    const end = new Date(start.getTime() + WINDOW_MS);
    if (now >= start && now <= end) return { start, end };
  }
  return null;
}

export function lastFire(history: HistoryEntry[], scheduleId: string): HistoryEntry | null {
  return (
    [...history]
      .filter((h) => h.scheduleId === scheduleId && h.firedAt)
      .sort((a, b) => new Date(b.firedAt!).getTime() - new Date(a.firedAt!).getTime())[0] ?? null
  );
}
