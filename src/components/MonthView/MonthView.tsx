import { useEvents } from '../../hooks/useEvents';
import { useAppContext } from '../../context/useAppContext';
import { getMonthGrid, parseDate, isToday, formatDate } from '../../utils/date';
import { getEventInstanceKey } from '../../utils/recurrence';
import { TAG_CONFIG } from '../../types';
import styles from './MonthView.module.css';

export default function MonthView() {
  const { state, dispatch } = useAppContext();
  const { getVisibleEventsByDate } = useEvents();
  const currentMonth = parseDate(state.currentDate);
  const grid = getMonthGrid(currentMonth);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const cells = grid.map((day) => {
    const dateStr = formatDate(day);
    return {
      day,
      dateStr,
      events: getVisibleEventsByDate(dateStr),
      isCurrentMonth: day.month() === currentMonth.month(),
      todayFlag: isToday(day),
    };
  });
  const monthEventCount = cells
    .filter((cell) => cell.isCurrentMonth)
    .reduce((total, cell) => total + cell.events.length, 0);

  const handleDayClick = (dateStr: string) => {
    dispatch({ type: 'SET_DATE', payload: dateStr });
    dispatch({ type: 'SET_VIEW', payload: 'day' });
  };

  return (
    <div className={styles.container}>
      <div className={styles.viewHeader}>
        <div>
          <span className={styles.eyebrow}>MONTHLY OVERVIEW</span>
          <h2>{currentMonth.format('YYYY年M月')}</h2>
        </div>
        <span className={styles.monthCount}>{monthEventCount} 项日程</span>
      </div>
      <div className={styles.weekRow}>
        {weekDays.map((d) => (
          <div key={d} className={styles.weekHeader}>{d}</div>
        ))}
      </div>
      <div className={styles.grid}>
        {cells.map(({ day, dateStr, events, isCurrentMonth, todayFlag }) => {
          const maxDots = 3;
          const maxPreview = 2;

          return (
            <button
              type="button"
              key={dateStr}
              className={`${styles.cell} ${!isCurrentMonth ? styles.otherMonth : ''} ${todayFlag ? styles.today : ''}`}
              onClick={() => handleDayClick(dateStr)}
              aria-label={`${day.format('YYYY年M月D日')}，${events.length} 项日程`}
            >
              <span className={`${styles.dayNum} ${todayFlag ? styles.todayNum : ''}`}>
                {day.date()}
              </span>
              <span className={styles.eventPreview}>
                {events.slice(0, maxPreview).map((event) => (
                  <span
                    key={getEventInstanceKey(event)}
                    className={styles.eventLine}
                    style={{ borderLeftColor: TAG_CONFIG[event.tag].color }}
                  >
                    {event.title}
                  </span>
                ))}
                {events.length > maxPreview && (
                  <span className={styles.previewMore}>还有 {events.length - maxPreview} 项</span>
                )}
              </span>
              <span className={styles.dots}>
                {events.slice(0, maxDots).map((ev) => (
                  <span
                    key={getEventInstanceKey(ev)}
                    className={styles.dot}
                    style={{ background: TAG_CONFIG[ev.tag].color }}
                    aria-hidden="true"
                  />
                ))}
                {events.length > maxDots && (
                  <span className={styles.more}>+{events.length - maxDots}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
