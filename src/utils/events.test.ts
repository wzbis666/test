import { describe, expect, it } from 'vitest';
import { normalizeStoredEvents, parseImportedEvents } from './events';

const rawEvent = {
  id: 'existing-id',
  title: '产品评审',
  date: '2026-08-03',
  startTime: '09:00',
  endTime: '10:00',
  tag: 'blue',
  note: '',
  isAllDay: false,
  endDate: '2026-08-03',
  recurrence: { type: 'none', interval: 1 },
  reminderMinutes: 0,
  completed: true,
  createdAt: 1,
  updatedAt: 1,
};

describe('event data normalization', () => {
  it('assigns imported events new IDs and preserves user data', () => {
    const [event] = parseImportedEvents([rawEvent]);

    expect(event).toMatchObject({ title: '产品评审', completed: true });
    expect(event?.id).not.toBe(rawEvent.id);
  });

  it('rejects malformed imported records', () => {
    expect(() => parseImportedEvents([{ ...rawEvent, date: '2026-02-30' }])).toThrow();
    expect(() => parseImportedEvents([{ ...rawEvent, endTime: '08:00' }])).toThrow();
  });

  it('keeps valid stored records and drops malformed ones', () => {
    const events = normalizeStoredEvents([rawEvent, { title: 'broken' }]);

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: rawEvent.id, title: rawEvent.title });
  });

  it('allows a timed event to finish on a later date', () => {
    const [event] = parseImportedEvents([{
      ...rawEvent,
      startTime: '22:00',
      endTime: '08:00',
      endDate: '2026-08-04',
    }]);

    expect(event).toMatchObject({ startTime: '22:00', endTime: '08:00' });
  });
});
