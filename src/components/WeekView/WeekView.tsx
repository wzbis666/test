import { useEvents } from '../../hooks/useEvents';
import { useAppContext } from '../../context/useAppContext';
import { getWeekDays, parseDate, isToday, formatDate } from '../../utils/date';
import { getEventInstanceKey } from '../../utils/recurrence';
import EventCard from '../EventCard/EventCard';
import Icon from '../Icon';
import type { Event } from '../../types';
import styles from './WeekView.module.css';

interface WeekViewProps {
  onEditEvent: (event: Event) => void;
  onCreateEvent: (date: string) => void;
}

export default function WeekView({ onEditEvent, onCreateEvent }: WeekViewProps) {
  const { state } = useAppContext();
  const { getVisibleEventsByDate } = useEvents();
  const weekDays = getWeekDays(parseDate(state.currentDate));
  const dayLabels = ['一', '二', '三', '四', '五', '六', '日'];
  const columns = weekDays.map((day) => {
    const dateStr = formatDate(day);
    return { day, dateStr, events: getVisibleEventsByDate(dateStr) };
  });
  const eventCount = columns.reduce((total, column) => total + column.events.length, 0);
  const rangeLabel = `${weekDays[0]!.format('M月D日')} - ${weekDays[6]!.format('M月D日')}`;

  return (
    <div className={styles.container} data-scroll>
      <div className={styles.viewHeader}>
        <div>
          <span className={styles.eyebrow}>WEEKLY FLOW</span>
          <h2>本周节奏</h2>
        </div>
        <div className={styles.rangeMeta}>
          <strong>{rangeLabel}</strong>
          <span>{eventCount} 项日程</span>
        </div>
      </div>
      <div className={styles.grid}>
        {columns.map(({ day, dateStr, events: dayEvents }, i) => {
          const todayFlag = isToday(day);

          return (
            <div key={dateStr} className={`${styles.column} ${todayFlag ? styles.today : ''}`}>
              <div className={styles.columnHeader}>
                <span className={styles.dayName}>{dayLabels[i]}</span>
                <span className={`${styles.dayNum} ${todayFlag ? styles.todayNum : ''}`}>
                  {day.date()}
                </span>
              </div>
              <div className={styles.columnBody}>
                {dayEvents.map((event) => (
                  <EventCard
                    key={getEventInstanceKey(event)}
                    event={event}
                    onClick={onEditEvent}
                    compact
                  />
                ))}
                <button className={styles.addBtn} onClick={() => onCreateEvent(dateStr)} aria-label={`${day.format('M月D日')}新建日程`}>
                  <Icon name="plus" size={14} />
                  <span>新建</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
