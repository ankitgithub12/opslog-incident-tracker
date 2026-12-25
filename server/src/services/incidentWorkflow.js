import { STATUSES } from '../constants.js';

/** Incidents move forward one step at a time, in the order of STATUSES. */
export function canTransition(from, to) {
  return STATUSES.includes(from) && STATUSES.indexOf(to) === STATUSES.indexOf(from) + 1;
}
