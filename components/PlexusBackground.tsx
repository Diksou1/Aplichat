import React, { useEffect, useRef } from 'react';

interface PlexusBackgroundProps {
  className?: string;
  color?: string;
}

export const PlexusBackground: React.FC<PlexusBackgroundProps> = ({
  className = '',
  color = 'rgba(231,201,10,0.35)',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let raf = 0;
    const points = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0008,
      vy: (Math.random() - 0.5) * 0.0008,
    }));

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of points) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      }
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i];
        const ax = a.x * canvas.width;
        const ay = a.y * canvas.height;
        ctx.beginPath();
        ctx.arc(ax, ay, 1.6 * window.devicePixelRatio, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < points.length; j += 1) {
          const b = points[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.18) {
            ctx.globalAlpha = 1 - dist / 0.18;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      raf = window.requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      void frame;
    };
  }, [color]);

  return <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${className}`} />;
};
