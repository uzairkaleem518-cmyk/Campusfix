// Layout of the public pages (login, register): full-height dark hero with a big
// two-line heading and subline on the left, the light form panel on the right,
// and a dark "preview" card that shows what the complaint board looks like.
import Brand from './Brand.jsx';

// Illustrative numbers for the preview card (this page is public, so no real data is shown).
const PREVIEW = {
  stats: [
    { label: 'Pending', value: 12, className: 'text-accent' },
    { label: 'In progress', value: 7, className: 'text-cyan' },
    { label: 'Resolved', value: 41, className: '' }
  ],
  bars: [
    { label: 'Electricity', value: 14 },
    { label: 'Internet', value: 11 },
    { label: 'Classroom', value: 8 }
  ]
};

function PreviewCard() {
  const max = Math.max(...PREVIEW.bars.map((bar) => bar.value));

  return (
    <div className="preview" aria-label="Example of the complaint board">
      <div className="preview__head">
        <span className="eyebrow eyebrow--on-dark">Complaint board</span>
        <span className="preview__live">Preview</span>
      </div>
      <div className="preview__stats">
        {PREVIEW.stats.map((stat) => (
          <div key={stat.label} className="preview__stat">
            <span className={`preview__num ${stat.className}`}>{stat.value}</span>
            <span className="preview__label">{stat.label}</span>
          </div>
        ))}
      </div>
      <div className="preview__bars" aria-hidden="true">
        {PREVIEW.bars.map((bar) => (
          <div key={bar.label} className="preview__bar">
            <span>{bar.label}</span>
            <span className="preview__track">
              <span className="preview__fill" style={{ width: `${(bar.value / max) * 100}%` }} />
            </span>
            <span>{bar.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AuthLayout({ eyebrow, titleLines, subline, children }) {
  return (
    <div className="auth">
      <header className="container auth__top">
        <Brand to="/login" />
        <span className="eyebrow eyebrow--on-dark auth__tagline">Campus maintenance portal</span>
      </header>

      <main className="container auth__body">
        <section className="hero">
          <span className="eyebrow eyebrow--on-dark">{eyebrow}</span>
          <h1 className="hero__title">
            <span>{titleLines[0]}</span>
            <span className="hero__accent">{titleLines[1]}</span>
          </h1>
          <p className="hero__sub">{subline}</p>
        </section>

        <section className="auth-panel">{children}</section>

        <PreviewCard />
      </main>

      <footer className="auth__footer">
        <div className="container">CampusFix · Campus Complaint and Maintenance Management System</div>
      </footer>
    </div>
  );
}
