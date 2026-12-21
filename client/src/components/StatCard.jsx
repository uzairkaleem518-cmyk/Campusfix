// Summary number card with a coloured top bar.
// tone: default (dark) | accent (orange) | cyan | green
export default function StatCard({ label, value, hint, tone = 'default' }) {
  const classes = ['stat-card', tone !== 'default' ? `stat-card--${tone}` : ''].join(' ').trim();

  return (
    <div className={classes}>
      <span className="stat-card__label">{label}</span>
      <span className="stat-card__value">{value}</span>
      {hint && <span className="stat-card__hint">{hint}</span>}
    </div>
  );
}
