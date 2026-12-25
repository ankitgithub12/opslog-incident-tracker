import { Link } from 'react-router';

export function NotFound() {
  return (
    <>
      <title>Page not found | OpsLog</title>
      <h1>Page not found</h1>
      <p>
        Check the address, or <Link to="/">go to the dashboard</Link>.
      </p>
    </>
  );
}
