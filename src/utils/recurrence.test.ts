import { describe, expect, it } from 'vitest';
import type { Event, Recurrence } from '../types';
import {
  formatRecurrence,
  getRecurringInstances,
  matchesRecurrence,
} from './recurrence';

function createEvent(
  date: string,
  recurrence: Recurrence,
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

describe('recurrence', () => {
  it('matches daily intervals only on scheduled days', () => {
    const event = createEvent('2026-08-01', { type: 'daily', interval: 2 });

    expect(matchesRecurrence(event, '2026-08-03')).toBe(true);
    expect(matchesRecurrence(event, '2026-08-04')).toBe(false);
    expect(matchesRecurrence(event, '2026-07-31')).toBe(false);
  });

  it('matches weekly intervals across month boundaries', () => {
    const event = createEvent('2026-07-27', { type: 'weekly', interval: 2 });

    expect(matchesRecurrence(event, '2026-08-10')).toBe(true);
    expect(matchesRecurrence(event, '2026-08-03')).toBe(false);
  });

  it('does not roll a monthly recurrence into a shorter month', () => {
    const event = createEvent('2026-01-31', { type: 'monthly', interval: 1 });

    expect(matchesRecurrence(event, '2026-02-28')).toBe(false);
    expect(matchesRecurrence(event, '2026-03-31')).toBe(true);
  });

  it('does not expand the original start date a second time', () => {
    const event = createEvent('2026-08-01', { type: 'daily', interval: 1 });

    expect(getRecurringInstances([event], '2026-08-01')).toEqual([]);
    expect(getRecurringInstances([event], '2026-08-02')).toEqual([
      expect.objectContaining({
        id: 'event-1',
        _instanceDate: '2026-08-02',
        _isVirtual: true,
      }),
    ]);
  });

  it('formats recurrence labels from date-only values', () => {
    const event = createEvent('2026-08-03', { type: 'weekly', interval: 1 });

    expect(formatRecurrence(event)).toBe('每周一');
  });
});
