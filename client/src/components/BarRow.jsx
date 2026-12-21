// Simple horizontal bars drawn with plain divs and CSS (no chart library).

// One bar: label, coloured fill sized relative to "max", and the value.
// tone: accent (orange) | cyan | green | dark
export default function BarRow({ label, value, max, tone = 'accent', note }) {
  const width = max > 0 ? (value / max) * 100 : 0;

  return (
    <div className="bar-row">
      <span className="bar-row__label">{label}</span>
      <span
        className="bar-row__track"
        role="img"
        aria-label={`${label}: ${value}${note ? ` (${note})` : ''}`}
      >
        <span className={`bar-row__fill bar-row__fill--${tone}`} style={{ width: `${width}%` }} />
      </span>
      <span className="bar-row__value">
        {value}
        {note && <span className="bar-row__note"> {note}</span>}
      </span>
    </div>
  );
}

// One stacked bar split into coloured segments (e.g. Pending / In Progress / Resolved).
// segments: [{ label, value, tone }]; the whole bar is sized relative to "max".
export function StackedBarRow({ label, segments, max }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const description = segments.map((s) => `${s.label} ${s.value}`).join(', ');

  return (
    <div className="bar-row">
      <span className="bar-row__label">{label}</span>
      <span className="bar-row__track" role="img" aria-label={`${label}: ${total} total (${description})`}>
        <span className="bar-row__stack" style={{ width: `${max > 0 ? (total / max) * 100 : 0}%` }}>
          {segments.map(
            (segment) =>
              segment.value > 0 && (
                <span
                  key={segment.label}
                  className={`bar-row__fill bar-row__fill--${segment.tone}`}
                  style={{ width: `${(segment.value / total) * 100}%` }}
                  title={`${segment.label}: ${segment.value}`}
                />
              )
          )}
        </span>
      </span>
      <span className="bar-row__value">{total}</span>
    </div>
  );
}
