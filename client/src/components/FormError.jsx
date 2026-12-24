/** The message for a failed form. The element stays in the page so screen readers announce changes. */
export function FormError({ error }) {
  return (
    <div role="alert" className="form-error">
      {error?.message}
    </div>
  );
}
