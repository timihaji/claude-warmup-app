import type { HistoryEntry } from '../lib/api';

type Status = 'ok' | 'warn' | 'miss' | 'none';

const COLORS: Record<Status, string> = {
  ok: 'var(--green)',
  warn: 'var(--yellow)',
  miss: 'var(--red)',
  none: 'var(--muted)',
};
const LABELS: Record<Status, string> = {
  ok: '✓',
  warn: '!',
  miss: '✕',
  none: '·',
};

export function Sparkline({
  history,
  scheduleId,
}: {
  history: HistoryEntry[];
  scheduleId: string;
}) {
  const days: Status[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    d.setHours(0, 0, 0, 0);
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);
    const fires = history.filter(
      (h) =>
        h.scheduleId === scheduleId &&
        h.firedAt &&
        new Date(h.firedAt) >= d &&
        new Date(h.firedAt) <= end,
    );
    if (fires.length === 0) {
      const missed = history.filter(
        (h) =>
          h.scheduleId === scheduleId &&
          h.kind === 'missed' &&
          new Date(h.scheduledFor) >= d &&
          new Date(h.scheduledFor) <= end,
      );
      if (missed.length > 0) return 'miss';
      return 'none';
    }
    return fires.some((f) => !f.ok) ? 'warn' : 'ok';
  });

  return (
    <div className="spark">
      {days.map((status, i) => (
        <span key={i} className="cell" style={{ color: COLORS[status] }} title={status}>
          {LABELS[status]}
        </span>
      ))}
      <span className="label">7d</span>
    </div>
  );
}
