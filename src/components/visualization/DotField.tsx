"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative dot matrix for the home hero: a grid of ink dots in which a slowly drifting "operational shape"
 * lights up in the accent colour. It carries no data. Static frame when the reader prefers reduced motion.
 */
export function DotField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--foreground").trim() || "#ece6dc";
    const accent = css.getPropertyValue("--institutional-blue").trim() || "#8fb3cc";
    const red = css.getPropertyValue("--deep-red").trim() || "#e06b77";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gap = 12;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const cols = Math.floor(w / gap);
      const rows = Math.floor(h / gap);
      const ox = (w - (cols - 1) * gap) / 2;
      const oy = (h - (rows - 1) * gap) / 2;
      const s = t / 1000;
      // Two moving centres; the shape is where their fields overlap.
      const ax = cols * (0.5 + 0.28 * Math.sin(s * 0.23));
      const ay = rows * (0.5 + 0.3 * Math.cos(s * 0.19));
      const bx = cols * (0.5 + 0.3 * Math.cos(s * 0.17 + 1));
      const by = rows * (0.5 + 0.26 * Math.sin(s * 0.21 + 2));
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const da = Math.hypot(i - ax, j - ay);
          const db = Math.hypot(i - bx, j - by);
          const f = Math.exp(-da / 7) + Math.exp(-db / 9) + 0.25 * Math.sin(i * 0.45 + s * 0.8) * Math.cos(j * 0.4 - s * 0.6);
          const x = ox + i * gap;
          const y = oy + j * gap;
          if (f > 0.9) {
            ctx.fillStyle = (i * 7 + j * 13) % 41 === 0 ? red : accent;
            ctx.globalAlpha = Math.min(1, 0.45 + (f - 0.9));
            ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
          } else {
            ctx.fillStyle = ink;
            ctx.globalAlpha = 0.12 + Math.max(0, f) * 0.25;
            ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(8000);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (still) draw(8000);
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
