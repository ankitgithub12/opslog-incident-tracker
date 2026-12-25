import { Icon } from './Icon.jsx';

const STEPS = [
  { icon: 'mail', name: 'Enter your email', detail: 'The one you log in with' },
  { icon: 'move', name: 'Open the link', detail: 'We send it to your inbox' },
  { icon: 'lock', name: 'Choose a new password', detail: 'Then log in as usual' },
];

/** What happens during a password reset. Hidden from screen readers because the form explains it too. */
export function ResetPreview() {
  return (
    <div className="preview preview-workspace" aria-hidden="true">
      <div className="preview-title">
        <strong>How it works</strong>
        <span className="pill">3 steps</span>
      </div>
      <ul>
        {STEPS.map(({ icon, name, detail }) => (
          <li key={icon}>
            <span className="feature-icon">
              <Icon name={icon} size={18} />
            </span>
            <div>
              <strong>{name}</strong>
              <span className="detail">{detail}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
