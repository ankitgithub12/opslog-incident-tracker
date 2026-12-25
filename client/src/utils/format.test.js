import { describe, expect, it } from 'vitest';
import { formatDuration } from './format.js';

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
