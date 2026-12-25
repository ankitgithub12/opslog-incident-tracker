import { Link } from 'react-router';
import { Icon } from './Icon.jsx';

export function ReportButton() {
  return (
    <Link to="/incidents/new" className="button">
      <Icon name="plus" />
      Report an incident
    </Link>
  );
}
