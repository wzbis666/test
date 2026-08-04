import React from 'react';
import { TAG_CONFIG } from '../../types';
import type { Event } from '../../types';
import { getEventMinutesForDisplayDate } from '../../utils/recurrence';
import Icon from '../Icon';
import styles from './EventCard.module.css';

interface EventCardProps {
  event: Event;
  onClick: (event: Event) => void;
  style?: React.CSSProperties;
  compact?: boolean;
  onDragStart?: (e: React.DragEvent, event: Event) => void;
}

export default React.memo(function EventCard({ event, onClick, style, compact = false, onDragStart }: EventCardProps) {
  const tag = TAG_CONFIG[event.tag];
  const [startMinutes, endMinutes] = getEventMinutesForDisplayDate(event);
  const duration = endMinutes - startMinutes;

  return (
    <button
      type="button"
      className={`${styles.card} ${compact ? styles.compact : ''} ${duration <= 30 ? styles.short : ''} ${event.completed ? styles.completed : ''}`}
      style={{
        '--tag-color': tag.color,
        '--tag-bg': tag.bg,
        '--tag-border': tag.border,
        ...style,
      } as React.CSSProperties}
      onClick={() => onClick(event)}
      draggable={Boolean(onDragStart)}
      onDragStart={(e) => onDragStart?.(e, event)}
      aria-label={`编辑日程：${event.title}`}
    >
      <span className={styles.accent} aria-hidden="true" />
      <div className={styles.time}>
        {event.isAllDay ? '全天' : `${event.startTime} – ${event.endTime}`}
      </div>
      <div className={styles.title}>{event.title}</div>
      {!compact && event.note && <div className={styles.note}>{event.note}</div>}
      <span className={styles.tagIcon}><Icon name={tag.icon} size={12} /></span>
    </button>
  );
});
