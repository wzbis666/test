import type { Event } from '../types';

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    return (await Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

/**
 * 为日程安排浏览器通知
 * 返回 timeout ID，可用于取消
 */
export function scheduleNotification(event: Event): number | null {
  if (!('Notification' in window) || Notification.permission !== 'granted' || event.reminderMinutes <= 0) return null;

  const eventTime = new Date(`${event.date}T${event.startTime}:00`);

  const notifyAt = eventTime.getTime() - event.reminderMinutes * 60 * 1000;
  const delay = notifyAt - Date.now();

  if (delay <= 0 || delay > 2_147_483_647) return null;

  return window.setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification(`📅 ${event.title}`, {
        body: `${event.date} ${event.startTime}–${event.endTime}${event.note ? '\n' + event.note : ''}`,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📅</text></svg>',
        tag: event.id,
        requireInteraction: false,
      });
    }
  }, delay);
}

/**
 * 取消已安排的提醒
 */
export function cancelNotification(timeoutId: number) {
  clearTimeout(timeoutId);
}
