// Reusable button. Renders a <Link> when "to" is given, otherwise a <button>.
// variant: primary (orange) | dark | outline | outline-light (for dark backgrounds)
// arrow: adds the "→" used in the CampusFix style
import { Link } from 'react-router-dom';

export default function Button({
  children,
  variant = 'primary',
  size,
  block = false,
  arrow = false,
  to,
  type = 'button',
  className = '',
  ...rest
}) {
  const classes = [
    'btn',
    `btn--${variant}`,
    size === 'sm' ? 'btn--sm' : '',
    block ? 'btn--block' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span>{children}</span>
      {arrow && (
        <span className="btn__arrow" aria-hidden="true">
          →
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}
