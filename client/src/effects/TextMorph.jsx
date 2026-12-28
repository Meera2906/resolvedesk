import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Cycles words; letters shared between words glide to their new position.
export default function TextMorph({ words, interval = 2600, className = '' }) {
  const [index, setIndex] = useState(0);
  const box = useRef(null);
  const last = useRef(new Map());
  const seen = {};
  const letters = [...words[index]].map((char) => {
    seen[char] = (seen[char] || 0) + 1;
    return { char, key: `${char}${seen[char]}` };
  });

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(timer);
  }, [words.length, interval]);

  useLayoutEffect(() => {
    const next = new Map();
    for (const el of box.current.children) {
      const x = el.offsetLeft;
      const from = last.current.get(el.dataset.key);
      next.set(el.dataset.key, x);
      if (!last.current.size) continue;
      el.animate(
        from === undefined
          ? [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }]
          : [{ transform: `translateX(${from - x}px)` }, { transform: 'none' }],
        { duration: 600, easing: 'cubic-bezier(.3,.7,.2,1)' },
      );
    }
    last.current = next;
  }, [index]);

  return (
    <span className={className}>
      <span className="sr-only">{words[0]}</span>
      <span ref={box} aria-hidden="true" className="relative inline-flex">
        {letters.map((l) => <span key={l.key} data-key={l.key} className="inline-block whitespace-pre">{l.char}</span>)}
      </span>
    </span>
  );
}
