import { useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { parseDate, formatDate, getMonthGrid, isToday, isSameDay } from '../../utils/date';
import { getRecurringInstances } from '../../utils/recurrence';
import Icon from '../Icon';
import styles from './MiniCalendar.module.css';

export default function MiniCalendar() {
  const { state, dispatch } = useAppContext();
  const currentDate = parseDate(state.currentDate);
  const grid = getMonthGrid(currentDate);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  const dayEventCounts = useMemo(() => {
    const map = new Map<string, number>();
    state.events.forEach((e) => {
      map.set(e.date, (map.get(e.date) || 0) + 1);
      if (e.endDate !== e.date) {
        let d = parseDate(e.date).add(1, 'day');
        const end = parseDate(e.endDate);
        while (d.isBefore(end) || d.isSame(end, 'day')) {
          const ds = formatDate(d);
          map.set(ds, (map.get(ds) || 0) + 1);
          d = d.add(1, 'day');
        }
      }
    });
    // Include recurring instances for visible grid dates
    grid.forEach((day) => {
      const ds = formatDate(day);
      const instances = getRecurringInstances(state.events, ds);
      map.set(ds, (map.get(ds) || 0) + instances.length);
    });
    return map;
  }, [state.events, grid]);

  const goPrevMonth = () => {
    dispatch({ type: 'SET_DATE', payload: currentDate.subtract(1, 'month').format('YYYY-MM-DD') });
  };

  const goNextMonth = () => {
    dispatch({ type: 'SET_DATE', payload: currentDate.add(1, 'month').format('YYYY-MM-DD') });
  };

  const handleDayClick = (dateStr: string) => {
    dispatch({ type: 'SET_DATE', payload: dateStr });
    dispatch({ type: 'SET_VIEW', payload: 'day' });
  };

  return (
    <aside className={styles.sidebar}>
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
