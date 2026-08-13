import dayjs from 'dayjs';

export interface ParsedEvent {
  title: string;
  date: string;       // YYYY-MM-DD
  startTime: string;   // HH:mm
  endTime: string;     // HH:mm
  isAllDay: boolean;    // 是否为全天事件
}

const periodMap: Record<string, 'am' | 'noon' | 'pm'> = {
  '凌晨': 'am', '上午': 'am', '早上': 'am', '早晨': 'am',
  '中午': 'noon', '下午': 'pm', '傍晚': 'pm', '晚上': 'pm',
};

const cnDigits: Record<string, number> = {
  '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5,
  '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '零': 0,
};

function parseNumber(value: string): number {
  if (/^\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (value.includes('十')) {
    const [tens, ones] = value.split('十');
    return (tens ? (cnDigits[tens] ?? 0) : 1) * 10 + (ones ? (cnDigits[ones] ?? 0) : 0);
  }
  return cnDigits[value] ?? 0;
}

const parseHour = (value: string) => parseNumber(value);
const parseMinutes = (value?: string) => {
  if (!value || value === '整') return 0;
  if (value === '半') return 30;
  if (value === '一刻') return 15;
  if (value === '三刻') return 45;
  return parseNumber(value.replace(/分$/, ''));
};
const applyPeriod = (hour: number, period?: string) => {
  const kind = period ? periodMap[period] : undefined;
  if (kind === 'am') return hour === 12 ? 0 : hour;
  if (kind === 'noon') return hour > 0 && hour < 11 ? hour + 12 : hour;
  if (kind === 'pm') return hour < 12 ? hour + 12 : hour;
  return hour;
};
const formatTime = (hour: number, minutes: number) =>
  `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
const minutesToTime = (minutes: number) => formatTime(Math.floor(minutes / 60) % 24, minutes % 60);

function parseDuration(value: string): number {
  if (/^半个?小时$/.test(value)) return 30;
  if (/个半小时$/.test(value)) {
    const amount = value.match(/\d+(?:\.\d+)?|[一二两三四五六七八九十]+/)?.[0];
    return (amount ? parseNumber(amount) : 0) * 60 + 30;
  }
  const amount = value.match(/\d+(?:\.\d+)?|[一二两三四五六七八九十]+/)?.[0];
  const numeric = amount ? parseNumber(amount) : 0;
  if (!numeric) return 0;
  if (value.includes('分钟')) return numeric;
  return numeric * 60 + (/半$/.test(value) ? 30 : 0);
}

interface ClockToken {
  index: number;
  end: number;
  period?: string;
  hour: number;
  minute: number;
}

interface TaskSpec {
  title: string;
  date?: string;
  start?: ClockToken;
  end?: ClockToken;
  duration?: number;
}

interface DateExtraction {
  date: string;
  text: string;
}

const periodSource = '(凌晨|上午|早上|早晨|中午|下午|傍晚|晚上)?';
const hourSource = '(\\d{1,2}|[一二两三四五六七八九十]{1,3})';
const minuteSource = '(\\d{1,2}(?:分)?|[一二两三四五六七八九十]{1,3}分|半|一刻|三刻|整)?';
const clockSource = `${periodSource}\\s*${hourSource}\\s*(?:点|时|[:：])\\s*${minuteSource}`;
const durationSource = '(半个?小时|(?:\\d+(?:\\.\\d+)?|[一二两三四五六七八九十]+)个半小时|(?:\\d+(?:\\.\\d+)?|[一二两三四五六七八九十]+)(?:个)?小时半?|(?:\\d+|[一二两三四五六七八九十]+)分钟)';
const sequenceConnectorSource = '(?:然后|接着|随后|再(?!次|度|版|现|见|说|试|三))';

function normalizeScheduleText(input: string): string {
  return input.trim().replace(
    /(凌晨|上午|早上|早晨|中午|下午|傍晚|晚上)\s*亮点(?=[^，,；;。]*(?:后|开始|先|去|做))/,
    '$1两点'
  );
}

export function isSequentialScheduleText(input: string): boolean {
  const normalized = normalizeScheduleText(input);
  const totalConstraintCount = extractClocks(normalized).length +
    Array.from(normalized.matchAll(new RegExp(durationSource, 'g'))).length;
  const hasSequenceConnector = Array.from(normalized.matchAll(new RegExp(sequenceConnectorSource, 'g'))).some(match => {
    const left = normalized.slice(0, match.index).trim();
    const right = normalized.slice(match.index! + match[0].length).trim();
    return cleanTaskTitle(left).length > 0 && cleanTaskTitle(right).length > 0 &&
      (extractClocks(left).length > 0 || new RegExp(durationSource).test(left));
  });
  const hasClauseSeparator = /[，,；;]/.test(normalized);
  const clauses = normalized.split(/[，,；;]/).map(item => item.trim()).filter(Boolean);
  const timedClauseCount = clauses.filter(item =>
    extractClocks(item).length > 0 || new RegExp(durationSource).test(item)
  ).length;
  const hasDelimitedConnector = new RegExp(`(?:[，,；;。]\\s*|\\s+)${sequenceConnectorSource}`).test(normalized);
  return (hasSequenceConnector && (totalConstraintCount >= 2 || hasDelimitedConnector)) ||
    (hasClauseSeparator && timedClauseCount >= 2);
}

function extractDate(input: string, defaultDate: string): DateExtraction | null {
  let date = dayjs(defaultDate);
  if (!date.isValid()) date = dayjs();
  const baseDate = date;
  let match: RegExpMatchArray | null = null;

  if ((match = input.match(/明天/))) {
    date = baseDate.add(1, 'day');
  } else if ((match = input.match(/后天/))) {
    date = baseDate.add(2, 'day');
  } else if ((match = input.match(/今天/))) {
    date = baseDate;
  } else if ((match = input.match(/下周(一|二|三|四|五|六|[日天])/))) {
    const target = weekdayNumber(match[1]!);
    const current = isoWeekday(baseDate);
    date = baseDate.add(target + 7 - current, 'day');
  } else if ((match = input.match(/周(一|二|三|四|五|六|[日天])/))) {
    const target = weekdayNumber(match[1]!);
    const current = isoWeekday(baseDate);
    date = baseDate.add(target > current ? target - current : target + 7 - current, 'day');
  } else if ((match = input.match(/(\d{1,2})月(\d{1,2})[日号]/))) {
    const month = parseInt(match[1]!);
    const day = parseInt(match[2]!);
    const candidate = baseDate.month(month - 1).date(day);
    if (month < 1 || month > 12 || candidate.month() !== month - 1 || candidate.date() !== day) return null;
    date = candidate;
  }

  return {
    date: date.format('YYYY-MM-DD'),
    text: match ? input.replace(match[0], '').trim() : input.trim(),
  };
}

function weekdayNumber(value: string): number {
  return value === '日' || value === '天' ? 7 : cnDigits[value] ?? 1;
}

function isoWeekday(value: dayjs.Dayjs): number {
  return value.day() === 0 ? 7 : value.day();
}

function extractClocks(text: string): ClockToken[] {
  const matches: ClockToken[] = [];
  for (const match of text.matchAll(new RegExp(clockSource, 'g'))) {
    const before = text[match.index! - 1] ?? '';
    const after = text[match.index! + match[0].length] ?? '';
    if (!match[1] && match[2] === '一' && /[\u3400-\u9fff]/.test(before) &&
        !/[到至从自于]/.test(before) && /[\u3400-\u9fff]/.test(after)) continue;
    matches.push({
      index: match.index!,
      end: match.index! + match[0].length,
      period: match[1],
      hour: parseHour(match[2]!),
      minute: parseMinutes(match[3]),
    });
  }
  return matches;
}

function resolveClock(clock: ClockToken, reference?: number, inheritedPeriod?: string): number | null {
  if (clock.hour < 0 || clock.hour > 23 || clock.minute < 0 || clock.minute > 59) return null;
  const explicitPeriod = clock.period ?? inheritedPeriod;
  if (explicitPeriod && clock.hour > 12) return null;
  if (explicitPeriod === '晚上' && clock.hour === 12) return null;
  const hour = applyPeriod(clock.hour, explicitPeriod);
  let value = hour * 60 + clock.minute;
  if (!clock.period && reference !== undefined) {
    while (value < reference && value + 12 * 60 < 24 * 60) value += 12 * 60;
  }
  return value >= 0 && value < 24 * 60 && (reference === undefined || value >= reference) ? value : null;
}

function cleanTaskTitle(text: string): string {
  const clocks = extractClocks(text);
  let withoutClocks = '';
  let cursor = 0;
  for (const clock of clocks) {
    withoutClocks += text.slice(cursor, clock.index);
    cursor = clock.end;
  }
  withoutClocks += text.slice(cursor);
  return withoutClocks
    .replace(new RegExp(`(?:花|用|持续)?\\s*${durationSource}`, 'g'), '')
    .replace(/今天|明天|后天|下周[一二三四五六日天]|周[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]/g, '')
    .replace(/^(?:先|然后|接着|随后|从|自|于|到|至|[-~])\s*/, '')
    .replace(/\s*(?:开始|结束|到|至|[-~])\s*$/, '')
    .replace(/^[，,、\s]+|[，,、\s]+$/g, '')
    .replace(/\s+/g, ' ');
}

function parseTaskClause(clause: string): TaskSpec[] | null {
  const durationMatch = clause.match(new RegExp(durationSource));
  if (durationMatch?.index !== undefined) {
    const durationEnd = durationMatch.index + durationMatch[0].length;
    const afterDuration = clause.slice(durationEnd).trim();
    const trailingClocks = extractClocks(afterDuration);
    const hasFollowingEndTask = trailingClocks.length === 1 &&
      /(?:到|至)\s*$/.test(afterDuration.slice(0, trailingClocks[0]!.index));
    if (hasFollowingEndTask) {
      const first = parseTaskClause(clause.slice(0, durationEnd));
      const endTitle = cleanTaskTitle(afterDuration);
      if (first?.length === 1 && !endTitle) {
        first[0]!.end = trailingClocks[0];
        return first;
      }
      const second = parseTaskClause(afterDuration);
      return first && second ? [...first, ...second] : null;
    }
  }

  const clocks = extractClocks(clause);
  const duration = durationMatch ? parseDuration(durationMatch[0]) : undefined;
  let start: ClockToken | undefined;
  let end: ClockToken | undefined;

  if (clocks.length >= 2 && /(?:到|至|[-~])/.test(clause.slice(clocks[0]!.end, clocks[1]!.index))) {
    start = clocks[0];
    end = clocks[1];
  } else if (clocks.length === 1) {
    const beforeClock = clause.slice(0, clocks[0]!.index);
    const afterClock = clause.slice(clocks[0]!.end);
    if (/(?:到|至|截止|结束)\s*$/.test(beforeClock) || /^\s*(?:结束|截止)\s*$/.test(afterClock)) end = clocks[0];
    else start = clocks[0];
  } else if (clocks.length > 1) {
    return null;
  }

  let title = cleanTaskTitle(clause);
  if (!title && end && /(?:结束|截止)/.test(clause)) title = '结束';
  if (!title || (!start && !end && !duration)) return null;
  return [{ title, start, end, duration }];
}

function parseSequentialSchedule(input: string, defaultDate: string): ParsedEvent[] | null {
  const normalized = normalizeScheduleText(input);
  let tail = normalized;
  let activeDate = defaultDate;
  let cursor: number | undefined;
  let inheritedPeriod: string | undefined;
  const initialSpecs: TaskSpec[] = [];
  const contextMatch = tail.match(/^(.+?(?<!然)后(?!天))(.+)$/);
  if (contextMatch) {
    const prefixDate = extractDate(contextMatch[1]!.slice(0, -1).trim(), defaultDate);
    if (!prefixDate) return null;
    const prefix = prefixDate.text;
    const contextClocks = extractClocks(prefix);
    const hasDuration = new RegExp(durationSource).test(prefix);
    const hasRange = contextClocks.length >= 2 &&
      /(?:到|至|[-~])/.test(prefix.slice(contextClocks[0]!.end, contextClocks[1]!.index));
    if (hasDuration || hasRange) {
      activeDate = prefixDate.date;
      const prefixSpecs = parseTaskClause(prefix);
      if (!prefixSpecs) return null;
      initialSpecs.push(...prefixSpecs.map(spec => ({ ...spec, date: activeDate })));
      tail = contextMatch[2]!.trim();
    } else if (contextClocks.length > 0 && /(?:开完会|会议结束|下课|下班|结束)$/.test(prefix)) {
      activeDate = prefixDate.date;
      const anchor = contextClocks.at(-1)!;
      const anchorMinutes = resolveClock(anchor);
      if (anchorMinutes === null) return null;
      cursor = anchorMinutes;
      inheritedPeriod = anchor.period;
      tail = contextMatch[2]!.trim();
    }
  }

  const clauses = tail.split(new RegExp(`(?:[，,；;。]+|\\s*${sequenceConnectorSource}\\s*)`)).map(item => item.trim()).filter(Boolean);
  if (clauses.length === 0) return null;

  const specs: TaskSpec[] = [...initialSpecs];
  for (const clause of clauses) {
    const hasExplicitDate = /今天|明天|后天|下周[一二三四五六日天]|周[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]/.test(clause);
    const clauseDate = extractDate(clause, hasExplicitDate ? defaultDate : activeDate);
    if (!clauseDate) return null;
    activeDate = clauseDate.date;
    const parsedClause = parseTaskClause(clauseDate.text);
    if (!parsedClause) return null;
    for (const spec of parsedClause) {
      if (/^(?:持续|直到|截止|结束)$/.test(spec.title) && spec.end && !spec.start && !spec.duration && specs.length > 0) {
        specs.at(-1)!.end = spec.end;
      } else {
        specs.push({ ...spec, date: activeDate });
      }
    }
  }
  if (specs.length === 0) return null;

  const parsed: ParsedEvent[] = [];
  let previousDate: string | undefined;
  for (let index = 0; index < specs.length; index++) {
    const spec = specs[index]!;
    const specDate = spec.date ?? defaultDate;
    const sameDate = previousDate === undefined || previousDate === specDate;
    const reference = sameDate ? cursor : undefined;
    const period = sameDate ? inheritedPeriod : undefined;
    const start = spec.start ? resolveClock(spec.start, reference, period) : reference;
    if (start === undefined || start === null) return null;
    const nextStart = specs[index + 1]?.start;
    const nextIsSameDate = specs[index + 1]?.date === specDate;
    const explicitEnd = spec.end
      ? resolveClock(spec.end, start, spec.start?.period ?? period)
      : undefined;
    const followingStart = nextStart && nextIsSameDate ? resolveClock(nextStart, start, period) : undefined;
    if ((spec.end && explicitEnd === null) || (nextStart && followingStart === null)) return null;
    const end = explicitEnd !== undefined
      ? explicitEnd
      : spec.duration
        ? start + spec.duration
        : followingStart !== undefined && followingStart !== null
          ? Math.min(start + 60, followingStart)
          : start + 60;
    if (end === null) return null;
    if (spec.duration && spec.end && end !== start + spec.duration) return null;
    if (end <= start || end >= 24 * 60) return null;
    parsed.push({ title: spec.title, date: specDate, startTime: minutesToTime(start), endTime: minutesToTime(end), isAllDay: false });
    cursor = end;
    inheritedPeriod = spec.start?.period ?? period;
    previousDate = specDate;
  }

  return parsed;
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
 *   "下午三点到五点开会"       → 今天 15:00-17:00
 *   "下午两点开完会后去食堂花半小时吃饭，再休息半小时继续工作到五点"
 *                              → 14:00-14:30 去食堂吃饭 / 14:30-15:00 休息 / 15:00-17:00 继续工作
 *   "7月25日 全天 团建"        → 7月25日 09:00-18:00
 */

export function parseQuickAdds(input: string, defaultDate = dayjs().format('YYYY-MM-DD')): ParsedEvent[] {
  const sequential = parseSequentialSchedule(input, defaultDate);
  if (sequential) return sequential;
  if (isSequentialScheduleText(input)) return [];
  const single = parseQuickAdd(input, defaultDate);
  return single ? [single] : [];
}

export function parseQuickAdd(input: string, defaultDate = dayjs().format('YYYY-MM-DD')): ParsedEvent | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const dateInfo = extractDate(trimmed, defaultDate);
  if (!dateInfo) return null;
  const dateStr = dateInfo.date;
  let startTime = '09:00';
  let endTime = '10:00';
  let isAllDay = false;
  let title = dateInfo.text;

  // —— time patterns ——
  // "下午三点到五点" / "14:00-15:30" / "上午9:30到10:45"
  const naturalRangeMatch = title.match(new RegExp(`${clockSource}\\s*(?:到|至|-|~)\\s*${clockSource}`));
  if (naturalRangeMatch) {
    const startPeriod = naturalRangeMatch[1];
    const endPeriod = naturalRangeMatch[4] ?? startPeriod;
    const startClock: ClockToken = { index: 0, end: 0, period: startPeriod, hour: parseHour(naturalRangeMatch[2]!), minute: parseMinutes(naturalRangeMatch[3]) };
    const start = resolveClock(startClock);
    const end = start === null ? null : resolveClock(
      { index: 0, end: 0, period: naturalRangeMatch[4], hour: parseHour(naturalRangeMatch[5]!), minute: parseMinutes(naturalRangeMatch[6]) },
      start,
      endPeriod
    );
    if (start === null || end === null || end <= start) return null;
    startTime = minutesToTime(start);
    endTime = minutesToTime(end);
    title = title.replace(naturalRangeMatch[0], '').replace(/^[,，、\s]+|[,，、\s]+$/g, '').trim();
    return { title: title || '未命名日程', date: dateStr, startTime, endTime, isAllDay };
  }

  // "下午3点" or "下午3点半" or "下午三点" or "下午3:30" style

  // "X点" or "X点半" or "X:30"
  const timeMatch = title.match(new RegExp(clockSource));
  if (timeMatch) {
    const start = resolveClock({ index: 0, end: 0, period: timeMatch[1], hour: parseHour(timeMatch[2]!), minute: parseMinutes(timeMatch[3]) });
    if (start === null || start + 60 >= 24 * 60) return null;
    startTime = minutesToTime(start);
    endTime = minutesToTime(start + 60);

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
