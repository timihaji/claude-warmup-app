import type { HistoryEntry, Schedule } from '../lib/api';
import { Box } from './Box';
import { colorForIndex, format12h } from '../lib/time';

type Group = { label: string; entries: HistoryEntry[] };

function groupByDay(history: HistoryEntry[], now: Date, max = 20): Group[] {
  const sorted = [...history].sort(
    (a, b) =>
      new Date(b.firedAt || b.scheduledFor).getTime() -
      new Date(a.firedAt || a.scheduledFor).getTime(),
  );
  const today = now.toDateString();
  const yesterday = new Date(now.getTime() - 86_400_000).toDateString();
  const groups: Group[] = [];
  let curKey: string | null = null;
  for (const h of sorted.slice(0, max)) {
    const t = new Date(h.firedAt || h.scheduledFor);
    const key = t.toDateString();
    const label =
      key === today
        ? 'today'
        : key === yesterday
        ? 'yesterday'
        : t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    if (key !== curKey) {
      groups.push({ label, entries: [] });
      curKey = key;
    }
    groups[groups.length - 1].entries.push(h);
  }
  return groups;
}

export function ActivityLog({
  history,
  schedules,
  now,
}: {
  history: HistoryEntry[];
  schedules: Schedule[];
  now: Date;
}) {
  const groups = groupByDay(history, now);
  const okCount = history.filter((h) => h.ok).length;
  const missCount = history.filter((h) => h.kind === 'missed').length;

  return (
    <Box
      title="activity log"
      color="var(--dim)"
      style={{ flex: 1, minHeight: 0 }}
      footer={`${history.length} total · ok=${okCount} miss=${missCount}`}
    >
      <div className="log">
        {groups.length === 0 && <div className="empty">no fires yet</div>}
        {groups.map((g) => (
          <div key={g.label}>
            <div className="log-day">{g.label}</div>
            {g.entries.map((h) => {
              const t = new Date(h.firedAt || h.scheduledFor);
              const col =
                h.kind === 'missed'
                  ? 'var(--dim)'
                  : !h.ok
                  ? 'var(--yellow)'
                  : 'var(--green)';
              const icon = h.kind === 'missed' ? '✕' : !h.ok ? '!' : '✓';
              const scIdx = schedules.findIndex((s) => s.id === h.scheduleId);
              const scColor = scIdx >= 0 ? colorForIndex(scIdx) : 'var(--dim)';
              const sc = schedules[scIdx];
              return (
                <div className="log-row" key={h.id}>
                  <span className="icon" style={{ color: col }}>{icon}</span>
                  <div>
                    <div className="meta">
                      <span className="time">{format12h(t)}</span>
                      <span style={{ color: scColor, fontSize: 9 }}>
                        {sc?.label?.toLowerCase()}
                      </span>
                      <span className="kind">{h.kind}</span>
                    </div>
                    {h.error && <div className="err">{h.error.split('\n')[0]}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Box>
  );
}
