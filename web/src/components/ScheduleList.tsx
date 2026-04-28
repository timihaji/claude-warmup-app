import type { HistoryEntry, Schedule } from '../lib/api';
import { Box } from './Box';
import { colorForIndex, findNextFor, format12h, formatHM, lastFire, relTime } from '../lib/time';

type Props = {
  schedules: Schedule[];
  history: HistoryEntry[];
  now: Date;
  selId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
};

function daySummary(days: string[]): string {
  if (days.length === 7) return 'every day';
  if (days.length === 5 && !days.includes('sat') && !days.includes('sun')) return 'mon–fri';
  return days.join(' ');
}

function Tog({ on, color }: { on: boolean; color: string }) {
  return (
    <span className={`tog${on ? '' : ' off'}`} style={on ? { color } : undefined}>
      {on ? '◉ on' : '○ off'}
    </span>
  );
}

export function ScheduleList({
  schedules,
  history,
  now,
  selId,
  onSelect,
  onAdd,
}: Props) {
  return (
    <Box
      title="schedules"
      color="var(--green)"
      style={{ flex: 1, minHeight: 0 }}
      footer={`${schedules.length} total · [a]dd`}
    >
      <div style={{ overflow: 'auto', flex: 1 }}>
        {schedules.map((s, i) => {
          const color = colorForIndex(i);
          const lf = lastFire(history, s.id);
          const next = findNextFor(s, now);
          const warn = lf && !lf.ok && lf.kind !== 'missed';
          const isSel = selId === s.id;
          return (
            <div
              key={s.id}
              className={`sr${isSel ? ' sel' : ''}`}
              style={{
                borderLeftColor: isSel ? color : 'var(--border)',
                color: s.enabled ? 'var(--text)' : 'var(--dim)',
              }}
              onClick={() => onSelect(s.id)}
            >
              <div className="sr-grid">
                <span style={{ fontSize: 10, color: s.enabled ? color : 'var(--muted)' }}>
                  {s.enabled ? '◉' : '○'}
                </span>
                <div>
                  <div
                    className="sr-label"
                    style={{ color: s.enabled ? 'var(--text)' : 'var(--dim)' }}
                  >
                    {s.label}
                    {warn && <span className="sr-warn">! warn</span>}
                  </div>
                  <div className="sr-meta">
                    {formatHM(s.startTime)}
                    {s.repeatUntil ? ` ↻ ${formatHM(s.repeatUntil)}` : ''} ·{' '}
                    {daySummary(s.daysOfWeek)}
                  </div>
                  <div className="sr-next">
                    {s.enabled && next
                      ? `next ${format12h(next)} · ${relTime(next, now)}`
                      : s.enabled
                      ? 'no upcoming'
                      : 'disabled'}
                  </div>
                </div>
                <Tog on={s.enabled} color={color} />
              </div>
            </div>
          );
        })}
        {schedules.length === 0 && (
          <div className="empty">
            no schedules
            <br />
            press <span className="kbd">[a]</span> to add
          </div>
        )}
      </div>
      <div
        style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 6,
          display: 'flex',
          gap: 5,
          flexShrink: 0,
        }}
      >
        <button className="tb p" onClick={onAdd}>[a]dd</button>
      </div>
    </Box>
  );
}
