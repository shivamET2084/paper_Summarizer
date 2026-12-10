"use client";

import React from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Lightbulb,
  Cpu,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { DrawbackSolutionItem, DrawbackSeverity } from "../lib/research-engine";
import {
  computeAuditPipelineProgress,
  GEMINI_AUDIT_STEPS,
} from "../lib/workflow-preview";
import {
  clearSpotlightUpdate,
  scheduleSpotlightUpdate,
} from "./InteractiveAtmosphere";

interface DrawbackSolutionCardsProps {
  items: Array<DrawbackSolutionItem & { paperId?: string; paperTitle?: string }>;
  paperId?: string;
  showPaperContext?: boolean;
}

function SeverityIndicator({ severity }: { severity: DrawbackSeverity }) {
  if (severity === "High") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
        <span>High Impact</span>
      </span>
    );
  }
  if (severity === "Medium") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
        <span>Medium Impact</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
      <Info className="w-3.5 h-3.5 text-slate-500" />
      <span>Low Impact</span>
    </span>
  );
}

/**
 * Compact live animated directional connector (`Drawback` ---> `Gemini Fix`).
 * Animated indigo/violet SVG stroke-dashoffset pulse speeds up & glows softly on row hover.
 */
function AuditFlowConnector({ idSuffix }: { idSuffix: string }) {
  const gradId = `audit-flow-grad-${idSuffix}`;

  return (
    <div
      aria-hidden="true"
      className="flex flex-row lg:flex-col items-center justify-center gap-1.5 py-1 lg:py-0 lg:px-1 shrink-0 select-none"
    >
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-tight text-slate-400 group-hover:text-indigo-700 transition-colors">
        <span>Drawback</span>
      </div>

      {/* Horizontal directional pulse connector on desktop, compact vertical indicator on mobile */}
      <div className="relative flex items-center justify-center w-20 lg:w-24 h-7 rounded-full bg-indigo-50/70 group-hover:bg-indigo-100/80 border border-indigo-200/70 group-hover:border-indigo-400/70 group-hover:shadow-[0_0_18px_-3px_rgba(99,102,241,0.45)] transition-all duration-200 px-2">
        <svg
          viewBox="0 0 80 18"
          className="w-full h-4 overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="55%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>

          {/* Subtle base rail */}
          <path
            d="M 4 9 L 68 9"
            stroke="rgba(99, 102, 241, 0.24)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Animated stroke-dashoffset indigo/violet light pulse */}
          <path
            d="M 4 9 L 68 9"
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            className="audit-flow-dash"
          />

          {/* Crisp directional arrowhead */}
          <path
            d="M 64 4.5 L 72 9 L 64 13.5"
            stroke="#6366f1"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </svg>
      </div>

      <div className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold tracking-tight text-indigo-600 group-hover:text-violet-700 transition-colors">
        <Sparkles className="w-2.5 h-2.5" />
        <span>Gemini Fix</span>
      </div>
    </div>
  );
}

