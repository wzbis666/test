import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseQuickAdd } from './parser';

describe('parseQuickAdd', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 30, 10, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('parses a relative date and Chinese period time', () => {
    expect(parseQuickAdd('明天下午3点产品评审')).toEqual({
      title: '产品评审',
      date: '2026-07-31',
      startTime: '15:00',
      endTime: '16:00',
      isAllDay: false,
    });
  });

  it('parses next-week dates without relying on another module side effect', () => {
    expect(parseQuickAdd('下周一 9点 站会')).toMatchObject({
      title: '站会',
      date: '2026-08-03',
      startTime: '09:00',
      endTime: '10:00',
    });
  });

  it('preserves an explicit time range', () => {
    expect(parseQuickAdd('产品评审 14:00-15:30')).toMatchObject({
      title: '产品评审',
      startTime: '14:00',
      endTime: '15:30',
    });
  });

  it('returns null for blank input', () => {
    expect(parseQuickAdd('   ')).toBeNull();
  });
});
