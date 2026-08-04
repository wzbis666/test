import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { TAG_CONFIG, RECURRENCE_LABELS, REMINDER_OPTIONS } from '../../types';
import type { Event, EventInput, RecurrenceType, TagColor } from '../../types';
import Icon from '../Icon';
import styles from './EventModal.module.css';

interface EventModalProps {
  date: string;
  startTime?: string;
  event?: Event | null;
  onSave: (data: EventInput & { id?: string }) => void | Promise<void>;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

function addHourToTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + 60;
  const newH = Math.floor(total / 60) % 24;
  const newM = total % 60;
  return String(newH).padStart(2, '0') + ':' + String(newM).padStart(2, '0');
}

export default function EventModal({ date, startTime, event, onSave, onDelete, onClose }: EventModalProps) {
  const [title, setTitle] = useState(event?.title ?? '');
  const [evDate, setEvDate] = useState(event?.date ?? date);
  const [evStart, setEvStart] = useState(event?.startTime ?? startTime ?? '09:00');
  const [evEnd, setEvEnd] = useState(event?.endTime ?? addHourToTime(startTime ?? '09:00'));
  const [tag, setTag] = useState<TagColor>(event?.tag ?? 'gray');
  const [note, setNote] = useState(event?.note ?? '');
  const [isAllDay, setIsAllDay] = useState(event?.isAllDay ?? false);
  const [endDate, setEndDate] = useState(event?.endDate ?? event?.date ?? date);
  const [recurType, setRecurType] = useState<RecurrenceType>(event?.recurrence?.type ?? 'none');
  const [recurInterval, setRecurInterval] = useState(event?.recurrence?.interval ?? 1);
  const [reminder, setReminder] = useState(event?.reminderMinutes ?? 0);
  const [saving, setSaving] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const isEdit = !!event;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !modalRef.current) return;

      const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
      ));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const timeError = !isAllDay && endDate === evDate && evStart >= evEnd;

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !title.trim()) return;
    if (timeError) return;
    setSaving(true);
    try {
      await onSave({
        id: event?.id,
        title: title.trim(),
        date: evDate,
        startTime: isAllDay ? '00:00' : evStart,
        endTime: isAllDay ? '23:59' : evEnd,
        tag,
        note: note.trim(),
        isAllDay,
        endDate,
        recurrence: { type: recurType, interval: recurInterval },
        reminderMinutes: reminder,
      });
    } finally {
      setSaving(false);
    }
  }, [title, saving, timeError, onSave, event?.id, evDate, isAllDay, evStart, evEnd, tag, note, endDate, recurType, recurInterval, reminder]);

  const handleBackdrop = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);

  return (
    <motion.div
      className={styles.backdrop}
      onClick={handleBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: .18 }}
    >
      <motion.div
        className={styles.modal}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        initial={{ opacity: 0, y: 28, scale: .98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: .985 }}
        transition={{ duration: .24, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <span className={styles.eyebrow}>PROYA / SCHEDULE</span>
            <h2 id="event-modal-title">{isEdit ? '编辑日程' : '新建日程'}</h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="关闭弹窗" disabled={saving}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} aria-busy={saving}>
          <div className={styles.body}>
            {/* 标题 */}
            <div className={styles.field}>
              <input
                ref={titleRef}
                className={`${styles.input} ${styles.titleInput}`}
                type="text"
                aria-label="日程标题"
                placeholder="日程标题"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* 全天开关 */}
            <label className={styles.checkLabel}>
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
              />
              <span className={styles.toggle} />
              <span>全天事件</span>
            </label>

            {/* 日期 */}
            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="event-start-date">开始日期</label>
                <input
                  id="event-start-date"
                  className={styles.input}
                  type="date"
                  value={evDate}
                  onChange={(e) => {
                    setEvDate(e.target.value);
                    if (endDate < e.target.value) setEndDate(e.target.value);
                  }}
                  required
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="event-end-date">结束日期</label>
                <input
                  id="event-end-date"
                  className={styles.input}
                  type="date"
                  value={endDate}
                  min={evDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* 时间（非全天时显示） */}
            {!isAllDay && (
              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="event-start-time">开始</label>
                  <input
                    id="event-start-time"
                    className={styles.input}
                    type="time"
                    value={evStart}
                    onChange={(e) => setEvStart(e.target.value)}
                    required
                    aria-invalid={timeError}
                    aria-describedby={timeError ? 'event-time-error' : undefined}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="event-end-time">结束</label>
                  <input
                    id="event-end-time"
                    className={styles.input}
                    type="time"
                    value={evEnd}
                    onChange={(e) => setEvEnd(e.target.value)}
                    required
                    aria-invalid={timeError}
                    aria-describedby={timeError ? 'event-time-error' : undefined}
                  />
                </div>
              </div>
            )}

            {timeError && (
              <div className={styles.error} id="event-time-error" role="alert">同一天内，结束时间必须晚于开始时间</div>
            )}

            {/* 标签 */}
            <div className={styles.field}>
              <label className={styles.label}>标签</label>
              <div className={styles.tagList}>
                {(Object.entries(TAG_CONFIG) as [TagColor, typeof TAG_CONFIG[TagColor]][]).map(
                  ([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      className={`${styles.tag} ${tag === key ? styles.tagActive : ''}`}
                      style={{
                        background: tag === key ? cfg.color : cfg.bg,
                        color: tag === key ? '#fff' : cfg.color,
                      }}
                      onClick={() => setTag(key)}
                      aria-pressed={tag === key}
                    >
                      <Icon name={cfg.icon} size={13} />
                      {cfg.label}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* 重复 */}
            <div className={styles.field}>
              <label className={styles.label} htmlFor="event-recurrence">重复</label>
              <div className={styles.recurRow}>
                <select
                  className={styles.select}
                  id="event-recurrence"
                  value={recurType}
                  onChange={(e) => setRecurType(e.target.value as RecurrenceType)}
                >
                  {(Object.entries(RECURRENCE_LABELS) as [RecurrenceType, string][]).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                {recurType !== 'none' && (
                  <div className={styles.intervalRow}>
                    <span className={styles.intervalLabel}>每</span>
                    <input
                      className={styles.intervalInput}
                      aria-label="重复间隔"
                      type="number"
                      min={1}
                      max={99}
                      value={recurInterval}
                      onChange={(e) => setRecurInterval(Math.max(1, parseInt(e.target.value) || 1))}
                    />
                    <span className={styles.intervalLabel}>
                      {recurType === 'daily' ? '天' : recurType === 'weekly' ? '周' : '月'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 提醒 */}
            <div className={styles.field}>
              <label className={styles.label} htmlFor="event-reminder">提醒</label>
              <select
                className={styles.select}
                id="event-reminder"
                value={reminder}
                onChange={(e) => setReminder(parseInt(e.target.value))}
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* 备注 */}
            <div className={styles.field}>
              <label className={styles.label} htmlFor="event-note">备注</label>
              <textarea
                id="event-note"
                className={styles.textarea}
                placeholder="添加备注..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <div className={styles.footer}>
            {event && onDelete && (
              <button type="button" className={styles.deleteBtn} onClick={() => onDelete(event.id)} disabled={saving}>
                删除
              </button>
            )}
            <div className={styles.spacer} />
            <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={saving}>取消</button>
            <button type="submit" className={styles.saveBtn} disabled={saving}>
              {saving ? '保存中...' : isEdit ? '保存' : '创建'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
