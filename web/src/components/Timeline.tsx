import type { Schedule } from '../lib/api';
import { Box } from './Box';
import {
  GRACE_MS,
  WINDOW_MS,
  colorForIndex,
  format12h,
  pctAcrossDay,
  predictPings,
} from '../lib/time';

const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

function tickLabel(t: number): string {
  if (t === 0 || t === 24) return '12a';
  if (t === 12) return '12p';
  return t < 12 ? `${t}a` : `${t - 12}p`;
}

export function Timeline({ schedules, now }: { schedules: Schedule[]; now: Date }) {
  const enabled = schedules.filter((s) => s.enabled);
  const nowPct = pctAcrossDay(now);

  const dayLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Box
      title={`today · ${dayLabel}`}
      color="var(--green)"
      right={<span style={{ fontSize: 9, color: 'var(--dim)' }}>▒ 30m grace</span>}
      style={{ flexShrink: 0 }}
      bodyStyle={{ padding: '4px 8px 6px' }}
    >
      <div className="timeline-tickrow">
        {TICKS.map((t) => (
          <div
            key={t}
            className="timeline-tick-label"
            style={{
              left: `${(t / 24) * 100}%`,
              transform: t === 0 ? 'none' : t === 24 ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            {tickLabel(t)}
          </div>
        ))}
      </div>
      <div className="timeline-rows">
        {TICKS.map((t) => (
          <div key={t} className="timeline-tick-line" style={{ left: `${(t / 24) * 100}%` }} />
        ))}
        {enabled.map((s, idx) => {
          const color = colorForIndex(schedules.indexOf(s));
          const pings = predictPings(s, now);
          return (
            <div key={s.id} className="timeline-row">
              <div className="timeline-rail" />
              <div className="timeline-rowlabel">
                <span style={{ color }}>{s.label.toLowerCase()}</span>
              </div>
              {pings.map((p, j) => {
                const end = new Date(p.getTime() + WINDOW_MS);
                const graceEnd = new Date(p.getTime() + GRACE_MS);
                const x = pctAcrossDay(p);
                const xe = Math.min(100, pctAcrossDay(end));
                const xg = Math.min(100, pctAcrossDay(graceEnd));
                const past = p <= now;
                const active = now >= p && now <= end;
                return (
                  <div key={j}>
                    <div
                      className="timeline-window"
                      style={{
                        left: `${x}%`,
                        width: `${Math.max(0.3, xe - x)}%`,
                        background: color,
                        opacity: active ? 0.45 : past ? 0.18 : 0.1,
                      }}
                    />
                    {!past && (
                      <div
                        className="timeline-grace"
                        style={{ left: `${x}%`, width: `${Math.max(0.2, xg - x)}%` }}
                      />
                    )}
                    <div
                      className="timeline-pin"
                      style={{
                        left: `${x}%`,
                        background: past ? color : 'transparent',
                        border: `1px ${past ? 'solid' : 'dashed'} ${color}`,
                      }}
                    />
                    {!past && (
                      <div className="timeline-ping-time" style={{ left: `${x}%` }}>
                        {format12h(p)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
        <div className="timeline-now now-pulse" style={{ left: `${nowPct}%` }}>
          <div className="badge">▼NOW</div>
        </div>
      </div>
    </Box>
  );
}
