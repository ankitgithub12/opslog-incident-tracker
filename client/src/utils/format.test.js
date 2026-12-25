import { describe, expect, it } from 'vitest';
import { formatDuration, formatRelative } from './format.js';

describe('formatDuration', () => {
  it.each([
    [0, 'Under a minute'],
    [45, '45 min'],
    [60, '1 h'],
    [135, '2 h 15 min'],
    [1440, '1 d'],
    [3000, '2 d 2 h'],
  ])('shows %i minutes as "%s"', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-01-10T12:00:00Z').getTime();

  it.each([
    ['2026-01-10T11:59:40Z', 'just now'],
    ['2026-01-10T11:15:00Z', '45 min. ago'],
    ['2026-01-10T09:00:00Z', '3 hr. ago'],
    ['2026-01-09T10:00:00Z', 'yesterday'],
    ['2026-01-04T12:00:00Z', '6 days ago'],
  ])('shows %s as "%s"', (value, expected) => {
    expect(formatRelative(value, now)).toBe(expected);
  });
});
