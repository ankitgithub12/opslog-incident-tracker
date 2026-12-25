import { useId } from 'react';

/**
 * A labelled input with optional help text and a server error beneath it.
 * Set `as` to "select" or "textarea" for other kinds of input.
 */
export function FormField({ as: Input = 'input', label, hint, error, ...inputProps }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        {...inputProps}
      />
      {message && (
        <p id={messageId} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </p>
      )}
    </div>
  );
}
