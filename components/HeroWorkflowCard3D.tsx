"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  FileText,
  Cpu,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import {
  buildHeroPipelineStages,
  computeTiltAngles,
  HeroPipelineStage,
} from "../lib/workflow-preview";

interface HeroWorkflowCard3DProps {
  paperCount: number;
  highImpactCount: number;
  totalDrawbacks: number;
  consentingStudentCount: number;
  onNavigateWorkflow: (
    wf: "upload" | "library" | "drawbacks" | "collaborators"
  ) => void;
}

const STAGE_ICONS: Record<
  HeroPipelineStage["id"],
  React.ComponentType<{ className?: string }>
> = {
  upload: FileText,
  methodology: Cpu,
  drawbacks: ShieldAlert,
  solution: Sparkles,
};

const ACCENT_STYLES: Record<
  HeroPipelineStage["accent"],
  {
    activeBorder: string;
    activeGlow: string;
    iconBg: string;
    telemetryText: string;
    pulseStroke: string;
  }
> = {
  cyan: {
    activeBorder: "border-cyan-400/65",
    activeGlow: "shadow-[0_0_24px_-4px_rgba(34,211,238,0.42)]",
    iconBg: "bg-cyan-400/15 text-cyan-300 border-cyan-400/35",
    telemetryText: "text-cyan-300",
    pulseStroke: "#22d3ee",
  },
  indigo: {
    activeBorder: "border-indigo-400/70",
    activeGlow: "shadow-[0_0_24px_-4px_rgba(129,140,248,0.45)]",
    iconBg: "bg-indigo-400/15 text-indigo-300 border-indigo-400/35",
    telemetryText: "text-indigo-300",
    pulseStroke: "#818cf8",
  },
  rose: {
    activeBorder: "border-rose-400/65",
    activeGlow: "shadow-[0_0_24px_-4px_rgba(251,113,133,0.4)]",
    iconBg: "bg-rose-400/15 text-rose-300 border-rose-400/35",
    telemetryText: "text-rose-300",
    pulseStroke: "#fb7185",
  },
  emerald: {
    activeBorder: "border-emerald-400/65",
    activeGlow: "shadow-[0_0_24px_-4px_rgba(52,211,153,0.4)]",
    iconBg: "bg-emerald-400/15 text-emerald-300 border-emerald-400/35",
    telemetryText: "text-emerald-300",
    pulseStroke: "#34d399",
  },
};