export function DrawbackSolutionCards({
  items,
  paperId,
  showPaperContext = false,
}: DrawbackSolutionCardsProps) {
  if (!items || items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
        <p className="text-sm font-semibold text-slate-900">
          No matching limitations for this severity filter
        </p>
        <p className="text-xs text-slate-500">
          Switch back to All Severities or run the Gemini Drawback &amp; Solution Engine on this paper.
        </p>
      </div>
    );
  }

  const handleCardMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    scheduleSpotlightUpdate(e.currentTarget, e.clientX, e.clientY);
  };

  const handleCardMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
    clearSpotlightUpdate(e.currentTarget);
  };

  return (
    <div className="space-y-4">
      {items.map((item, idx) => {
        const cardKey = `${item.paperId || paperId || "paper"}-${item.id || "ds"}-${idx}`;
        const safeId = cardKey.replace(/[^a-zA-Z0-9_-]/g, "");
        return (
          <motion.article
            key={cardKey}
            data-cursor="card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: idx * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={{ y: -3 }}
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
            className="spotlight-surface spotlight-surface-light group bg-white border border-slate-200 hover:border-indigo-300/90 rounded-xl p-5 sm:p-6 transition-all duration-200 shadow-xs hover:shadow-[0_14px_32px_-12px_rgba(30,41,59,0.16)] space-y-4"
          >
            {/* Header Row: Editorial Index, Category, Optional Paper Title & Accessible Severity */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {item.category}
                </span>
                {showPaperContext && item.paperTitle && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 truncate max-w-md">
                      {item.paperTitle}
                    </span>
                  </>
                )}
              </div>
              <SeverityIndicator severity={item.severity} />
            </div>

            {/* Side-by-Side Limitation -> Live Animated Flow Connector -> Proposed Solution */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-stretch">
              {/* Left Side: Detected Limitation */}
              <div className="bg-slate-50/90 border border-slate-200/80 group-hover:border-slate-300/80 rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500">
                    Detected Drawback / Limitation
                  </p>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {item.limitation}
                  </p>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200/70">
                  <strong className="text-slate-700 font-semibold">Evidence:</strong>{" "}
                  {item.evidence}
                </p>
              </div>

              {/* Center Live Animated Directional Pulse Connector */}
              <AuditFlowConnector idSuffix={safeId} />

              {/* Right Side: Actionable Proposed Solution */}
              <div className="bg-indigo-50/45 border border-indigo-200/70 group-hover:border-indigo-300/85 rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors">
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                    <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Actionable Proposed Solution</span>
                  </p>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {item.proposedSolution}
                  </p>
                </div>
                <div className="pt-2 border-t border-indigo-200/60 flex items-start gap-2 text-xs text-slate-700">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Recommended Stack / Dataset:
                    </strong>{" "}
                    <span className="font-mono text-indigo-800">
                      {item.suggestedArchitectureOrDataset}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}

/**
 * Sleek inline 3-step pipeline bar displayed when running the Gemini Drawback Engine:
 * Scanning Clauses -> Detecting Gaps -> Mapping Stack & Datasets
 */
export function GeminiAuditPipelineBar({
  activeStep,
  paperTitle,
}: {
  activeStep: number;
  paperTitle?: string;
}) {
  const progressPct = computeAuditPipelineProgress(activeStep);

  return (
    <motion.div
      data-testid="gemini-audit-pipeline-bar"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      role="status"
      aria-live="polite"
      className="bg-white border border-indigo-200/90 rounded-xl p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
          <p className="text-xs font-bold text-slate-900 truncate">
            Gemini Drawback Engine Running
            {paperTitle ? ` · ${paperTitle}` : ""}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
          {progressPct}%
        </span>
      </div>

      {/* Smooth Progress Rail */}
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500"
          initial={{ width: "8%" }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      {/* 3 Pipeline Step Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {GEMINI_AUDIT_STEPS.map((step, idx) => {
          const isDone = activeStep > idx;
          const isActive = activeStep === idx;
          return (
            <div
              key={step.id}
              className={`rounded-lg border p-3 transition-all duration-200 ${
                isDone
                  ? "bg-emerald-50/60 border-emerald-200"
                  : isActive
                  ? "bg-indigo-50/75 border-indigo-300 shadow-2xs"
                  : "bg-slate-50/70 border-slate-200/75 opacity-70"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] font-semibold text-slate-500 tabular-nums">
                  Step {step.index}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : isActive ? (
                  <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin shrink-0" />
                ) : null}
              </div>
              <p
                className={`text-xs font-bold ${
                  isDone
                    ? "text-emerald-900"
                    : isActive
                    ? "text-indigo-900"
                    : "text-slate-600"
                }`}
              >
                {step.label}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                {step.detail}
              </p>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

export function DrawbackSolutionSkeleton() {
  return (
    <div className="space-y-4" aria-label="Analyzing paper drawbacks with Gemini AI">
      {[0, 1].map((idx) => (
        <div
          key={idx}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-48 bg-slate-200 rounded" />
            <div className="h-4 w-24 bg-slate-200 rounded" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-28 bg-slate-100 rounded-lg" />
            <div className="h-28 bg-indigo-50/60 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
