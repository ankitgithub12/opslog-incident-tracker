import { STATUSES } from '../constants.js';

/** The four workflow stops, with the incident's current one marked. */
export function StatusRoute({ status }) {
  const stops = Object.keys(STATUSES);
  const current = stops.indexOf(status);

  return (
    <ol className="route route-across" aria-label="Progress">
      {stops.map((stop, index) => (
        <li
          key={stop}
          className={index < current ? 'passed' : undefined}
          aria-current={index === current ? 'step' : undefined}
        >
          <strong>{STATUSES[stop]}</strong>
        </li>
      ))}
    </ol>
  );
}
