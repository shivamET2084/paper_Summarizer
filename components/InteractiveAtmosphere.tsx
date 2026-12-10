"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { lerpValue } from "../lib/workflow-preview";

/**
 * Schedules a batched 60fps requestAnimationFrame update for CSS --mouse-x / --mouse-y
 * directly on the target element with zero React state updates or re-renders.
 */
const pendingSpotlightFrames = new WeakMap<HTMLElement, number>();

export function scheduleSpotlightUpdate(
  el: HTMLElement,
  clientX: number,
  clientY: number
) {
  const existing = pendingSpotlightFrames.get(el);
  if (existing) {
    window.cancelAnimationFrame(existing);
  }
  const rafId = window.requestAnimationFrame(() => {
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mouse-x", `${(clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty("--mouse-y", `${(clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty("--spot-opacity", "1");
    pendingSpotlightFrames.delete(el);
  });
  pendingSpotlightFrames.set(el, rafId);
}

export function clearSpotlightUpdate(el: HTMLElement) {
  const existing = pendingSpotlightFrames.get(el);
  if (existing) {
    window.cancelAnimationFrame(existing);
    pendingSpotlightFrames.delete(el);
  }
  el.style.setProperty("--spot-opacity", "0");
}

/**
 * Buttery-smooth desktop-only 60fps cursor physics:
 * - Subtle 6px inner dot tracks 1:1 instantly via translate3d
 * - Outer indigo ring trails smoothly via rAF + lerp (0.18)
 * - Softly scales up & tints when hovering buttons, sidebar tabs, dropdowns, and Limitation -> Solution cards
 * - Tactile shrink on mousedown; auto-hides when leaving the window or on touch devices
 */
export function CustomCursorRing() {
  const prefersReduced = useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReduced || typeof window === "undefined") return;
    const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
    const updateEnabled = () => setEnabled(finePointer.matches);
    const initTimer = window.setTimeout(updateEnabled, 0);
    finePointer.addEventListener("change", updateEnabled);
    return () => {
      window.clearTimeout(initTimer);
      finePointer.removeEventListener("change", updateEnabled);
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (!enabled) return;

    let targetX = -120;
    let targetY = -120;
    let ringX = -120;
    let ringY = -120;
    let ringScale = 1;
    let targetScale = 1;
    let visible = false;
    let isPressed = false;
    let hoverKind: "none" | "interactive" | "card" = "none";
    let rafId = 0;

    const classifyTarget = (
      target: EventTarget | null
    ): "none" | "interactive" | "card" => {
      if (!(target instanceof Element)) return "none";
      if (
        target.closest(
          'button, a, select, input, textarea, [role="tab"], [role="button"], [data-cursor="interactive"]'
        )
      ) {
        return "interactive";
      }
      if (target.closest('[data-cursor="card"]')) {
        return "card";
      }
      return "none";
    };

    const resolveScale = (
      kind: "none" | "interactive" | "card",
      pressed: boolean
    ) => {
      if (pressed) return kind === "interactive" ? 1.15 : 0.78;
      if (kind === "interactive") return 1.62;
      if (kind === "card") return 1.32;
      return 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        visible = false;
        return;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      hoverKind = classifyTarget(e.target);
      targetScale = resolveScale(hoverKind, isPressed);

      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        visible = true;
      }

      // 1:1 instant tracking for the subtle 6px inner dot
      const dotEl = dotRef.current;
      if (dotEl) {
        dotEl.style.opacity = "1";
        dotEl.style.transform = `translate3d(${targetX - 3}px, ${
          targetY - 3
        }px, 0) scale(${isPressed ? 0.75 : 1})`;
        dotEl.dataset.hover = hoverKind;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      isPressed = true;
      targetScale = resolveScale(hoverKind, true);
      const dotEl = dotRef.current;
      if (dotEl && visible) {
        dotEl.style.transform = `translate3d(${targetX - 3}px, ${
          targetY - 3
        }px, 0) scale(0.75)`;
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      isPressed = false;
      hoverKind = classifyTarget(e.target);
      targetScale = resolveScale(hoverKind, false);
    };

    const hideCursor = () => {
      visible = false;
      isPressed = false;
      const dotEl = dotRef.current;
      if (dotEl) dotEl.style.opacity = "0";
      const ringEl = ringRef.current;
      if (ringEl) ringEl.style.opacity = "0";
    };

    const handleWindowMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        hideCursor();
      }
    };

    const render = () => {
      ringX = lerpValue(ringX, targetX, 0.18);
      ringY = lerpValue(ringY, targetY, 0.18);
      ringScale = lerpValue(ringScale, targetScale, 0.22);

      const ringEl = ringRef.current;
      if (ringEl) {
        ringEl.style.opacity = visible ? "1" : "0";
        ringEl.style.transform = `translate3d(${(ringX - 16).toFixed(2)}px, ${(
          ringY - 16
        ).toFixed(2)}px, 0) scale(${ringScale.toFixed(3)})`;
        ringEl.dataset.hover = hoverKind;
        ringEl.dataset.pressed = isPressed ? "true" : "false";
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("mouseout", handleWindowMouseOut, { passive: true });
    window.addEventListener("blur", hideCursor);
    document.addEventListener("mouseleave", hideCursor);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("mouseout", handleWindowMouseOut);
      window.removeEventListener("blur", hideCursor);
      document.removeEventListener("mouseleave", hideCursor);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        data-testid="custom-cursor-ring"
        data-hover="none"
        data-pressed="false"
        className="cursor-ring-overlay pointer-events-none fixed top-0 left-0 z-[60] w-8 h-8 rounded-full opacity-0"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        data-testid="custom-cursor-dot"
        data-hover="none"
        className="cursor-dot-overlay pointer-events-none fixed top-0 left-0 z-[61] w-1.5 h-1.5 rounded-full opacity-0"
      />
    </>
  );
}

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
  tone?: "light" | "dark";
  as?: "div" | "article" | "section";
}

