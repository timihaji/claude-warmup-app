import { useState } from 'react';
import type { HistoryEntry, Schedule, Session } from '../lib/api';
import { Sparkline } from './Sparkline';
import { findNextFor, format12h, formatHM, lastFire, relTime } from '../lib/time';

type Props = {
  s: Schedule;
  history: HistoryEntry[];
  now: Date;
  sessions: Session[];
  color: string;
  onEdit: () => void;
  onFire: () => void;
  onToggle: () => void;
  onDelete: () => void;
};

function Tog({ on, color }: { on: boolean; color: string }) {
  return (
    <span className={`tog${on ? '' : ' off'}`} style={on ? { color } : undefined}>
      {on ? '◉ on' : '○ off'}
    </span>
  );
}

function dayList(days: string[]): string {
  if (days.length === 7) return 'mon–sun';
  if (
    days.length === 5 &&
    !days.includes('sat') &&
    !days.includes('sun')
  ) return 'mon–fri';
  return days.join(' ');
}

function shortenCwd(cwd: string | null | undefined): string {
  if (!cwd) return '—';
  return cwd.replace(/^C:\\Users\\[^\\]+\\/i, '~\\');
}

export function Inspector({
  s, history, now, sessions, color, onEdit, onFire, onToggle, onDelete,
}: Props) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const lf = lastFire(history, s.id);
  const next = findNextFor(s, now);
  const sess = sessions.find((x) => x.id === s.sessionId);

  return (
    <div className="inspector">
      <span className="k">id</span>
      <span className="v" style={{ color: 'var(--muted)' }}>{s.id.slice(0, 8)}…</span>

      <span className="k">start</span>
      <span className="v" style={{ color: 'var(--cyan)' }}>{formatHM(s.startTime)}</span>

      <span className="k">repeat</span>
      <span className="v" style={{ color: s.repeatUntil ? 'var(--text)' : 'var(--muted)' }}>
        {s.repeatUntil ? `5h → ${formatHM(s.repeatUntil)}` : 'none'}
      </span>

      <span className="k">days</span>
      <span className="v">{dayList(s.daysOfWeek)}</span>

      <span className="k">session</span>
      <span className="v" style={{ color: 'var(--blue)' }}>{sess?.label ?? s.sessionId}</span>

      <span className="k">cwd</span>
      <span
        className="v"
        style={{ color: 'var(--muted)', fontSize: 10, wordBreak: 'break-all' }}
      >
        {shortenCwd(s.cwd)}
      </span>

      <span className="k">status</span>
      <span className="v"><Tog on={s.enabled} color={color} /></span>

      <span className="k">next</span>
      <span
        className="v"
        style={{ color: s.enabled && next ? 'var(--cyan)' : 'var(--muted)' }}
      >
        {s.enabled && next ? `${format12h(next)} (${relTime(next, now)})` : 'disabled'}
      </span>

      {lf && (
        <>
          <span className="k">last</span>
          <span className="v" style={{ color: lf.ok ? 'var(--green)' : 'var(--yellow)' }}>
            {lf.ok ? '✓' : ' !'} {format12h(lf.firedAt!)} exit {lf.exitCode}
            {!lf.ok && <span style={{ color: 'var(--yellow)' }}> WARN</span>}
          </span>
        </>
      )}

      <span className="k" style={{ marginTop: 4 }}>7d</span>
      <div className="v" style={{ marginTop: 4 }}>
        <Sparkline history={history} scheduleId={s.id} />
      </div>

      <div className="actions">
        <button className="tb p" onClick={onFire}>[f]ire</button>
        <button className="tb" onClick={onEdit}>[e]dit</button>
        <button className="tb" onClick={onToggle}>{s.enabled ? 'disable' : 'enable'}</button>
        {!confirmingDelete ? (
          <button className="tb d" onClick={() => setConfirmingDelete(true)}>[x]del</button>
        ) : (
          <>
            <span style={{ fontSize: 11, color: 'var(--red)' }}>sure?</span>
            <button className="tb d" onClick={onDelete}>yes</button>
            <button className="tb" onClick={() => setConfirmingDelete(false)}>no</button>
          </>
        )}
      </div>
      <div className="warn-note">⚠ PC must be on and API running for pings to fire</div>
    </div>
  );
}
