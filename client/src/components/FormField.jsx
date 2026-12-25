import { useId, useState } from 'react';
import { Icon } from './Icon.jsx';

/**
 * A labelled input with optional help text and a server error beneath it.
 * Set `as` to "select" or "textarea" for other kinds of input, and `icon` to show one inside it.
 * `labelAction` sits at the end of the label's line. Password inputs get a button that shows what was typed.
 */
export function FormField({
  as: Input = 'input',
  label,
  labelAction,
  hint,
  error,
  icon,
  type,
  ...inputProps
}) {
  const id = useId();
  const [passwordShown, setPasswordShown] = useState(false);
  const isPassword = type === 'password';
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className={icon ? 'input with-icon' : 'input'}>
        {icon && <Icon name={icon} size={18} />}
        <Input
          id={id}
          type={passwordShown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="show-password"
            aria-label={passwordShown ? 'Hide password' : 'Show password'}
            onClick={() => setPasswordShown(!passwordShown)}
          >
            <Icon name={passwordShown ? 'hide' : 'show'} size={18} />
          </button>
        )}
      </div>
      {message && (
        <p id={messageId} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </p>
      )}
    </div>
  );
}
