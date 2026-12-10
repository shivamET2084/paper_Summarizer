"use client";

import React, { useState } from "react";
import { Check, Copy, Quote } from "lucide-react";
import { ResearchPaperRecord, formatCitation } from "../lib/research-engine";

interface CitationExportBarProps {
  paper: ResearchPaperRecord;
  compact?: boolean;
  onCopied?: (style: "bibtex" | "apa" | "ieee", paperTitle: string) => void;
}

const STYLES: Array<{ id: "bibtex" | "apa" | "ieee"; label: string }> = [
  { id: "bibtex", label: "BibTeX" },
  { id: "apa", label: "APA" },
  { id: "ieee", label: "IEEE" },
];

export function CitationExportBar({
  paper,
  compact = false,
  onCopied,
}: CitationExportBarProps) {
  const [copiedStyle, setCopiedStyle] = useState<"bibtex" | "apa" | "ieee" | null>(
    null
  );
  const [previewStyle, setPreviewStyle] = useState<"bibtex" | "apa" | "ieee" | null>(
    null
  );

  const handleCopy = async (style: "bibtex" | "apa" | "ieee") => {
    const citationText = formatCitation(paper, style);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(citationText);
      } else if (typeof document !== "undefined") {
        const ta = document.createElement("textarea");
        ta.value = citationText;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      // Clipboard blocked in restricted iframe; still surface toast & preview
    }

    setCopiedStyle(style);
    if (!compact) setPreviewStyle(style);
    onCopied?.(style, paper.title);
    window.setTimeout(() => setCopiedStyle(null), 1800);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Quote className="w-3.5 h-3.5 text-slate-400" />
          <span>Cite:</span>
        </span>
        {STYLES.map((style) => {
          const isCopied = copiedStyle === style.id;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => handleCopy(style.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] ${
                isCopied
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/50"
              }`}
            >
              {isCopied ? (
                <Check className="w-3 h-3 text-emerald-600" />
              ) : (
                <Copy className="w-3 h-3 text-slate-400" />
              )}
              <span>{isCopied ? "Copied!" : style.label}</span>
            </button>
          );
        })}
      </div>

      {!compact && previewStyle && (
        <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed">
          {formatCitation(paper, previewStyle)}
        </pre>
      )}
    </div>
  );
}
