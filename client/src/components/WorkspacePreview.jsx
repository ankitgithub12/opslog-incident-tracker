import { Icon } from './Icon.jsx';

const FEATURES = [
  { icon: 'clock', name: 'On-call rotation', detail: 'Auto-assign SEV1 & SEV2 responders' },
  { icon: 'bolt', name: 'Live incident timeline', detail: 'Slack alerts & real-time status updates' },
  { icon: 'document', name: 'Root cause reviews', detail: 'Structured 5-Whys postmortem drafts' },
];

/** A sample workspace for the registration page. Hidden from screen readers because it isn't real. */
export function WorkspacePreview() {
  return (
    <div className="preview preview-workspace" aria-hidden="true">
      <div className="preview-title">
        <span className="tag">WORKSPACE</span>
        <strong>Payments &amp; Platform</strong>
        <span className="pill">Ready</span>
      </div>
      <ul>
        {FEATURES.map(({ icon, name, detail }) => (
          <li key={icon}>
            <span className={`feature-icon feature-${icon}`}>
              <Icon name={icon} size={18} />
            </span>
            <div>
              <strong>{name}</strong>
              <span className="detail">{detail}</span>
            </div>
            <Icon name="check" size={18} />
          </li>
        ))}
      </ul>
    </div>
  );
}
