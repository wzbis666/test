import { describe, expect, it } from 'vitest';
import type { Event, Recurrence } from '../types';
import {
  getEventDisplayDate,
  getEventInstanceKey,
  getEventMinutesForDisplayDate,
  getEventsForDate,
  matchesRecurrence,
} from './recurrence';

function createEvent(
  date: string,
  recurrence: Recurrence = { type: 'none', interval: 1 },
  overrides: Partial<Event> = {},
): Event {
  return {
    id: 'event-1',
    title: '产品评审',
    date,
    startTime: '09:00',
    endTime: '10:00',
    tag: 'blue',
    note: '',
    isAllDay: false,
    endDate: date,
    recurrence,
    reminderMinutes: 0,
    completed: false,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('recurrence and per-day expansion', () => {
  it('returns one occurrence on the recurring series start date', () => {
    const event = createEvent('2026-08-03', { type: 'daily', interval: 1 });
    const result = getEventsForDate([event], '2026-08-03');

    expect(result).toHaveLength(1);
    expect(getEventInstanceKey(result[0]!)).toBe('event-1:2026-08-03');
  });

  it('expands a non-recurring multi-day event across its inclusive range', () => {
    const event = createEvent('2026-08-03', undefined, { endDate: '2026-08-05' });

    expect(getEventsForDate([event], '2026-08-02')).toHaveLength(0);
    expect(getEventsForDate([event], '2026-08-03')).toHaveLength(1);
    const lastDay = getEventsForDate([event], '2026-08-05');
    expect(lastDay).toHaveLength(1);
    expect(getEventDisplayDate(lastDay[0]!)).toBe('2026-08-05');
    expect(getEventsForDate([event], '2026-08-06')).toHaveLength(0);
  });

  it('calculates a timed multi-day event range for each displayed day', () => {
    const event = createEvent('2026-08-03', undefined, {
      startTime: '22:00',
      endTime: '08:00',
      endDate: '2026-08-04',
    });
    const firstDay = getEventsForDate([event], '2026-08-03')[0]!;
    const lastDay = getEventsForDate([event], '2026-08-04')[0]!;

    expect(getEventMinutesForDisplayDate(firstDay)).toEqual([22 * 60, 24 * 60]);
    expect(getEventMinutesForDisplayDate(lastDay)).toEqual([0, 8 * 60]);
  });

  it('repeats a multi-day event after its original end date', () => {
    const event = createEvent('2026-08-03', { type: 'weekly', interval: 1 }, {
      endDate: '2026-08-04',
    });
    const result = getEventsForDate([event], '2026-08-11');

    expect(matchesRecurrence(event, '2026-08-10')).toBe(true);
    expect(result).toHaveLength(1);
    expect(getEventInstanceKey(result[0]!)).toBe('event-1:2026-08-10');
    expect(getEventDisplayDate(result[0]!)).toBe('2026-08-11');
  });

  it('does not roll a monthly recurrence into a shorter month', () => {
    const event = createEvent('2026-01-31', { type: 'monthly', interval: 1 });

    expect(matchesRecurrence(event, '2026-02-28')).toBe(false);
    expect(matchesRecurrence(event, '2026-03-31')).toBe(true);
  });
});
