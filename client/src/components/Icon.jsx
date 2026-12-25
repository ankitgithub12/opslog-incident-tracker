// Outline icons drawn on a 24 by 24 grid.
const PATHS = {
  dashboard: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  incident: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1',
  services: 'm12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
  logout: 'M14 4H5v16h9M10 12h11M17.5 8.5 21 12l-3.5 3.5',
  plus: 'M12 5v14M5 12h14',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20.5c.7-4 3.6-6 7.5-6s6.8 2 7.5 6',
  move: 'M4 12h15M13.5 6.5 19 12l-5.5 5.5',
  comment: 'M4 5h16v11h-8.5L7 20v-4H4z',
  back: 'M20 12H5M10.5 6.5 5 12l5.5 5.5',
};

/** Decorative only. Always put text beside it. */
export function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
