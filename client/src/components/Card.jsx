// Reusable card: thin border, generous padding and an optional small mono tag at the top.
// tone: default | surface (alt light) | dark
export default function Card({
  tag,
  title,
  actions,
  tone = 'default',
  hover = false,
  as: Tag = 'section',
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'card',
    tone !== 'default' ? `card--${tone}` : '',
    hover ? 'card--hover' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {tag && <span className="card__tag">{tag}</span>}
      {(title || actions) && (
        <div className="card__header">
          {title && <h2 className="card__title">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </Tag>
  );
}
