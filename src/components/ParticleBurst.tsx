import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface ParticleBurstProps {
  origin: { x: number; y: number };
  onDone: () => void;
}

const COLORS = ['#12368B', '#D92D3A', '#7EAAEA', '#DDE9F8', '#8092B3', '#FFFFFF'];
const COUNT = 10;

export default function ParticleBurst({ origin, onDone }: ParticleBurstProps) {
  const [particles] = useState(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      id: i,
      angle: (i / COUNT) * 360 + Math.random() * 20,
      distance: 36 + Math.random() * 58,
      size: 3 + Math.random() * 7,
      color: COLORS[i % COLORS.length]!,
      duration: .5 + Math.random() * .4,
    }))
  );

  useEffect(() => {
    const timer = setTimeout(onDone, 700);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <>
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: origin.x, y: origin.y, scale: 0, opacity: 1 }}
          animate={{
            x: origin.x + Math.cos(p.angle * Math.PI / 180) * p.distance,
            y: origin.y + Math.sin(p.angle * Math.PI / 180) * p.distance,
            scale: 1, opacity: 0,
          }}
          transition={{ duration: p.duration, ease: 'easeOut' }}
          style={{
            position: 'fixed', width: p.size, height: p.size,
            borderRadius: p.id % 3 === 0 ? '2px 8px 2px 8px' : '50%', background: p.color,
            boxShadow: p.id % 2 === 0 ? `0 0 10px ${p.color}` : 'none',
            pointerEvents: 'none', zIndex: 999,
          }}
        />
      ))}
    </>
  );
}
