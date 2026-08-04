import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek);

export interface ParsedEvent {
  title: string;
  date: string;       // YYYY-MM-DD
  startTime: string;   // HH:mm
  endTime: string;     // HH:mm
  isAllDay: boolean;    // 是否为全天事件
}

/**
 * 简易中文自然语言解析器
 *
 * 支持格式：
 *   "明天 9点 开会"           → 明天 09:00-10:00
 *   "下午3点产品评审"          → 今天 15:00-16:00
 *   "周三 14:00 周会"          → 本周三 14:00-15:00
 *   "产品评审 14:00-15:30"    → 今天 14:00-15:30
 *   "后天 10:00 面试"          → 后天 10:00-11:00
 *   "下周一 9点 站会"          → 下周一 09:00-10:00
 *   "今天下午4点半健身"         → 今天 16:30-17:30
 *   "7月25日 全天 团建"        → 7月25日 09:00-18:00
 */

export function parseQuickAdd(input: string): ParsedEvent | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let dateStr = dayjs().format('YYYY-MM-DD');
  let startTime = '09:00';
  let endTime = '10:00';
  let isAllDay = false;
  let title = trimmed;

  // —— date patterns ——
  const datePatterns: [RegExp, (m: RegExpMatchArray) => dayjs.Dayjs][] = [
    // "明天" → today + 1
    [/明天/, () => dayjs().add(1, 'day')],
    // "后天" → today + 2
    [/后天/, () => dayjs().add(2, 'day')],
    // "今天"
    [/今天/, () => dayjs()],
    // "下周一/二/三/四/五/六/日/天" → next week
    [/下周(一|二|三|四|五|六|[日天])/, (m) => {
      const map: Record<string, number> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };
      const target = map[m[1]] ?? 1;
      return dayjs().isoWeekday(target + 7);
    }],
    // "周一/二/三/四/五/六/日/天" → this week
    [/周(一|二|三|四|五|六|[日天])/, (m) => {
      const map: Record<string, number> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };
      const target = map[m[1]] ?? 1;
      const today = dayjs();
      const current = today.isoWeekday();
      if (target > current) return today.isoWeekday(target);
      return today.isoWeekday(target + 7); // already passed this week → next week
    }],
    // "MM月DD日"
    [/(\d{1,2})月(\d{1,2})[日号]/, (m) => {
      const month = parseInt(m[1]!);
      const d = parseInt(m[2]!);
      return dayjs().month(month - 1).date(d);
    }],
  ];

  // Extract date from input
  for (const [pattern, fn] of datePatterns) {
    const match = trimmed.match(pattern);
    if (match) {
      dateStr = fn(match).format('YYYY-MM-DD');
      title = title.replace(match[0], '').trim();
      break;
    }
  }

  // —— time patterns ——
  // "HH:mm-HH:mm" or "HH:mm~HH:mm" or "H:mm-H:mm"
  const timeRangeMatch = title.match(/(\d{1,2}):(\d{2})\s*[-~至到]\s*(\d{1,2}):(\d{2})/);
  if (timeRangeMatch) {
    const startHour = Number(timeRangeMatch[1]);
    const startMinute = Number(timeRangeMatch[2]);
    const endHour = Number(timeRangeMatch[3]);
    const endMinute = Number(timeRangeMatch[4]);
    if (startHour > 23 || endHour > 23 || startMinute > 59 || endMinute > 59) return null;
    const pad = (n: number) => String(n).padStart(2, '0');
    startTime = `${pad(startHour)}:${pad(startMinute)}`;
    endTime = `${pad(endHour)}:${pad(endMinute)}`;
    if (startTime >= endTime) return null;
    title = title.replace(timeRangeMatch[0], '').trim();
    return { title, date: dateStr, startTime, endTime, isAllDay };
  }

  // "下午3点" or "下午3点半" or "下午三点" or "下午3:30" or "3pm" style
  // "下午 3 点 半" / "下午3:30" / "下午3点半" / "下午三点半"
  const cnDigits: Record<string, number> = {
    '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5,
    '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '零': 0,
  };

  // "X点" or "X点半" or "X:30"
  const timeMatch = title.match(/(上午|早上|早晨|中午|下午|傍晚|晚上)?\s*(\d{1,2}|[一二两三四五六七八九十])\s*[点:：]\s*(\d{1,2}|半)?/);
  if (timeMatch) {
    let hour = 0;
    const hourStr = timeMatch[2]!;
    if (cnDigits[hourStr] !== undefined) {
      hour = cnDigits[hourStr]!;
    } else {
      hour = parseInt(hourStr);
    }

    // Handle "半"
    const minStr = timeMatch[3];
    let minutes = 0;
    if (minStr === '半') minutes = 30;
    else if (minStr) minutes = parseInt(minStr);

    if (hour > 23 || minutes > 59) return null;
    const period = timeMatch[1];
    if (period === '上午' || period === '早上' || period === '早晨') {
      if (hour === 12) hour = 0;
    } else if (period === '中午') {
      if (hour < 11) hour += 12;
    } else if (period && hour < 12) {
      hour += 12;
    }
    if (hour > 23) return null;

    const pad = (n: number) => String(n).padStart(2, '0');
    startTime = pad(hour) + ':' + pad(minutes);
    const endMinutes = Math.min(hour * 60 + minutes + 60, 23 * 60 + 59);
    endTime = pad(Math.floor(endMinutes / 60)) + ':' + pad(endMinutes % 60);
    if (startTime >= endTime) return null;

    title = title.replace(timeMatch[0], '').trim();
  }

  // "全天" or "整天"
  if (title.includes('全天') || title.includes('整天')) {
    isAllDay = true;
    startTime = '00:00';
    endTime = '23:59';
    title = title.replace(/[全整]天/, '').trim();
  }

  // Clean up remaining separators
  title = title.replace(/^[,，、\s]+|[,，、\s]+$/g, '').replace(/\s+/g, ' ');

  if (!title) title = '未命名日程';

  return { title, date: dateStr, startTime, endTime, isAllDay };
}
