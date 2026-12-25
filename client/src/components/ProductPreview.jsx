import { Avatar } from './Avatar.jsx';
import { SeverityBadge } from './SeverityBadge.jsx';
import { StatusRoute } from './StatusRoute.jsx';

/** A sample incident for the login page. Hidden from screen readers because it isn't real data. */
export function ProductPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="preview-title">
        <SeverityBadge severity="SEV1" />
        <strong>Card payments failing</strong>
      </div>
      <StatusRoute status="investigating" />
      <div className="preview-entry">
        <Avatar name="Meera Nair" />
        <div>
          <strong>Meera Nair</strong> commented
          <span className="preview-time">2 min. ago</span>
          <p>The payment provider confirms slow responses.</p>
        </div>
      </div>
      <div className="preview-entry">
        <Avatar name="Vikram Shah" />
        <div>
          <strong>Vikram Shah</strong> reported the incident
          <span className="preview-time">6 min. ago</span>
        </div>
      </div>
    </div>
  );
}
