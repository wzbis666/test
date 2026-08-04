import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppContext } from '../../context/useAppContext';
import { useEvents } from '../../hooks/useEvents';
import { parseQuickAdd } from '../../utils/parser';
import { parseDate, today } from '../../utils/date';
import { formatRecurrence, getEventDisplayDate, getEventInstanceKey, getEventMinutesForDisplayDate } from '../../utils/recurrence';
import { TAG_CONFIG } from '../../types';
import type { Event } from '../../types';
import Icon from '../Icon';
import EmptyState from '../EmptyState';
import ParticleBurst from '../ParticleBurst';
import styles from './DayView.module.css';

interface DayViewProps {
  onEditEvent: (event: Event) => void;
  onCreateEvent: (date: string, startTime?: string) => void;
}

export default function DayView({ onEditEvent, onCreateEvent }: DayViewProps) {
  const { state } = useAppContext();
  const { getVisibleEventsByDate, deleteEvent, createEvent, updateEvent } = useEvents();
  const [quickText, setQuickText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastScrollY = useRef(0);

  const currentDayjs = parseDate(state.currentDate);
  const isToday = state.currentDate === today();
  const dateLabel = isToday ? '今天' : currentDayjs.format('M月D日 ddd');
  const breadcrumb = `${currentDayjs.format('YYYY年M月')} · 第${currentDayjs.isoWeek()}周`;

  const quickPreview = useMemo(() => {
    if (!quickText.trim()) return null;
    const parsed = parseQuickAdd(quickText.trim());
    if (!parsed || parsed.title === quickText.trim()) return null;
    const d = parseDate(parsed.date);
    const displayDate = d.isSame(currentDayjs, 'day') ? '今天' :
      d.isSame(currentDayjs.add(1, 'day'), 'day') ? '明天' :
      d.isSame(currentDayjs.subtract(1, 'day'), 'day') ? '昨天' :
      d.format('M月D日 ddd');
    return `→ ${displayDate} ${parsed.startTime}–${parsed.endTime}  ${parsed.title}`;
  }, [quickText, currentDayjs]);

  useEffect(() => {
    const container = document.querySelector('[data-scroll]');
    if (!container) return;
    const handleScroll = () => {
      const currentY = container.scrollTop;
      if (currentY > lastScrollY.current + 20) setFabVisible(false);
      else if (currentY < lastScrollY.current - 10) setFabVisible(true);
      lastScrollY.current = currentY;
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const allDayEvents = useMemo(() => {
    return getVisibleEventsByDate(state.currentDate)
      .filter((event) => event.isAllDay)
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [state.currentDate, getVisibleEventsByDate]);

  const timedEvents = useMemo(() => {
    return getVisibleEventsByDate(state.currentDate)
      .filter((event) => !event.isAllDay)
      .sort((a, b) => (
        getEventMinutesForDisplayDate(a)[0] - getEventMinutesForDisplayDate(b)[0]
      ));
  }, [state.currentDate, getVisibleEventsByDate]);

  const totalCount = allDayEvents.length + timedEvents.length;
  const completedCount = [...allDayEvents, ...timedEvents].filter((event) => event.completed).length;
  const completion = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const conflictIds = useMemo(() => {
    const ids = new Set<string>();
    const timed = timedEvents;
    for (let i = 0; i < timed.length; i++) {
      for (let j = i + 1; j < timed.length; j++) {
        const a = timed[i]!, b = timed[j]!;
        const [aStart, aEnd] = getEventMinutesForDisplayDate(a);
        const [bStart, bEnd] = getEventMinutesForDisplayDate(b);
        if (aStart < bEnd && bStart < aEnd) {
          ids.add(getEventInstanceKey(a));
          ids.add(getEventInstanceKey(b));
        }
      }
    }
    return ids;
  }, [timedEvents]);

  useEffect(() => { inputRef.current?.focus(); }, [state.currentDate]);

  const handleQuickAdd = () => {
    const text = quickText.trim();
    if (!text) return;
    const parsed = parseQuickAdd(text);
    if (parsed) {
      setParsing(true);
      createEvent({ ...parsed, tag: 'gray', note: '', isAllDay: parsed.isAllDay });
      setQuickText('');
      setTimeout(() => setParsing(false), 600);
    }
  };

  const handleQuickKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleQuickAdd(); }
  };

  const handleDelete = useCallback((id: string) => {
    deleteEvent(id);
  }, [deleteEvent]);

  const handleToggleComplete = useCallback((e: React.MouseEvent, event: Event) => {
    e.stopPropagation();
    const willComplete = !event.completed;
    updateEvent({ ...event, completed: willComplete });
    if (willComplete) {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      setBurst({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
  }, [updateEvent]);

  const handleDetailAdd = () => onCreateEvent(state.currentDate);

  const isHappeningNow = (event: Event) => {
    if (event.isAllDay) return false;
    const now = new Date();
    if (getEventDisplayDate(event) !== today()) return false;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const [startMinutes, endMinutes] = getEventMinutesForDisplayDate(event);
    return nowMin >= startMinutes && nowMin < endMinutes;
  };

  const morning = timedEvents.filter((event) => getEventMinutesForDisplayDate(event)[0] < 12 * 60);
  const afternoon = timedEvents.filter((event) => {
    const startMinutes = getEventMinutesForDisplayDate(event)[0];
    return startMinutes >= 12 * 60 && startMinutes < 18 * 60;
  });
  const evening = timedEvents.filter((event) => getEventMinutesForDisplayDate(event)[0] >= 18 * 60);

  const sections = [
    ...(allDayEvents.length > 0 ? [{ label: '全天', icon: 'calendar-days', tone: 'all-day', events: allDayEvents }] : []),
    { label: '上午', icon: 'sun', tone: 'morning', events: morning },
    { label: '下午', icon: 'cloud-sun', tone: 'afternoon', events: afternoon },
    { label: '晚上', icon: 'moon', tone: 'evening', events: evening },
  ].filter(s => s.events.length > 0);

  return (
    <div className={styles.container} data-scroll>
      <section className={styles.dayStage} aria-labelledby="day-view-title">
        <div className={styles.dayStageCopy}>
          <div className={styles.breadcrumb}>
            <Icon name="calendar-days" size={13} />
            <span>{breadcrumb}</span>
          </div>
          <div className={styles.dateHeader}>
            <h2 className={styles.dateLabel} id="day-view-title">{dateLabel}</h2>
            <span className={styles.eventCount}>{totalCount === 0 ? '暂无日程' : `${totalCount} 项日程`}</span>
          </div>
        </div>
        <div className={styles.completionBlock}>
          <div className={styles.completionMeta}>
            <span>完成度</span>
            <strong>{completion}%</strong>
          </div>
          <div
            className={styles.completionTrack}
            role="progressbar"
            aria-label="当日日程完成度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completion}
          >
            <motion.span
              initial={{ width: 0 }}
              animate={{ width: `${completion}%` }}
              transition={{ duration: .35, ease: 'easeOut' }}
            />
          </div>
          <span className={styles.completionDetail}>{completedCount} 项已完成</span>
        </div>
      </section>

      <div className={styles.quickAdd}>
        <Icon name="plus" size={18} className={styles.quickAddIcon} />
        <input ref={inputRef} className={styles.quickAddInput} type="text"
          aria-label="快速添加日程"
          placeholder="添加日程，如「明天下午3点产品评审」"
          value={quickText} onChange={(e) => setQuickText(e.target.value)} onKeyDown={handleQuickKey} />
        <AnimatePresence>
          {quickText && (
            <motion.button
              initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }}
              className={styles.quickAddBtn} onClick={handleQuickAdd}>
              {parsing ? '处理中' : '添加'}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {quickPreview && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className={styles.preview}>{quickPreview}</motion.div>
        )}
      </AnimatePresence>

      <div className={styles.list}>
        {totalCount === 0 ? (
          <EmptyState />
        ) : (
          <AnimatePresence>
            {sections.map(section => (
              <section key={section.label} className={styles.section} data-period={section.tone}>
                <div className={styles.sectionHeader}>
                  <Icon name={section.icon} size={14} />
                  <span>{section.label}</span>
                </div>
                {section.events.map((event, i) => {
                  const instanceKey = getEventInstanceKey(event);
                  const hasConflict = conflictIds.has(instanceKey);
                  const recurLabel = formatRecurrence(event);
                  return (
                    <motion.div
                      key={instanceKey}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24, scale: .985 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 45, mass: 1, delay: i * 0.02 }}
                      className={`${styles.eventItem} ripple-target ${event.completed ? styles.completed : ''} ${hasConflict ? styles.conflict : ''}`}
                      style={{
                        '--event-color': TAG_CONFIG[event.tag].color,
                        '--event-bg': TAG_CONFIG[event.tag].bg,
                      } as React.CSSProperties}
                    >
                      <button className={styles.checkbox} onClick={(e) => handleToggleComplete(e, event)}
                        aria-label={event.completed ? `标记“${event.title}”为未完成` : `标记“${event.title}”为已完成`}>
                        <Icon name={event.completed ? 'circle-check' : 'circle'} size={18} />
                      </button>
                      <button className={styles.eventOpen} onClick={() => onEditEvent(event)}
                        aria-label={`编辑日程：${event.title}`}>
                        <div className={styles.eventTime}>
                          {event.isAllDay ? <span className={styles.timeStart}>全天</span> : (
                            <>
                              <span className={styles.timeStart}>{event.startTime}</span>
                              <span className={styles.timeEnd}>{event.endTime}</span>
                            </>
                          )}
                        </div>
                        {isHappeningNow(event) && <span className={styles.nowIndicator} title="正在进行" />}
                        <span className={styles.tagIcon}>
                          <Icon name={TAG_CONFIG[event.tag].icon} size={14} />
                        </span>
                        <div className={styles.eventBody}>
                          <span className={styles.eventTitle}>{event.title}</span>
                          <div className={styles.eventMeta}>
                            {event.note && <span className={styles.eventNote}>{event.note}</span>}
                            {recurLabel && <span className={styles.recurLabel}><Icon name="repeat-2" size={10} />{recurLabel}</span>}
                            {hasConflict && <span className={styles.conflictBadge}><Icon name="triangle-alert" size={10} />冲突</span>}
                          </div>
                        </div>
                      </button>
                      <button className={styles.deleteBtn}
                        onClick={(e) => { e.stopPropagation(); handleDelete(event.id); }} title="删除"
                        aria-label={`删除日程：${event.title}`}>
                        <Icon name="x" size={14} />
                      </button>
                    </motion.div>
                  );
                })}
              </section>
            ))}
          </AnimatePresence>
        )}
      </div>

      <motion.button
        className={styles.fab}
        animate={{ scale: fabVisible ? 1 : 0.5, opacity: fabVisible ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={handleDetailAdd} title="详细添加" aria-label="新建日程"
        aria-hidden={!fabVisible}
        disabled={!fabVisible}
        tabIndex={fabVisible ? 0 : -1}
        style={{ pointerEvents: fabVisible ? 'auto' : 'none' }}
      >
        <Icon name="plus" size={24} className={styles.fabIcon} />
        <span className={styles.ripple} />
      </motion.button>
      {burst && <ParticleBurst origin={burst} onDone={() => setBurst(null)} />}
    </div>
  );
}
