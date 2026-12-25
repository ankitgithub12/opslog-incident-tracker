const WIDTH = 256;
const TOP = 10;
const BOTTOM = 34;

/** A smooth line through the values, oldest first. Needs at least two. Decorative: the figure above it is the data. */
export function TrendLine({ values }) {
  if (values.length < 2) return null;

  const highest = Math.max(...values);
  const range = highest - Math.min(...values) || 1;
  const points = values.map((value, index) => [
    Math.round((index / (values.length - 1)) * WIDTH),
    Math.round(TOP + ((highest - value) / range) * (BOTTOM - TOP)),
  ]);
  const line = points.slice(1).reduce((path, [x, y], index) => {
    const [fromX, fromY] = points[index];
    const middle = (fromX + x) / 2;
    return `${path} C ${middle} ${fromY}, ${middle} ${y}, ${x} ${y}`;
  }, `M ${points[0].join(' ')}`);
  const [endX, endY] = points.at(-1);

  return (
    <svg className="trend" viewBox="0 0 260 44" aria-hidden="true">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d3ede2" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#d3ede2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L ${WIDTH} 44 L 0 44 Z`} fill="url(#trend-fill)" />
      <path d={line} fill="none" stroke="#d3ede2" strokeWidth="2" strokeLinecap="round" />
      <circle cx={endX} cy={endY} r="4" fill="#f59e0b" stroke="#0a4e3c" strokeWidth="2" />
    </svg>
  );
}
