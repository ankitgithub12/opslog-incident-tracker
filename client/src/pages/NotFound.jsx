import { Link } from 'react-router';

export function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        Check the address, or <Link to="/">go to the dashboard</Link>.
      </p>
    </>
  );
}
