import { describe, expect, it } from 'vitest';
import { navigateDate, today } from './date';

describe('date utilities', () => {
  it.each([
    ['day', 1, '2026-01-31', '2026-02-01'],
    ['day', -1, '2026-03-01', '2026-02-28'],
    ['week', 1, '2026-12-28', '2027-01-04'],
    ['week', -1, '2027-01-04', '2026-12-28'],
    ['month', 1, '2026-01-31', '2026-02-28'],
    ['month', -1, '2026-03-31', '2026-02-28'],
  ] as const)('moves a %s view by one unit', (view, direction, input, expected) => {
    expect(navigateDate(input, view, direction)).toBe(expected);
  });

  it('uses the local calendar date instead of the UTC date', () => {
    const afterMidnight = new Date(2026, 7, 1, 0, 30);

    expect(today(afterMidnight)).toBe('2026-08-01');
  });
});
