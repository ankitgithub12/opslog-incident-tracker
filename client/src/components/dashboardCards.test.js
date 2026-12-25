import { describe, expect, it } from 'vitest';
import { reviewState } from './Reviews.jsx';
import { countByDay } from './WeekChart.jsx';

const now = new Date(2026, 0, 10, 12);

describe('countByDay', () => {
  it('counts by local day, oldest first, and ignores older times', () => {
    const times = [new Date(2026, 0, 10, 0, 5), new Date(2026, 0, 4, 23), new Date(2026, 0, 4, 1), new Date(2026, 0, 3, 23)];
    const days = countByDay(times, now);

    expect(days.map(({ count }) => count)).toEqual([2, 0, 0, 0, 0, 0, 1]);
    expect(days.at(-1).name).toBe('Saturday');
  });
});

describe('reviewState', () => {
  it.each([
    [9, 'Draft ready'],
    [7, 'Due today'],
    [6, 'Overdue'],
  ])('describes an incident fixed on day %i as "%s"', (day, label) => {
    expect(reviewState(new Date(2026, 0, day, 15), now).label).toBe(label);
  });
});
