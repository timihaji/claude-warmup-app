import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Schedule, Session } from '../lib/api';
import { TimePicker12h } from './TimePicker12h';

const ALL_DAYS: Array<{ key: string; label: string }> = [
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
  { key: 'sun', label: 'S' },
];

type Props = {
  editing: Schedule | null;
  onSaved: () => void;
  onCancel: () => void;
};

function daySummary(days: string[]): string {
  if (days.length === 7) return 'every day';
  if (days.length === 5 && !days.includes('sat') && !days.includes('sun')) return 'weekdays';
  return `${days.length}d`;
}

export function ScheduleForm({ editing, onSaved, onCancel }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [label, setLabel] = useState('Workday warmup');
  const [startTime, setStartTime] = useState('09:00');
  const [repeatEnabled, setRepeatEnabled] = useState(true);
  const [repeatUntil, setRepeatUntil] = useState('00:00');
  const [days, setDays] = useState<string[]>(['mon', 'tue', 'wed', 'thu', 'fri']);
  const [sessionId, setSessionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .sessions()
      .then((list) => {
        setSessions(list);
        if (list.length && !sessionId && !editing) setSessionId(list[0].id);
      })
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (editing) {
      setLabel(editing.label);
      setStartTime(editing.startTime);
      setRepeatEnabled(editing.repeatUntil !== null);
      setRepeatUntil(editing.repeatUntil ?? '00:00');
      setDays(editing.daysOfWeek);
      setSessionId(editing.sessionId);
    } else {
      setLabel('Workday warmup');
      setStartTime('09:00');
      setRepeatEnabled(true);
      setRepeatUntil('00:00');
      setDays(['mon', 'tue', 'wed', 'thu', 'fri']);
      if (sessions.length) setSessionId(sessions[0].id);
    }
    setError(null);
  }, [editing?.id]);

  function toggleDay(d: string) {
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionId) {
      setError('Pick a Claude Code session first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const session = sessions.find((s) => s.id === sessionId);
      const payload = {
        label,
        sessionId,
        cwd: session?.cwd ?? editing?.cwd ?? null,
        startTime,
        repeatUntil: repeatEnabled ? repeatUntil : null,
        daysOfWeek: days,
        enabled: editing?.enabled ?? true,
      };
      if (editing) {
        await api.updateSchedule(editing.id, payload);
      } else {
        await api.createSchedule(payload);
      }
      onSaved();
    } catch (err) {
      setError(String(err));
    } finally {
      setSubmitting(false);
    }
  }

  const isEditing = editing !== null;

  return (
    <form onSubmit={submit} className="form-grid">
      {error && <div className="form-error">{error}</div>}

      <div className="form-row">
        <span className="lbl">label</span>
        <input
          className="ti"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          style={{ width: '100%' }}
        />
      </div>

      <div className="form-row">
        <span className="lbl">start</span>
        <TimePicker12h value={startTime} onChange={setStartTime} />
      </div>

      <div className="form-row">
        <span className="lbl">days</span>
        <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {ALL_DAYS.map((d) => (
            <span
              key={d.key}
              className={`dc${days.includes(d.key) ? ' on' : ''}`}
              onClick={() => toggleDay(d.key)}
            >
              {d.label}
            </span>
          ))}
          <span style={{ color: 'var(--muted)', fontSize: 10, marginLeft: 6 }}>
            {daySummary(days)}
          </span>
        </div>
      </div>

      <div className="form-row">
        <span className="lbl">repeat</span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
          <span
            className={`dc${repeatEnabled ? ' on' : ''}`}
            style={{ width: 36, fontSize: 10 }}
            onClick={() => setRepeatEnabled((r) => !r)}
          >
            {repeatEnabled ? '✓ on' : '○ off'}
          </span>
          {repeatEnabled && (
            <>
              <span style={{ color: 'var(--dim)' }}>until</span>
              <TimePicker12h value={repeatUntil} onChange={setRepeatUntil} />
            </>
          )}
        </div>
      </div>

      <div className="form-row">
        <span className="lbl">session</span>
        {sessions.length === 0 ? (
          <div style={{ color: 'var(--dim)', fontSize: 10 }}>
            No Claude Code sessions found in <code>~/.claude/projects/</code>. Run{' '}
            <code>claude</code> at least once first.
          </div>
        ) : (
          <select
            className="ts"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            style={{ width: '100%' }}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="tb p" disabled={submitting}>
          {submitting ? 'saving…' : isEditing ? '[s]ave' : '[a]dd'}
        </button>
        <button type="button" className="tb" onClick={onCancel} disabled={submitting}>
          [esc] cancel
        </button>
      </div>
    </form>
  );
}
