import { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const wrapRef = useRef(null);
  const pulseRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [isPointer, setIsPointer] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!fine) return undefined;

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    let mx = -100;
    let my = -100;
    let visible = false;
    let hovering = false;
    let pressed = false;
    let rafId = 0;

    const isInteractive = (el) =>
      !!el?.closest?.('a, button, input, select, textarea, label, [role="button"], .cursor-pointer');

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      visible = true;
      const nextHover = isInteractive(e.target);
      if (nextHover !== hovering) {
        hovering = nextHover;
        setIsPointer(nextHover);
      }
    };

    const onDown = () => {
      pressed = true;
      if (pulseRef.current) {
        pulseRef.current.style.opacity = '0.9';
        pulseRef.current.style.transform = 'translate(-50%, -50%) scale(1.6)';
      }
    };

    const onUp = () => {
      pressed = false;
      if (pulseRef.current) {
        pulseRef.current.style.opacity = '0';
        pulseRef.current.style.transform = 'translate(-50%, -50%) scale(0.6)';
      }
    };

    const onLeave = () => {
      visible = false;
    };

    const tick = () => {
      const wrap = wrapRef.current;
      if (wrap) {
        wrap.style.opacity = visible ? '1' : '0';
        const scale = pressed ? 0.86 : 1;
        wrap.style.transform = `translate3d(${mx}px, ${my}px, 0) scale(${scale})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] transition-opacity duration-100"
      style={{ opacity: 0, willChange: 'transform' }}
    >
      {/* Subtle Sukuna flame click pulse */}
      <div
        ref={pulseRef}
        className="absolute left-0 top-0 h-8 w-8 rounded-full border-2 border-rose-500/80 bg-rose-500/15 transition-all duration-200"
        style={{ opacity: 0, transform: 'translate(-50%, -50%) scale(0.6)' }}
      />
      <img
        src={isPointer ? '/cursors/jjk-pointer.png' : '/cursors/jjk-cursor.png'}
        alt=""
        draggable={false}
        className="select-none drop-shadow-[0_6px_12px_rgba(127,29,29,0.45)]"
        style={{
          width: isPointer ? 40 : 36,
          height: isPointer ? 40 : 36,
          transform: isPointer ? 'translate(-6px, -8px)' : 'translate(-7px, -5px)',
        }}
      />
    </div>
  );
}
