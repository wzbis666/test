import styles from './FishSwim.module.css';

export default function FishSwim() {
  return (
    <div className={styles.container} aria-hidden="true">
      <span className={`${styles.current} ${styles.currentPrimary}`} />
      <span className={`${styles.current} ${styles.currentSecondary}`} />
      <span className={styles.glint} />
    </div>
  );
}
