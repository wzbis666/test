import dayjs from 'dayjs';
import { timeToMinutes } from './date';
import type { Event } from '../types';

export interface ExpandedEvent extends Event {
  _instanceDate: string;
  _displayDate: string;
  _isVirtual: boolean;
}

export function isExpandedEvent(event: Event): event is ExpandedEvent {
  const candidate = event as Partial<ExpandedEvent>;
  return typeof candidate._instanceDate === 'string' &&
    typeof candidate._displayDate === 'string';
}

export function getEventInstanceKey(event: Event): string {
  return isExpandedEvent(event) ? `${event.id}:${event._instanceDate}` : event.id;
}

export function getEventDisplayDate(event: Event): string {
  return isExpandedEvent(event) ? event._displayDate : event.date;
}

export function getEventOccurrenceDate(event: Event): string {
  return isExpandedEvent(event) ? event._instanceDate : event.date;
}

/** 返回事件在当前显示日期内占用的分钟区间。 */
export function getEventMinutesForDisplayDate(event: Event): [number, number] {
  const occurrenceStart = dayjs(getEventOccurrenceDate(event));
  const durationDays = Math.max(0, dayjs(event.endDate).diff(dayjs(event.date), 'day'));
  const occurrenceEnd = occurrenceStart.add(durationDays, 'day').format('YYYY-MM-DD');
  const displayDate = getEventDisplayDate(event);
  const startMinutes = displayDate === occurrenceStart.format('YYYY-MM-DD')
    ? timeToMinutes(event.startTime)
    : 0;
  const endMinutes = displayDate === occurrenceEnd
    ? timeToMinutes(event.endTime)
    : 24 * 60;
  return [startMinutes, endMinutes];
}

/** 判断某一天是否是重复日程的开始日期。 */
export function matchesRecurrence(event: Event, targetDate: string): boolean {
  const { recurrence, date: eventDate } = event;
  if (recurrence.type === 'none') return false;

  const start = dayjs(eventDate);
  const target = dayjs(targetDate);
  if (target.isBefore(start, 'day')) return false;

  const interval = Math.max(1, recurrence.interval);
  const diffDays = target.diff(start, 'day');

  switch (recurrence.type) {
    case 'daily':
      return diffDays % interval === 0;
    case 'weekly':
      return diffDays % (interval * 7) === 0;
    case 'monthly': {
      if (start.date() !== target.date()) return false;
      const monthDiff =
        (target.year() - start.year()) * 12 +
        (target.month() - start.month());
      return monthDiff >= 0 && monthDiff % interval === 0;
    }
  }
}

/**
 * 返回目标日期上可见的所有事件。
 * 跨日事件按闭区间展开；重复跨日事件保留每次 occurrence 的开始日期。
 */
export function getEventsForDate(events: Event[], targetDate: string): Event[] {
  const target = dayjs(targetDate);

  return events.flatMap((event) => {
    const start = dayjs(event.date);
    const end = dayjs(event.endDate || event.date);
    const durationDays = Math.max(0, end.diff(start, 'day'));

    if (event.recurrence.type === 'none') {
      const isVisible = !target.isBefore(start, 'day') && !target.isAfter(end, 'day');
      if (!isVisible) return [];
      if (targetDate === event.date) return [event];
      return [{
        ...event,
        _instanceDate: event.date,
        _displayDate: targetDate,
        _isVirtual: true,
      } satisfies ExpandedEvent];
    }

    const instances: ExpandedEvent[] = [];
    for (let offset = 0; offset <= durationDays; offset += 1) {
      const occurrenceStart = target.subtract(offset, 'day');
      const instanceDate = occurrenceStart.format('YYYY-MM-DD');
      if (!matchesRecurrence(event, instanceDate)) continue;

      instances.push({
        ...event,
        _instanceDate: instanceDate,
        _displayDate: targetDate,
        _isVirtual: instanceDate !== event.date || targetDate !== event.date,
      });
    }
    return instances;
  });
}

/** 将重复规则转为可读文本，如“每天”、“每周三”、“每月15日”。 */
export function formatRecurrence(event: Event): string {
  const { recurrence, date } = event;
  if (recurrence.type === 'none') return '';
  const prefix = recurrence.interval > 1 ? `每${recurrence.interval}` : '每';

  switch (recurrence.type) {
    case 'daily':
      return recurrence.interval === 1 ? '每天' : `${prefix}天`;
    case 'weekly': {
      const weekNames = ['日', '一', '二', '三', '四', '五', '六'];
      const dayName = weekNames[dayjs(date).day()]!;
      return recurrence.interval === 1 ? `每周${dayName}` : `${prefix}周${dayName}`;
    }
    case 'monthly': {
      const dayOfMonth = dayjs(date).date();
      return recurrence.interval === 1
        ? `每月${dayOfMonth}日`
        : `${prefix}个月${dayOfMonth}日`;
    }
  }
}
