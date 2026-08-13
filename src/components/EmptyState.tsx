import { motion } from 'framer-motion';
import styles from './EmptyState.module.css';

export default function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className={styles.empty}
    >
      <div className={styles.visual} aria-hidden="true">
        <motion.img
          src="/fish-1.png"
          alt=""
          className={styles.fish}
          animate={{ y: [0, -7, 0], x: [-3, 4, -3], rotate: [-1, 1, -1] }}
          transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
        />
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={styles.bubble}
            style={{ left: `${42 + i * 15}%`, width: 8 + i * 5, height: 8 + i * 5 }}
            animate={{ y: [12, -62], opacity: [0, .52, 0], scale: [.7, 1, .9] }}
            transition={{ repeat: Infinity, duration: 3.2 + i * .5, delay: i * .8, ease: 'easeOut' }}
          />
        ))}
        <span className={styles.redGem} />
      </div>
      <motion.p
        className={styles.title}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .3 }}
      >
        留一点时间给自己
      </motion.p>
      <motion.p
        className={styles.hint}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .5 }}
      >
        今天的日程还是一片宁静海面，在上方写下第一件想完成的事吧
      </motion.p>
    </motion.div>
  );
}
