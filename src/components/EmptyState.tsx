import { motion } from 'framer-motion';
import Icon from './Icon';
import styles from './EmptyState.module.css';

export default function EmptyState() {
  return (
    <motion.div
      className={styles.empty}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: .28, ease: 'easeOut' }}
    >
      <div className={styles.visual} aria-hidden="true">
        <img
          src="/proya-time-flow.webp"
          alt=""
          width="156"
          height="104"
          className={styles.waterImage}
        />
        <span className={styles.calendarMark}>
          <Icon name="calendar-days" size={26} />
        </span>
      </div>
      <p className={styles.eyebrow}>PROYA TIME LAB</p>
      <p className={styles.title}>留白，也是一种节奏</p>
      <p className={styles.hint}>从上方写下一件事，开启今天的时间流</p>
    </motion.div>
  );
}
