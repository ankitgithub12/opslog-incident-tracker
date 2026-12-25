import { describe, expect, it } from 'vitest';
import { onCallShifts } from './onCall.js';

const team = [{ name: 'Asha' }, { name: 'Meera' }, { name: 'Vikram' }];
const names = (now) => onCallShifts(team, 4, new Date(now).getTime()).map(({ user }) => user.name);

describe('onCallShifts', () => {
  it('gives each person one day in turn', () => {
    const [first, second, third, fourth] = names('2026-01-10T13:00:00Z');

    expect(new Set([first, second, third]).size).toBe(3);
    expect(fourth).toBe(first);
  });

  it('changes over at 12:30 UTC', () => {
    const before = names('2026-01-10T12:29:00Z');
    const after = names('2026-01-10T12:30:00Z');

    expect(after[0]).toBe(before[1]);
    expect(names('2026-01-11T12:29:00Z')).toEqual(after);
  });

  it('returns nothing for an empty team', () => {
    expect(onCallShifts([], 7)).toEqual([]);
  });
});
