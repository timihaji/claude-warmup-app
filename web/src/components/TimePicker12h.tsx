type Props = {
  value: string; // "HH:MM" 24h
  onChange: (v: string) => void;
};

export function TimePicker12h({ value, onChange }: Props) {
  const [h24, m] = value.split(':').map(Number);
  const ampm: 'am' | 'pm' = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 || 12;

  function commit(newH12: number, newM: number, newAmpm: 'am' | 'pm') {
    let h = newH12 % 12;
    if (newAmpm === 'pm') h += 12;
    onChange(`${String(h).padStart(2, '0')}:${String(newM).padStart(2, '0')}`);
  }

  return (
    <div className="tp">
      <select
        className="ts"
        value={h12}
        onChange={(e) => commit(Number(e.target.value), m, ampm)}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <option key={h} value={h}>{h}</option>
        ))}
      </select>
      <span className="colon">:</span>
      <select
        className="ts"
        value={m}
        onChange={(e) => commit(h12, Number(e.target.value), ampm)}
      >
        {Array.from({ length: 12 }, (_, i) => i * 5).map((mm) => (
          <option key={mm} value={mm}>{String(mm).padStart(2, '0')}</option>
        ))}
      </select>
      <select
        className="ts"
        value={ampm}
        onChange={(e) => commit(h12, m, e.target.value as 'am' | 'pm')}
      >
        <option value="am">AM</option>
        <option value="pm">PM</option>
      </select>
    </div>
  );
}
