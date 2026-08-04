import { useCallback, useEffect, useRef, useState } from 'react';
import { setToastListener } from '../../utils/toast';
import type { ToastData } from '../../utils/toast';
import styles from './Toast.module.css';

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const timerRefs = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timerRefs.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timerRefs.current.delete(id);
  }, []);

  useEffect(() => {
    const timers = timerRefs.current;
    setToastListener((toast) => {
      setToasts((current) => [...current, toast]);
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
        timers.delete(toast.id);
      }, 3000);
      timers.set(toast.id, timer);
    });

    return () => {
      setToastListener(null);
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className={styles.container} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={styles.toast}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              className={styles.action}
              onClick={() => {
                toast.action?.onClick();
                dismiss(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
