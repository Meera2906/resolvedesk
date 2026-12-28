import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Cards on a wheel: drag to spin, release to coast, arrow keys to step.
export default function CircleGallery({ items }) {
  const [angle, setAngle] = useState(0);
  const drag = useRef(null);
  const speed = useRef(0);
  const frame = useRef(0);
  const step = 360 / items.length;

  const coast = () => {
    speed.current *= 0.94;
    if (Math.abs(speed.current) < 0.02) return;
    setAngle((a) => a + speed.current);
    frame.current = requestAnimationFrame(coast);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const down = (e) => {
    cancelAnimationFrame(frame.current);
    speed.current = 0;
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (drag.current === null) return;
    speed.current = (e.clientX - drag.current) * 0.12;
    drag.current = e.clientX;
    setAngle((a) => a + speed.current);
  };
  const up = () => {
    drag.current = null;
    if (!prefersReducedMotion()) coast();
  };
  const key = (e) => {
    const turn = { ArrowLeft: step, ArrowRight: -step }[e.key];
    if (turn) { e.preventDefault(); setAngle((a) => a + turn); }
  };

  return (
    <div tabIndex={0} role="region" aria-label="Product tour. Drag or use arrow keys to turn."
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      className="relative h-[42rem] cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing">
      {items.map((item, i) => {
        const radians = ((angle + i * step) * Math.PI) / 180;
        return (
        <article key={item.title} className="absolute left-1/2 top-1/2 -ml-[5.5rem] -mt-24 flex h-48 w-44 flex-col justify-between rounded-2xl p-4 shadow-xl"
          style={{ background: item.bg, color: item.fg, transform: `translate(${Math.sin(radians) * 14}rem, ${-Math.cos(radians) * 14}rem)` }}>
          <h3 className="text-2xl font-bold leading-tight">{item.title}</h3>
          <p className="text-sm leading-relaxed">{item.body}</p>
        </article>
        );
      })}
    </div>
  );
}
