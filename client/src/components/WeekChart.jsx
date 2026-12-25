const DAYS = 7;
const TALLEST = 64;
const SHORTEST = 8;

const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' });

/** Counts times by local calendar day, for today and the six days before it. */
export function countByDay(times, now = new Date()) {
  return Array.from({ length: DAYS }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1 - index));
    const count = times.filter((time) => new Date(time).toDateString() === date.toDateString()).length;
    return { name: weekday.format(date), count };
  });
}

/** Bars showing how many incidents were resolved each day. Today's bar is amber. */
export function WeekChart({ days }) {
  const most = Math.max(...days.map(({ count }) => count), 1);

  return (
    <ol className="week" aria-label="Daily resolved incidents">
      {days.map(({ name, count }) => (
        <li key={name} className={count === 0 ? 'none' : undefined}>
          <span>{count}</span>
          <span
            className={count === most ? 'week-bar most' : 'week-bar'}
            style={{ height: Math.max(SHORTEST, (count / most) * TALLEST) }}
          />
          <abbr title={name}>{name[0]}</abbr>
        </li>
      ))}
    </ol>
  );
}
