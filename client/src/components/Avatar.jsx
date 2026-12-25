/** Someone's initials in a circle. Decorative, so always show their name nearby. */
export function Avatar({ name }) {
  const words = name.trim().split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words.at(-1)[0] : words[0].slice(0, 2);
  return (
    <span className="avatar" aria-hidden="true">
      {initials.toUpperCase()}
    </span>
  );
}
