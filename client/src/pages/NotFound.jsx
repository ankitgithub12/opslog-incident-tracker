import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader.jsx';

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <p>
        Check the address, or <Link to="/">go to the dashboard</Link>.
      </p>
    </>
  );
}
