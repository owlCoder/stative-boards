"use client";

import { useEffect, useRef } from "react";

const GAP = 26;
const REACH = 170;
const RIPPLE_MS = 900;

/**
 * A grid of dots behind the sign-in panel that leans away from the pointer and
 * ripples when clicked. Draws only while something is moving, and stays still
 * for people who ask for reduced motion.
 */
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !host || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    const target = { x: -999, y: -999, strength: 0 };
    const pointer = { ...target };
    let ripples: { x: number; y: number; start: number }[] = [];

    const draw = (now: number) => {
      frame = 0;
      pointer.x += (target.x - pointer.x) * 0.2;
      pointer.y += (target.y - pointer.y) * 0.2;
      pointer.strength += (target.strength - pointer.strength) * 0.12;
      ripples = ripples.filter((ripple) => now - ripple.start < RIPPLE_MS);

      context.clearRect(0, 0, width, height);
      context.fillStyle = "#101112";
      for (let y = GAP / 2; y < height; y += GAP) {
        for (let x = GAP / 2; x < width; x += GAP) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy) || 1;
          const near = Math.max(0, 1 - distance / REACH) ** 2 * pointer.strength;
          let wave = 0;
          for (const ripple of ripples) {
            const age = (now - ripple.start) / RIPPLE_MS;
            const edge = Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - age * 520);
            wave = Math.max(wave, Math.max(0, 1 - edge / 44) * (1 - age));
          }
          const push = near * 12;
          context.globalAlpha = 0.2 + near * 0.6 + wave * 0.55;
          context.beginPath();
          context.arc(x + (dx / distance) * push, y + (dy / distance) * push, 1.5 + near * 3.4 + wave * 3, 0, Math.PI * 2);
          context.fill();
        }
      }

      const moving =
        ripples.length > 0 ||
        Math.abs(target.strength - pointer.strength) > 0.005 ||
        (target.strength > 0 && Math.hypot(target.x - pointer.x, target.y - pointer.y) > 0.5);
      if (moving) schedule();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const scale = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      schedule();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const at = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const move = (event: PointerEvent) => {
      const { x, y } = at(event);
      // Entering from outside starts where the pointer is, not across the panel.
      if (target.strength === 0) Object.assign(pointer, { x, y });
      Object.assign(target, { x, y, strength: 1 });
      schedule();
    };
    const leave = () => {
      target.strength = 0;
      schedule();
    };
    const press = (event: PointerEvent) => {
      ripples.push({ ...at(event), start: performance.now() });
      schedule();
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) {
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", leave);
      host.addEventListener("pointerdown", press);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerdown", press);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" data-testid="dot-field" className="absolute inset-0 size-full" />;
}
