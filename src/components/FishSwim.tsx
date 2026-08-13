import { useEffect, useRef } from 'react';
import styles from './FishSwim.module.css';

const FISH = [
  // 左下角鱼群
  { src: '/fish-2.png', size: 220, left: -3, bottom: 8,  transit: 6.0, opacity: .15 },
  { src: '/fish-3.png', size: 180, left: -1, bottom: 18, transit: 7.2, opacity: .11 },
  { src: '/fish-1.png', size: 300, left: -6, bottom: 5,  transit: 8.0, opacity: .16 },
  // 右上角鱼群
  { src: '/fish-1.png', size: 250, right: -3, top: 8,   transit: 6.6, opacity: .14 },
  { src: '/fish-2.png', size: 200, right: -1, top: 18,  transit: 7.8, opacity: .10 },
  { src: '/fish-3.png', size: 320, right: -5, top: 4,   transit: 8.4, opacity: .15 },
];

export default function FishSwim() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const fishData: { img: HTMLImageElement; left?: number; right?: number; top?: number; bottom?: number }[] = [];

    FISH.forEach((f) => {
      const img = document.createElement('img');
      img.src = f.src;
      img.className = styles.fish;
      img.style.width = f.size + 'px';
      img.style.opacity = String(f.opacity);
      img.style.transitionDuration = f.transit + 's';
      if (f.left !== undefined) {
        img.style.left = f.left + '%';
        img.style.bottom = f.bottom + '%';
      } else {
        img.style.right = f.right + '%';
        img.style.top = f.top + '%';
      }
      container.appendChild(img);
      fishData.push({ img, left: f.left, right: f.right, top: f.top, bottom: f.bottom });
    });

    const intervals: ReturnType<typeof setInterval>[] = [];
    fishData.forEach(({ img, left, right, top, bottom }) => {
      const baseLeft = left;
      const baseRight = right;
      const baseTop = top;
      const baseBottom = bottom;
      const range = 1.2; // slow, premium ambient drift

      const drift = () => {
        const dx = (Math.random() - 0.5) * range;
        const dy = (Math.random() - 0.5) * range;
        if (baseLeft !== undefined) {
          img.style.left = (baseLeft + dx) + '%';
          img.style.bottom = (baseBottom! + dy) + '%';
        } else {
          img.style.right = (baseRight! + dx) + '%';
          img.style.top = (baseTop! + dy) + '%';
        }
      };
      drift();
      const id = setInterval(drift, 4800 + Math.random() * 2600);
      intervals.push(id);
    });

    return () => {
      fishData.forEach(({ img }) => img.remove());
      intervals.forEach(clearInterval);
    };
  }, []);

  return (
    <div ref={containerRef} className={styles.container}>
    </div>
  );
}