/**
 * Lightweight cursor-following ambient radial spotlight & border-glow tracker.
 * Updates --mouse-x / --mouse-y via requestAnimationFrame (0 React re-renders).
 */
export function SpotlightSurface({
  children,
  className = "",
  tone = "light",
  as = "div",
}: SpotlightSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = containerRef.current;
    if (!el) return;
    scheduleSpotlightUpdate(el, e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    const el = containerRef.current;
    if (!el) return;
    clearSpotlightUpdate(el);
  };

  const Component = as;
  const toneClass =
    tone === "dark" ? "spotlight-surface-dark" : "spotlight-surface-light";

  return (
    <Component
      ref={containerRef as React.RefObject<HTMLDivElement>}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`spotlight-surface ${toneClass} ${className}`}
    >
      {children}
    </Component>
  );
}

interface FocusRevealSectionProps {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
  delay?: number;
}

/**
 * Smooth blur-to-sharp focus-in reveal transition on scroll.
 * Immediate sections (above-the-fold hero) settle immediately without waiting for scroll.
 */
export function FocusRevealSection({
  children,
  className = "",
  immediate = false,
  delay = 0,
}: FocusRevealSectionProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0.72, y: 12, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0.25, y: 18, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle vertical glowing light line connecting main page sections on scroll.
 * Uses GPU-accelerated scaleY driven by useScroll + useSpring.
 */
export function ScrollLightRail({ children }: { children: React.ReactNode }) {
  const railContainerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: railContainerRef,
    offset: ["start 120px", "end end"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <div ref={railContainerRef} className="relative xl:pl-6">
      {/* Subtle vertical glowing light rail connecting sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden xl:block absolute left-1 top-6 bottom-6 w-[2px] rounded-full bg-slate-200/85 overflow-hidden"
      >
        <motion.div
          style={{
            scaleY: prefersReduced ? 1 : smoothProgress,
            transformOrigin: "top center",
          }}
          className="w-full h-full bg-gradient-to-b from-cyan-400 via-indigo-500 to-indigo-700 shadow-[0_0_12px_rgba(99,102,241,0.75)]"
        />
      </div>

      {/* Subtle ambient glow along the top rail origin */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden xl:block absolute left-[1px] top-5 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]"
      />

      {children}
    </div>
  );
}
