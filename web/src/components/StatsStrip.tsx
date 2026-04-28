import type { CSSProperties, ReactNode } from 'react';
import type { HistoryEntry, Schedule } from '../lib/api';
import {
  activeWindow,
  barString,
  colorForIndex,
  findNext,
  format12h,
  relTime,
  timeLeft,
} from '../lib/time';

type CardProps = {
  accent: string;
  label: string;
  value: ReactNode;
  valueColor?: string;
  sub?: ReactNode;
  sub2?: ReactNode;
  children?: ReactNode;
};

function StatCard({ accent, label, value, valueColor, sub, sub2, children }: CardProps) {
  const valueStyle: CSSProperties = { color: valueColor || accent };
  return (
    <div className="stat-card">
      <div className="accent" style={{ background: accent }} />
      <div className="body">
        <div className="label">{label}</div>
        <div className="value" style={valueStyle}>{value}</div>
        {sub && <div className="sub">{sub}</div>}
        {sub2 && <div className="sub2">{sub2}</div>}
        {children}
      </div>
    </div>
  );
}

type Props = {
  schedules: Schedule[];
  history: HistoryEntry[];
  now: Date;
};

export function StatsStrip({ schedules, history, now }: Props) {
  const win = activeWindow(history, now);
  const next = findNext(schedules, now);
  const last = [...history]
    .filter((h) => h.firedAt)
    .sort((a, b) => new Date(b.firedAt!).getTime() - new Date(a.firedAt!).getTime())[0];
  const winPct = win
    ? ((win.end.getTime() - now.getTime()) / (win.end.getTime() - win.start.getTime())) * 100
    : 0;

  return (
    <div className="stats-strip">
      <StatCard
        accent={win ? 'var(--green)' : '#3a4a3a'}
        label="5h window"
        value={win ? '● WARM' : '○ COLD'}
        valueColor={win ? 'var(--green)' : 'var(--dim)'}
        sub={win ? `${barString(winPct)} ${timeLeft(win.end, now) ?? ''}` : null}
        sub2={win ? null : 'no active window'}
      />
      <StatCard
        accent="var(--cyan)"
        label="next ping"
        value={next ? format12h(next.time) : '——'}
        valueColor={next ? 'var(--cyan)' : 'var(--dim)'}
        sub={next ? `${next.schedule.label.toLowerCase()} · ${relTime(next.time, now)}` : null}
      />
      <StatCard
        accent={last?.ok ? 'var(--yellow)' : last ? 'var(--red)' : '#3a4a3a'}
        label="last fire"
        value={last ? format12h(last.firedAt!) : '——'}
        valueColor={last?.ok ? 'var(--text)' : last ? 'var(--yellow)' : 'var(--dim)'}
        sub={last ? `exit ${last.exitCode} · ${last.durationMs}ms` : null}
        sub2={last ? relTime(new Date(last.firedAt!), now) : null}
      />
      <StatCard
        accent="var(--mag)"
        label="schedules"
        value={`${schedules.filter((s) => s.enabled).length}/${schedules.length}`}
        valueColor="var(--mag)"
        sub="active"
      >
        <div className="stat-dots">
          {schedules.map((s, i) => (
            <span
              key={s.id}
              title={s.label}
              className="dot"
              style={{
                width: s.enabled ? 10 : 7,
                height: s.enabled ? 10 : 7,
                background: s.enabled ? colorForIndex(i) : 'var(--muted)',
              }}
            />
          ))}
        </div>
      </StatCard>
    </div>
  );
}
