import { useEffect, useRef, useState } from 'react';

// Paragraph that sharpens into view, then sweeps a marker over key phrases.
export default function BlurHighlight({ text, highlights, className = '' }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.4 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const parts = text.split(new RegExp(`(${highlights.join('|')})`, 'g'));
  return (
    <p ref={ref} className={`transition-[filter,opacity] duration-1000 ${seen ? '' : 'opacity-20 blur-md'} ${className}`}>
      {parts.map((part, i) =>
        highlights.includes(part) ? (
          <mark key={i} className="bg-gradient-to-r from-[#d9dcfb] to-[#d9dcfb] bg-no-repeat text-ink transition-[background-size] delay-700 duration-1000"
            style={{ backgroundSize: seen ? '100% 100%' : '0% 100%' }}>{part}</mark>
        ) : part,
      )}
    </p>
  );
}
