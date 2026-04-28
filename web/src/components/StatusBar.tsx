type Props = {
  startedAt: Date;
  now: Date;
};

const HINTS: Array<[string, string]> = [
  ['space', 'toggle'],
  ['f', 'fire now'],
  ['a', 'add'],
  ['e', 'edit'],
  ['x', 'del'],
  ['↑↓', 'select'],
];

function formatUptime(ms: number): string {
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
}

export function StatusBar({ startedAt, now }: Props) {
  const uptime = formatUptime(Math.max(0, now.getTime() - startedAt.getTime()));
  return (
    <div className="statusbar">
      {HINTS.map(([k, l]) => (
        <span key={k}>
          <span className="kbd">[{k}]</span> {l}
        </span>
      ))}
      <div className="spacer" />
      <span className="meta">up {uptime}</span>
      <span className="sep">│</span>
      <span>poll 15s</span>
      <span className="sep">│</span>
      <span>127.0.0.1:4317</span>
      <span className="sep">│</span>
      <span>v0.3.1</span>
    </div>
  );
}
