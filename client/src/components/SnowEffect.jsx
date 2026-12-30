import React, { useMemo } from 'react';

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function SnowEffect({ count = 42, fallDistance = 920, fixed = false, opacityScale = 1, seed = 2026 }) {
  const flakes = useMemo(() => {
    const rand = createSeededRandom(seed);
    const glyphs = ['❄', '❅', '❆', '❄', '❄'];
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      left: `${(rand() * 100).toFixed(2)}%`,
      fontSize: `${Math.round(12 + rand() * 18)}px`,
      duration: `${(7 + rand() * 9).toFixed(2)}s`,
      delay: `${(-rand() * 16).toFixed(2)}s`,
      drift: `${Math.round((rand() - 0.5) * 90)}px`,
      opacity: Number((0.45 + rand() * 0.5).toFixed(2)) * opacityScale,
      glyph: glyphs[Math.floor(rand() * glyphs.length)],
    }));
  }, [count, seed, opacityScale]);

  return (
    <div
      aria-hidden="true"
      className={fixed ? 'fixed inset-0 overflow-hidden pointer-events-none z-20' : 'snow-layer'}
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: f.left,
            fontSize: f.fontSize,
            animationDuration: f.duration,
            animationDelay: f.delay,
            '--snow-drift': f.drift,
            '--snow-fall': `${fallDistance}px`,
            '--snow-opacity': f.opacity,
            fontFamily: 'Georgia, "Segoe UI Symbol", serif',
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
}