export function HeroWorkflowCard3D({
  paperCount,
  highImpactCount,
  totalDrawbacks,
  consentingStudentCount,
  onNavigateWorkflow,
}: HeroWorkflowCard3DProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  const stages = useMemo(
    () =>
      buildHeroPipelineStages({
        paperCount,
        highImpactCount,
        totalDrawbacks,
        consentingStudentCount,
      }),
    [paperCount, highImpactCount, totalDrawbacks, consentingStudentCount]
  );

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Smooth looping 4-stage workflow cycle
  useEffect(() => {
    if (prefersReduced || isPaused) return;
    const interval = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % stages.length);
    }, 2350);
    return () => window.clearInterval(interval);
  }, [prefersReduced, isPaused, stages.length]);

  // Smooth spring-backed 3D perspective tilt + cursor specular sheen
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawSheenX = useMotionValue(50);
  const rawSheenY = useMotionValue(20);
  const rawSheenOpacity = useMotionValue(0.35);

  const rotateX = useSpring(rawRotateX, { stiffness: 210, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 210, damping: 24, mass: 0.6 });
  const sheenX = useSpring(rawSheenX, { stiffness: 180, damping: 26 });
  const sheenY = useSpring(rawSheenY, { stiffness: 180, damping: 26 });
  const sheenOpacity = useSpring(rawSheenOpacity, { stiffness: 200, damping: 28 });

  const glassSheenBg = useMotionTemplate`radial-gradient(420px circle at ${sheenX}% ${sheenY}%, rgba(165, 180, 252, 0.22), rgba(34, 211, 238, 0.09) 38%, transparent 72%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const relY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const tilt = computeTiltAngles(relX, relY, 7.5, 8.5);
    rawRotateX.set(tilt.rotateX);
    rawRotateY.set(tilt.rotateY);
    rawSheenX.set(tilt.sheenX);
    rawSheenY.set(tilt.sheenY);
    rawSheenOpacity.set(0.85);
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawSheenX.set(50);
    rawSheenY.set(20);
    rawSheenOpacity.set(0.35);
  };

  const activeStage = stages[activeStageIdx] || stages[0];

  return (
    <div
      className="relative w-full"
      style={{ perspective: "1100px" }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Subtle indigo/cyan depth halo behind glass plate */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-2xl bg-gradient-to-tr from-indigo-500/20 via-cyan-400/12 to-indigo-400/15 blur-xl opacity-75"
      />

      <motion.div
        ref={cardRef}
        data-testid="hero-workflow-3d-card"
        style={{
          rotateX: prefersReduced ? 0 : rotateX,
          rotateY: prefersReduced ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        className="relative rounded-2xl bg-slate-950/78 backdrop-blur-xl border border-white/14 shadow-[0_24px_60px_-16px_rgba(2,6,23,0.75)] p-4 sm:p-5 overflow-hidden"
      >
        {/* Specular glass sheen following cursor */}
        <motion.div
          aria-hidden="true"
          style={{
            background: glassSheenBg,
            opacity: sheenOpacity,
          }}
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl"
        />

        {/* Crisp top specular edge hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
        />

        {/* Card Header: Pipeline Title + Live Stage Readout */}
        <div className="relative z-20 flex items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/10">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white tracking-tight">
              Research Analysis Pipeline
            </p>
            <p className="font-mono text-[11px] text-indigo-300/90 tabular-nums truncate">
              Stage {activeStage.stepNumber} of 04 · {activeStage.telemetry}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateWorkflow(activeStage.targetWorkflow)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-indigo-200 bg-white/[0.06] hover:bg-indigo-500/30 border border-white/12 hover:border-indigo-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Stage</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* 4-Stage Interactive Node Workflow + Glowing SVG Connectors */}
        <div className="relative z-20 pl-7">
          {/* Glowing SVG Path Rail with Animated Light Pulses */}
          <svg
            aria-hidden="true"
            viewBox="0 0 28 296"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-0 top-3 bottom-3 w-7 h-[calc(100%-24px)] overflow-visible"
          >
            <defs>
              <linearGradient
                id="heroPipelineRailGrad"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#818cf8" stopOpacity="0.9" />
                <stop offset="75%" stopColor="#fb7185" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.9" />
              </linearGradient>
              <filter
                id="heroPulseGlow"
                x="-80%"
                y="-80%"
                width="260%"
                height="260%"
              >
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Base vertical spine + curved horizontal taps into each node */}
            <path
              d="M 10 22 L 10 274"
              fill="none"
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {[22, 106, 190, 274].map((yPos, idx) => (
              <g key={yPos}>
                <path
                  d={`M 10 ${yPos} C 16 ${yPos}, 20 ${yPos}, 26 ${yPos}`}
                  fill="none"
                  stroke={
                    idx <= activeStageIdx
                      ? ACCENT_STYLES[stages[idx].accent].pulseStroke
                      : "rgba(148, 163, 184, 0.25)"
                  }
                  strokeWidth={idx === activeStageIdx ? "2.4" : "1.5"}
                  strokeLinecap="round"
                />
                {!prefersReduced && idx === activeStageIdx && (
                  <path
                    d={`M 10 ${yPos} C 16 ${yPos}, 20 ${yPos}, 26 ${yPos}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    filter="url(#heroPulseGlow)"
                    className="svg-branch-pulse"
                  />
                )}
              </g>
            ))}

            {/* Glowing progressive active segment rail */}
            <motion.path
              d="M 10 22 L 10 274"
              fill="none"
              stroke="url(#heroPipelineRailGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              filter="url(#heroPulseGlow)"
              initial={false}
              animate={{
                pathLength:
                  activeStageIdx === 0
                    ? 0.08
                    : activeStageIdx === 1
                    ? 0.38
                    : activeStageIdx === 2
                    ? 0.68
                    : 1,
              }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Animated SVG stroke-dashoffset light pulse stream flowing down the spine */}
            {!prefersReduced && (
              <path
                d="M 10 22 L 10 274"
                fill="none"
                stroke="url(#heroPipelineRailGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                filter="url(#heroPulseGlow)"
                className="svg-pulse-stream"
              />
            )}

            {/* Animated light pulse orb traveling continuously along the SVG connector */}
            {!prefersReduced && (
              <motion.circle
                cx={10}
                cy={22}
                r={4}
                fill={ACCENT_STYLES[activeStage.accent].pulseStroke}
                filter="url(#heroPulseGlow)"
                initial={{ y: 0, opacity: 0.45 }}
                animate={{
                  y: [0, 84, 168, 252],
                  opacity: [0.45, 1, 1, 0.7],
                }}
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            )}

            {/* Node anchor circles along spine */}
            {[22, 106, 190, 274].map((yPos, idx) => {
              const isCurrent = idx === activeStageIdx;
              const isDone = idx < activeStageIdx;
              const stroke = ACCENT_STYLES[stages[idx].accent].pulseStroke;
              return (
                <circle
                  key={`anchor-${yPos}`}
                  cx="10"
                  cy={yPos}
                  r={isCurrent ? 4.5 : 3}
                  fill={isCurrent || isDone ? stroke : "#0f172a"}
                  stroke={isCurrent || isDone ? stroke : "rgba(148,163,184,0.45)"}
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>

          {/* 4 Interactive Clickable Stage Node Cards (hover pauses auto-loop on stage) */}
          <div
            className="space-y-2.5"
            onMouseLeave={() => setIsPaused(false)}
          >
            {stages.map((stage, idx) => {
              const Icon = STAGE_ICONS[stage.id];
              const isCurrent = idx === activeStageIdx;
              const isDone = idx < activeStageIdx;
              const accentStyle = ACCENT_STYLES[stage.accent];

              return (
                <motion.button
                  key={stage.id}
                  type="button"
                  onMouseEnter={() => {
                    setIsPaused(true);
                    setActiveStageIdx(idx);
                  }}
                  onFocus={() => {
                    setIsPaused(true);
                    setActiveStageIdx(idx);
                  }}
                  onClick={() => onNavigateWorkflow(stage.targetWorkflow)}
                  animate={{
                    x: isCurrent ? 3 : 0,
                  }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full text-left rounded-xl px-3.5 py-2.5 border transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                    isCurrent
                      ? `bg-white/[0.09] ${accentStyle.activeBorder} ${accentStyle.activeGlow}`
                      : "bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isCurrent
                          ? accentStyle.iconBg
                          : "bg-slate-900/70 text-slate-400 border-white/10"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isCurrent ? "text-white" : "text-slate-200"
                        }`}
                      >
                        {stage.label}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {isCurrent ? (
                          <span
                            className={`font-mono font-medium tabular-nums ${accentStyle.telemetryText}`}
                          >
                            {stage.telemetry}
                          </span>
                        ) : (
                          stage.subtitle
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-[10px] font-semibold text-slate-400 tabular-nums shrink-0">
                    {stage.stepNumber}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
