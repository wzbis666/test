import dayjs from 'dayjs';
import { generateId } from './id';
import type { Event, Recurrence, RecurrenceType, TagColor } from '../types';

const TAGS = new Set<TagColor>(['red', 'orange', 'blue', 'green', 'purple', 'gray']);
const RECURRENCE_TYPES = new Set<RecurrenceType>(['none', 'daily', 'weekly', 'monthly']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dayjs(value).format('YYYY-MM-DD') === value;
}

function isTime(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  return Number(match[1]) <= 23 && Number(match[2]) <= 59;
}

function normalizeRecurrence(value: unknown): Recurrence {
  if (!isRecord(value) || !RECURRENCE_TYPES.has(value.type as RecurrenceType)) {
    return { type: 'none', interval: 1 };
  }
  const interval = typeof value.interval === 'number' && Number.isInteger(value.interval)
    ? Math.min(99, Math.max(1, value.interval))
    : 1;
  return { type: value.type as RecurrenceType, interval };
}

function normalizeEvent(value: unknown, forceNewId = false): Event | null {
  if (!isRecord(value) || typeof value.title !== 'string' || !value.title.trim()) return null;
  if (!isDate(value.date) || !isTime(value.startTime) || !isTime(value.endTime)) return null;

  const isAllDay = typeof value.isAllDay === 'boolean' ? value.isAllDay : false;
  const endDate = value.endDate === undefined ? value.date : value.endDate;
  if (!isDate(endDate) || endDate < value.date) return null;
  if (!isAllDay && endDate === value.date && value.startTime >= value.endTime) return null;

  const now = Date.now();
  return {
    id: !forceNewId && typeof value.id === 'string' && value.id ? value.id : generateId(),
    title: value.title.trim(),
    date: value.date,
    startTime: isAllDay ? '00:00' : value.startTime,
    endTime: isAllDay ? '23:59' : value.endTime,
    tag: TAGS.has(value.tag as TagColor) ? value.tag as TagColor : 'gray',
    note: typeof value.note === 'string' ? value.note : '',
    isAllDay,
    endDate,
    recurrence: normalizeRecurrence(value.recurrence),
    reminderMinutes: typeof value.reminderMinutes === 'number' &&
      Number.isInteger(value.reminderMinutes) && value.reminderMinutes >= 0
      ? value.reminderMinutes
      : 0,
    completed: typeof value.completed === 'boolean' ? value.completed : false,
    createdAt: typeof value.createdAt === 'number' && Number.isFinite(value.createdAt)
      ? value.createdAt
      : now,
    updatedAt: forceNewId
      ? now
      : typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt)
        ? value.updatedAt
        : now,
  };
}

export function normalizeStoredEvents(value: unknown): Event[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const event = normalizeEvent(item);
    return event ? [event] : [];
  });
}

export function parseImportedEvents(value: unknown): Event[] {
  if (!Array.isArray(value)) throw new Error('Import data must be an array');
  return value.map((item) => {
    const event = normalizeEvent(item, true);
    if (!event) throw new Error('Import contains an invalid event');
    return event;
  });
}
