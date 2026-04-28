import type { HistoryEntry, Schedule } from '../lib/api';
import {
  activeWindow,
  barString,
  findNext,
  format12h,
  relTime,
  timeLeft,
} from '../lib/time';

type Props = {
  now: Date;
  schedules: Schedule[];
  history: HistoryEntry[];
  apiOk: boolean;
};

export function Header({ now, schedules, history, apiOk }: Props) {
  const next = findNext(schedules, now);
  const win = activeWindow(history, now);
  const winPct = win
    ? ((win.end.getTime() - now.getTime()) / (win.end.getTime() - win.start.getTime())) * 100
    : 0;

  return (
    <div className="header">
      <span className="brand">warmup</span>
      <span className="sep">│</span>
      <span className="conn" style={{ color: apiOk ? 'var(--green)' : 'var(--red)' }}>
        {apiOk ? '● api connected' : '● api offline'}
      </span>
      <span className="sep">│</span>
      <span className="label">
        {schedules.filter((s) => s.enabled).length}/{schedules.length} schedules active
      </span>
      <div className="spacer" />
      {next && (
        <>
          <span className="label">next:</span>
          <span className="next-time">{format12h(next.time)}</span>
          <span className="label">({relTime(next.time, now)})</span>
          <span className="sep">│</span>
        </>
      )}
      {win ? (
        <>
          <span className="win-label">window:</span>
          <span className="win-bar">[{barString(winPct)}]</span>
          <span className="win-time">{timeLeft(win.end, now)}</span>
        </>
      ) : (
        <span className="label">no active window</span>
      )}
      <span className="sep">│</span>
      <span className="date">
        {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
      </span>
      <span className="clock">{format12h(now)}</span>
    </div>
  );
}
