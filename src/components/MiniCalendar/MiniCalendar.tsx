import { useMemo } from 'react';
import { useAppContext } from '../../context/useAppContext';
import { useEvents } from '../../hooks/useEvents';
import { parseDate, formatDate, getMonthGrid, isToday, isSameDay, navigateDate } from '../../utils/date';
import Icon from '../Icon';
import styles from './MiniCalendar.module.css';

export default function MiniCalendar() {
  const { state, dispatch } = useAppContext();
  const { getVisibleEventsByDate } = useEvents();
  const currentDate = useMemo(() => parseDate(state.currentDate), [state.currentDate]);
  const monthKey = currentDate.format('YYYY-MM');
  const grid = useMemo(() => getMonthGrid(parseDate(`${monthKey}-01`)), [monthKey]);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const selectedEvents = getVisibleEventsByDate(state.currentDate);
  const completedCount = selectedEvents.filter((event) => event.completed).length;
  const completion = selectedEvents.length === 0
    ? 0
    : Math.round((completedCount / selectedEvents.length) * 100);

  const dayEventCounts = useMemo(() => {
    const map = new Map<string, number>();
    grid.forEach((day) => {
      const ds = formatDate(day);
      map.set(ds, getVisibleEventsByDate(ds).length);
    });
    return map;
  }, [getVisibleEventsByDate, grid]);

  const goPrevMonth = () => {
    dispatch({ type: 'SET_DATE', payload: navigateDate(state.currentDate, 'month', -1) });
  };

  const goNextMonth = () => {
    dispatch({ type: 'SET_DATE', payload: navigateDate(state.currentDate, 'month', 1) });
  };

  const handleDayClick = (dateStr: string) => {
    dispatch({ type: 'SET_DATE', payload: dateStr });
    dispatch({ type: 'SET_VIEW', payload: 'day' });
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brandPanel}>
        <div className={styles.brandPanelTop}>
          <span>PROYA TIME LAB</span>
          <span className={styles.flowStatus}><span />FLOW ACTIVE</span>
        </div>
        <div className={styles.selectedDate}>{currentDate.format('M月D日 dddd')}</div>
        <div className={styles.progressMeta}>
          <span>今日时间流</span>
          <strong>{completedCount}/{selectedEvents.length}</strong>
        </div>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label="当日日程完成度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion}
        >
          <span style={{ width: `${completion}%` }} />
        </div>
      </div>
      <div className={styles.monthHeader}>
        <button className={styles.monthNav} onClick={goPrevMonth} aria-label="上个月"><Icon name="chevron-left" size={14} /></button>
        <span className={styles.monthLabel}>{currentDate.format('YYYY年M月')}</span>
        <button className={styles.monthNav} onClick={goNextMonth} aria-label="下个月"><Icon name="chevron-right" size={14} /></button>
      </div>
      <div className={styles.weekRow}>
        {weekDays.map((d) => (
          <span key={d} className={styles.weekDay}>{d}</span>
        ))}
      </div>
      <div className={styles.grid}>
        {grid.map((day) => {
          const dateStr = formatDate(day);
          const isCurrentMonth = day.month() === currentDate.month();
          const isTodayFlag = isToday(day);
          const isSelected = isSameDay(day, currentDate);
          const count = dayEventCounts.get(dateStr) || 0;

          return (
            <button
              key={dateStr}
              className={`${styles.day} ${!isCurrentMonth ? styles.otherMonth : ''} ${isTodayFlag ? styles.today : ''} ${isSelected ? styles.selected : ''}`}
              onClick={() => handleDayClick(dateStr)}
              aria-label={`${day.format('YYYY年M月D日')}，${count} 项日程`}
              aria-current={isTodayFlag ? 'date' : undefined}
              aria-pressed={isSelected}
            >
              <span className={styles.dayNum}>{day.date()}</span>
              {count > 0 && <span className={`${styles.badge} ${isSelected ? styles.badgeSelected : ''}`}>{count}</span>}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
