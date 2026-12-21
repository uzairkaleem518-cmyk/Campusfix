// Labelled form control with hint, error message and optional character counter.
// as: 'input' (default) | 'textarea' | 'select' (pass <option> elements as children)
// The error is linked to the control with aria-describedby so screen readers announce it.
import { useId } from 'react';

export default function FormField({
  label,
  name,
  as = 'input',
  type = 'text',
  value,
  onChange,
  error,
  hint,
  optional = false,
  maxLength,
  showCounter = false,
  children,
  ...rest
}) {
  const id = `${name}-${useId()}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  const controlProps = {
    id,
    name,
    value,
    onChange,
    maxLength,
    className: 'field__control',
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy || undefined,
    ...rest
  };

  let control;
  if (as === 'textarea') control = <textarea {...controlProps} />;
  else if (as === 'select') control = <select {...controlProps}>{children}</select>;
  else control = <input type={type} {...controlProps} />;

  const showMeta = error || hint || (showCounter && maxLength);

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      {control}
      {showMeta && (
        <div className="field__meta">
          {error ? (
            <span className="field__error" id={errorId} role="alert">
              {error}
            </span>
          ) : (
            hint && (
              <span className="field__hint" id={hintId}>
                {hint}
              </span>
            )
          )}
          {showCounter && maxLength && (
            <span className="field__counter" aria-hidden="true">
              {String(value ?? '').length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
