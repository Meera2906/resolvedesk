import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// A value that streaks in with vertical blur when it changes.
export default function SpeedNumber({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    ref.current.animate(
      [{ transform: 'translateY(60%) scaleY(1.7)', filter: 'blur(8px)', opacity: 0 }, { transform: 'none', filter: 'blur(0)', opacity: 1 }],
      { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }, [value]);
  return <span ref={ref} className="inline-block tabular-nums">{value}</span>;
}
