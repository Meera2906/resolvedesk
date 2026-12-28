import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Lines on a 3D drum that turns as the section scrolls past.
export default function CylinderText({ lines }) {
  const ref = useRef(null);
  const [progress, setProgress] = useState(0);
  const still = prefersReducedMotion();

  useEffect(() => {
    if (still) return;
    const update = () => {
      const { top, height } = ref.current.getBoundingClientRect();
      setProgress(Math.min(1, Math.max(0, -top / (height - innerHeight))));
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, [still]);

  if (still) {
    return <section ref={ref} className="bg-ink px-6 py-24 text-center text-white">{lines.map((l) => <p key={l} className="font-display text-3xl font-bold">{l}</p>)}</section>;
  }
  return (
    <section ref={ref} className="h-[280vh] bg-ink text-white">
      <div className="sticky top-0 grid h-dvh place-items-center overflow-hidden" style={{ perspective: 900 }}>
        <div className="relative h-20 w-full" style={{ transformStyle: 'preserve-3d' }}>
          {lines.map((line, i) => {
            const angle = (i - progress * (lines.length - 1)) * 32;
            return (
              <p key={line} className="absolute inset-0 grid place-items-center px-4 text-center font-display text-[clamp(1.6rem,5.5vw,4.5rem)] font-bold leading-none"
                style={{ transform: `rotateX(${-angle}deg) translateZ(180px)`, opacity: Math.max(0, 1 - Math.abs(angle) / 80), backfaceVisibility: 'hidden' }}>
                {line}
              </p>
            );
          })}
        </div>
      </div>
    </section>
  );
}
