import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseQuickAdd } from './parser';

describe('parseQuickAdd', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 10, 0));
  });

  afterEach(() => vi.useRealTimers());

  it('parses a relative date and afternoon time', () => {
    expect(parseQuickAdd('明天下午3点产品评审')).toMatchObject({
      title: '产品评审',
      date: '2026-08-04',
      startTime: '15:00',
      endTime: '16:00',
    });
  });

  it.each([
    ['晚上8点健身', '20:00', '21:00'],
    ['中午12点午餐', '12:00', '13:00'],
    ['上午12点发布', '00:00', '01:00'],
    ['晚上18点聚餐', '18:00', '19:00'],
  ])('normalizes Chinese period time in %s', (input, startTime, endTime) => {
    expect(parseQuickAdd(input)).toMatchObject({ startTime, endTime });
  });

  it('rejects invalid and reversed explicit time ranges', () => {
    expect(parseQuickAdd('评审 25:00-26:00')).toBeNull();
    expect(parseQuickAdd('评审 16:00-15:00')).toBeNull();
  });
});
