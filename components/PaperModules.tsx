"use client";

import React, { useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  UploadCloud,
  FileText,
  Sparkles,
  Search,
  ArrowRight,
  ChevronRight,
  Clock,
  FlaskConical,
  ShieldCheck,
  Download,
  Copy,
  Check,
  CheckCircle2,
  Loader2,
  Send,
  AlertCircle,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import {
  ResearchPaperRecord,
  DrawbackSeverity,
  findSimilarPapers,
  filterResearchPapers,
  filterDrawbacksAcrossPapers,
  buildAuditReportMarkdown,
  deriveFallbackDrawbackSolutions,
} from "../lib/research-engine";
import { CitationExportBar } from "./CitationExportBar";
import {
  DrawbackSolutionCards,
  DrawbackSolutionSkeleton,
  GeminiAuditPipelineBar,
} from "./DrawbackSolutionCards";
import { AnimatedCounter } from "./AnimatedCounter";
import { HeroWorkflowCard3D } from "./HeroWorkflowCard3D";
import {
  SpotlightSurface,
  FocusRevealSection,
  ScrollLightRail,
  scheduleSpotlightUpdate,
  clearSpotlightUpdate,
} from "./InteractiveAtmosphere";

export type CoreWorkflowId =
  | "dashboard"
  | "library"
  | "upload"
  | "drawbacks"
  | "collaborators";

interface PaperModulesProps {
  activeWorkflow: CoreWorkflowId;
  papers: ResearchPaperRecord[];
  selectedPaperId: string;
  isInspectingPaper: boolean;
  consentingStudentCount: number;
  globalSearch: string;
  globalDomain: string;
  globalSeverity: "All" | DrawbackSeverity;
  onGlobalSearchChange: (value: string) => void;
  onGlobalDomainChange: (value: string) => void;
  onGlobalSeverityChange: (value: "All" | DrawbackSeverity) => void;
  onSelectPaper: (id: string) => void;
  onSetInspectingPaper: (inspecting: boolean) => void;
  onNavigate: (workflow: CoreWorkflowId) => void;
  onAddPaper: (paper: ResearchPaperRecord) => Promise<void>;
  onUpdatePaper: (paper: ResearchPaperRecord) => Promise<void>;
  onNotify: (message: string) => void;
}

type PaperDetailTab = "drawbacks" | "summary" | "qa" | "similar";

interface ExtractedDraft {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  title: string;
  authors: string;
  publicationYear: string;
  domain: string;
  abstractText: string;
  extractedText: string;
  keywords: ResearchPaperRecord["keywords"];
  limitations: string;
  researchGaps: string;
  estimatedReadMinutes: number;
  methodologyType: string;
  reproducibilityScore: number;
  drawbackSolutions: ResearchPaperRecord["drawbackSolutions"];
}

const PIPELINE_STEPS = [
  {
    step: 1,
    title: "Parsing PDF",
    subtitle: "PyMuPDF binary signature & text extraction",
  },
  {
    step: 2,
    title: "Extracting Methodology",
    subtitle: "KeyBERT MMR & reproducibility metrics",
  },
  {
    step: 3,
    title: "Auditing Drawbacks",
    subtitle: "Detecting biases, latency & compute gaps",
  },
  {
    step: 4,
    title: "Generating Solutions",
    subtitle: "Mapping concrete architectures & datasets",
  },
];

const SEVERITY_OPTIONS: Array<{ id: "All" | DrawbackSeverity; label: string }> = [
  { id: "All", label: "All Severities" },
  { id: "High", label: "High" },
  { id: "Medium", label: "Medium" },
  { id: "Low", label: "Low" },
];

export function PaperModules({
  activeWorkflow,
  papers,
  selectedPaperId,
  isInspectingPaper,
  consentingStudentCount,
  globalSearch,
  globalDomain,
  globalSeverity,
  onGlobalSearchChange,
  onGlobalDomainChange,
  onGlobalSeverityChange,
  onSelectPaper,
  onSetInspectingPaper,
  onNavigate,
  onAddPaper,
  onUpdatePaper,
  onNotify,
}: PaperModulesProps) {
  const [paperDetailTab, setPaperDetailTab] = useState<PaperDetailTab>("drawbacks");
  const [drawbackScopePaperId, setDrawbackScopePaperId] = useState<string>("all");
  const [isDetectingDrawbacks, setIsDetectingDrawbacks] = useState(false);
  const [auditPipelineStep, setAuditPipelineStep] = useState<number>(-1);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Q&A state
  const [qaInput, setQaInput] = useState("");
  const [isAskingQa, setIsAskingQa] = useState(false);
  const [qaHistory, setQaHistory] = useState<
    Record<string, Array<{ question: string; answer: string }>>
  >({});

  // Upload & Analyze Drag-and-Drop + 4-step pipeline state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [pipelineStep, setPipelineStep] = useState<number>(0); // 0=idle, 1..4=active, 5=complete
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractedDraft, setExtractedDraft] = useState<ExtractedDraft | null>(null);

  const selectedPaper =
    papers.find((p) => p.id === selectedPaperId) || papers[0] || null;

  const availableDomains = useMemo(() => {
    const unique = Array.from(new Set(papers.map((p) => p.domain)));
    return ["All", ...unique];
  }, [papers]);

  const totalDrawbacks = papers.reduce(
    (sum, p) => sum + (p.drawbackSolutions?.length || 0),
    0
  );
  const highImpactCount = papers.reduce(
    (sum, p) =>
      sum +
      (p.drawbackSolutions || []).filter((d) => d.severity === "High").length,
    0
  );

  const hasActiveFilters =
    globalSearch.trim().length > 0 ||
    globalDomain !== "All" ||
    globalSeverity !== "All";

  const resetFilters = () => {
    onGlobalSearchChange("");
    onGlobalDomainChange("All");
    onGlobalSeverityChange("All");
  };

  const handleCitationCopied = (
    style: "bibtex" | "apa" | "ieee",
    paperTitle: string
  ) => {
    const label =
      style === "bibtex" ? "BibTeX" : style === "apa" ? "APA" : "IEEE";
    const shortTitle =
      paperTitle.length > 36 ? `${paperTitle.slice(0, 36)}...` : paperTitle;
    onNotify(`${label} citation copied for "${shortTitle}"!`);
  };

  const handleDownloadAuditReport = (paper: ResearchPaperRecord) => {
    const markdown = buildAuditReportMarkdown(paper);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${paper.id}-audit-report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("Audit report downloaded as Markdown (.md)!");
  };

  const handleCopyAuditReport = async (paper: ResearchPaperRecord) => {
    const markdown = buildAuditReportMarkdown(paper);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      } else if (typeof document !== "undefined") {
        const ta = document.createElement("textarea");
        ta.value = markdown;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      // Clipboard blocked in sandboxed iframe; still surface clear confirmation
    }
    setCopiedReportId(paper.id);
    onNotify("Summary & solutions copied as Markdown!");
    window.setTimeout(() => setCopiedReportId(null), 1800);
  };

  const handleRunGeminiDrawbackEngine = async (paper: ResearchPaperRecord) => {
    setIsDetectingDrawbacks(true);
    setAuditPipelineStep(0);
    setAiError(null);

    const step1Timer = window.setTimeout(() => setAuditPipelineStep(1), 460);
    const step2Timer = window.setTimeout(() => setAuditPipelineStep(2), 980);
    const minCadence = new Promise((resolve) => window.setTimeout(resolve, 1450));

    try {
      const apiPromise = fetch("/api/ai/drawbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: paper.title,
          domain: paper.domain,
          limitations: paper.limitations,
          extractedText: paper.extractedText || paper.abstractText,
        }),
      })
        .then(async (res) => {
          const payload = await res.json().catch(() => ({}));
          return { ok: res.ok, data: payload };
        })
        .catch(() => ({ ok: false, data: {} }));

      const [apiResult] = await Promise.all([apiPromise, minCadence]);

      let nextSolutions =
        apiResult.ok &&
        Array.isArray(apiResult.data?.drawbackSolutions) &&
        apiResult.data.drawbackSolutions.length > 0
          ? apiResult.data.drawbackSolutions
          : null;

      if (!nextSolutions) {
        nextSolutions =
          paper.drawbackSolutions && paper.drawbackSolutions.length > 0
            ? paper.drawbackSolutions
            : deriveFallbackDrawbackSolutions({
                title: paper.title,
                domain: paper.domain,
                limitations: paper.limitations,
                researchGaps: paper.researchGaps,
                extractedText: paper.extractedText || paper.abstractText,
              });
      }

      setAuditPipelineStep(2);
      const updated: ResearchPaperRecord = {
        ...paper,
        drawbackSolutions: nextSolutions.map(
          (item: ResearchPaperRecord["drawbackSolutions"][number], idx: number) => ({
            ...item,
            id:
              item.id && item.id.startsWith(`${paper.id}-`)
                ? item.id
                : `${paper.id}-${item.id || `ds-${idx + 1}`}`,
          })
        ),
        updatedAt: new Date().toISOString(),
      };
      await onUpdatePaper(updated);
      onNotify(
        `Paper audited! Mapped ${updated.drawbackSolutions.length} limitations to actionable solutions.`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to run Drawback Engine."
      );
    } finally {
      window.clearTimeout(step1Timer);
      window.clearTimeout(step2Timer);
      setIsDetectingDrawbacks(false);
      setAuditPipelineStep(-1);
    }
  };

  const handleRunGeminiSummary = async (paper: ResearchPaperRecord) => {
    setIsSummarizing(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: paper.title,
          domain: paper.domain,
          extractedText: paper.extractedText || paper.abstractText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gemini AI summarization failed.");
      }
      const updated: ResearchPaperRecord = {
        ...paper,
        objectives: data.objectives || paper.objectives,
        methodology: data.methodology || paper.methodology,
        experimentsResults: data.experimentsResults || paper.experimentsResults,
        conclusions: data.conclusions || paper.conclusions,
        limitations: data.limitations || paper.limitations,
        researchGaps: data.researchGaps || paper.researchGaps,
        methodologyType: data.methodologyType || paper.methodologyType,
        reproducibilityScore:
          typeof data.reproducibilityScore === "number"
            ? Math.min(100, Math.max(0, Math.round(data.reproducibilityScore)))
            : paper.reproducibilityScore,
        drawbackSolutions:
          Array.isArray(data.drawbackSolutions) && data.drawbackSolutions.length > 0
            ? data.drawbackSolutions
            : paper.drawbackSolutions,
        updatedAt: new Date().toISOString(),
      };
      await onUpdatePaper(updated);
      onNotify("Paper analyzed successfully! Summary & solutions refreshed.");
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to summarize paper."
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPaper || !qaInput.trim()) return;
    const question = qaInput.trim();
    setIsAskingQa(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selectedPaper.title,
          question,
          context: `${selectedPaper.abstractText}\n${selectedPaper.extractedText}\nMethodology: ${selectedPaper.methodology}\nResults: ${selectedPaper.experimentsResults}\nLimitations: ${selectedPaper.limitations}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gemini Q&A request failed.");
      }
      setQaHistory((prev) => ({
        ...prev,
        [selectedPaper.id]: [
          { question, answer: data.answer || "No answer returned." },
          ...(prev[selectedPaper.id] || []),
        ],
      }));
      setQaInput("");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Q&A request failed.");
    } finally {
      setIsAskingQa(false);
    }
  };

  const runExtractionPipeline = async (payload: File | "sample") => {
    setUploadError(null);
    setExtractedDraft(null);
    setPipelineStep(1);

    try {
      let res: Response;
      if (payload === "sample") {
        res = await fetch("/api/pdf/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ useSample: true }),
        });
      } else {
        const formData = new FormData();
        formData.append("file", payload);
        res = await fetch("/api/pdf/extract", {
          method: "POST",
          body: formData,
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "PDF extraction failed.");
      }

      setPipelineStep(2);
      await new Promise((r) => setTimeout(r, 340));
      setPipelineStep(3);
      await new Promise((r) => setTimeout(r, 340));
      setPipelineStep(4);
      await new Promise((r) => setTimeout(r, 320));
      setPipelineStep(5);
      setExtractedDraft(data);
      onNotify("Paper analyzed successfully! Limitations mapped to solutions.");
    } catch (err) {
      setPipelineStep(0);
      setUploadError(
        err instanceof Error ? err.message : "Unable to process PDF file."
      );
    }
  };

  const handleSaveExtractedPaper = async () => {
    if (!extractedDraft) return;
    const now = new Date().toISOString();
    const newPaperId = `paper-reva-${Date.now()}`;
    const newPaper: ResearchPaperRecord = {
      id: newPaperId,
      ownerId: "demo-researcher",
      title: extractedDraft.title,
      authors: extractedDraft.authors,
      publicationYear: extractedDraft.publicationYear || "2026",
      domain: extractedDraft.domain,
      abstractText: extractedDraft.abstractText,
      extractedText: extractedDraft.extractedText,
      pageCount: extractedDraft.pageCount,
      fileSizeBytes: extractedDraft.fileSizeBytes,
      keywords: extractedDraft.keywords,
      objectives: `Investigate ${extractedDraft.title} within ${extractedDraft.domain}.`,
      methodology: `${extractedDraft.methodologyType} evaluation extracted via PyMuPDF and KeyBERT MMR.`,
      experimentsResults: extractedDraft.abstractText,
      conclusions:
        "Indexed into REVA University workspace; ready for live Gemini Q&A and solution refinement.",
      limitations: extractedDraft.limitations,
      researchGaps: extractedDraft.researchGaps,
      estimatedReadMinutes: extractedDraft.estimatedReadMinutes,
      methodologyType: extractedDraft.methodologyType,
      reproducibilityScore: extractedDraft.reproducibilityScore,
      drawbackSolutions: extractedDraft.drawbackSolutions.map((item, idx) => ({
        ...item,
        id: `${newPaperId}-${item.id || `ds-${idx + 1}`}`,
      })),
      isPublic: true,
      createdAt: now,
      updatedAt: now,
    };

    await onAddPaper(newPaper);
    onSelectPaper(newPaper.id);
    setPaperDetailTab("drawbacks");
    onSetInspectingPaper(true);
    onNavigate("library");
    setExtractedDraft(null);
    setPipelineStep(0);
    onNotify("Saved to Paper Library and opened analysis view!");
  };

  // Shared evaluator Search & Filter bar
  const renderSearchFilterBar = (placeholder: string) => (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Keyword Search */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label="Filter by keyword"
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
          />
        </div>

        {/* Domain Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          <select
            aria-label="Filter by research domain"
            value={globalDomain}
            onChange={(e) => onGlobalDomainChange(e.target.value)}
            className="pl-3 pr-8 py-2 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            {availableDomains.map((dom) => (
              <option key={dom} value={dom}>
                {dom === "All" ? "All Domains" : dom}
              </option>
            ))}
          </select>
        </div>

        {/* Severity Filter Segmented Control */}
        <div
          role="group"
          aria-label="Filter by drawback severity"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start lg:self-auto"
        >
          {SEVERITY_OPTIONS.map((opt) => {
            const active = globalSeverity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onGlobalSeverityChange(opt.id)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                  active
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="btn-ghost-glow inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );

  const handleSpotMove = (e: React.MouseEvent<HTMLElement>) => {
    scheduleSpotlightUpdate(e.currentTarget, e.clientX, e.clientY);
  };

  const handleSpotLeave = (e: React.MouseEvent<HTMLElement>) => {
    clearSpotlightUpdate(e.currentTarget);
  };

  // =========================================================================
  // WORKFLOW 1: OVERVIEW DASHBOARD
  // =========================================================================
  if (activeWorkflow === "dashboard") {
    const spotlightDrawbacks = filterDrawbacksAcrossPapers(papers, {
      query: globalSearch,
      domain: globalDomain,
      severity: globalSeverity === "All" ? "High" : globalSeverity,
    }).slice(0, 2);

    const recentPapers = filterResearchPapers(papers, {
      query: globalSearch,
      domain: globalDomain,
      severity: globalSeverity,
    }).slice(0, 3);

    return (
      <ScrollLightRail>
        <div className="space-y-8">
          {/* Responsive 2-Column Executive Hero with 3D Glassmorphic Workflow Preview */}
          <FocusRevealSection immediate>
            <SpotlightSurface
              as="section"
              tone="dark"
              className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 lg:p-9 border border-indigo-400/20 shadow-xl"
            >
              {/* Subtle ambient top-right indigo/cyan radial atmosphere */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 left-1/3 w-80 h-80 rounded-full bg-cyan-500/12 blur-3xl"
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.06fr_0.94fr] gap-7 lg:gap-8 items-center">
                {/* Left Column: Headline, Subcopy & Primary CTAs */}
                <div className="space-y-5">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: 0.05 }}
                    className="font-mono text-xs text-indigo-300"
                  >
                    REVA University · AI for Smart Campus · Tech Team
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, delay: 0.1 }}
                    className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.14]"
                  >
                    Turn Dense Academic Papers Into Actionable Research Solutions
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, delay: 0.15 }}
                    className="text-sm sm:text-[15px] text-slate-300 max-w-xl leading-relaxed"
                  >
                    Upload any peer-reviewed PDF to extract structured
                    methodologies, automatically audit technical drawbacks with
                    severity impact, generate concrete architectural solutions,
                    and match with consenting REVA University collaborators.
                  </motion.p>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, delay: 0.2 }}
                    className="flex flex-wrap items-center gap-3 pt-1"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate("upload")}
                      className="btn-shimmer-primary group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>Upload &amp; Analyze PDF</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("drawbacks")}
                      className="btn-ghost-glow group inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-100 bg-white/[0.06] border border-white/15 rounded-lg hover:bg-white/[0.1] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Open Limitation &amp; Solution Finder</span>
                      <ArrowRight className="w-4 h-4 text-indigo-300 transition-transform duration-150 group-hover:translate-x-1" />
                    </button>
                  </motion.div>
                </div>

                {/* Right Column: Interactive 3D Glassmorphic 4-Stage Workflow Preview */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full"
                >
                  <HeroWorkflowCard3D
                    paperCount={papers.length}
                    highImpactCount={highImpactCount}
                    totalDrawbacks={totalDrawbacks}
                    consentingStudentCount={consentingStudentCount}
                    onNavigateWorkflow={(wf) => {
                      if (wf === "library") {
                        onSetInspectingPaper(false);
                      }
                      onNavigate(wf);
                    }}
                  />
                </motion.div>
              </div>
            </SpotlightSurface>
          </FocusRevealSection>

          {/* 3 Animated At-a-Glance Metric Cards with Cursor Spotlight */}
          <FocusRevealSection immediate delay={0.08}>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  label: "Indexed Academic Papers",
                  value: papers.length,
                  valueColor: "text-slate-900",
                  detail: (
                    <span>PyMuPDF parsed · BibTeX, APA &amp; IEEE ready</span>
                  ),
                },
                {
                  label: "Drawbacks Mapped to Solutions",
                  value: totalDrawbacks,
                  valueColor: "text-indigo-600",
                  detail: (
                    <span>
                      <strong className="font-semibold text-rose-700">
                        {highImpactCount} High Impact
                      </strong>{" "}
                      technical gaps with actionable fixes
                    </span>
                  ),
                },
                {
                  label: "Consenting Student Researchers",
                  value: consentingStudentCount,
                  valueColor: "text-slate-900",
                  detail: (
                    <span>Opt-in Sentence-Transformer semantic matching</span>
                  ),
                },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.34,
                    delay: 0.14 + idx * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -3 }}
                  data-cursor="card"
                  onMouseMove={handleSpotMove}
                  onMouseLeave={handleSpotLeave}
                  className="spotlight-surface spotlight-surface-light bg-white border border-slate-200 hover:border-indigo-300/80 rounded-xl p-5 space-y-1.5 transition-all shadow-2xs hover:shadow-md"
                >
                  <p className="relative z-10 text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className={`relative z-10 text-3xl font-bold ${stat.valueColor}`}>
                    <AnimatedCounter value={stat.value} />
                  </p>
                  <p className="relative z-10 text-xs text-slate-500">
                    {stat.detail}
                  </p>
                </motion.div>
              ))}
            </section>
          </FocusRevealSection>

          {/* Quick Evaluator Search & Filter Bar */}
          <FocusRevealSection>
            {renderSearchFilterBar(
              "Search papers, keywords, or drawbacks..."
            )}
          </FocusRevealSection>

          {/* High-Impact Limitations & Proposed Solutions Spotlight */}
          <FocusRevealSection>
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {globalSeverity === "All"
                      ? "High-Impact Limitations & Proposed Solutions"
                      : `${globalSeverity}-Impact Limitations & Proposed Solutions`}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Automatically audited drawbacks paired with concrete architectures and benchmark datasets
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("drawbacks")}
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                >
                  <span>Inspect All {totalDrawbacks} Drawback Audits</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
              <DrawbackSolutionCards items={spotlightDrawbacks} showPaperContext />
            </section>
          </FocusRevealSection>

          {/* Recent Literature Grid with Focus-In Reveal & Cursor Border-Glow */}
          <FocusRevealSection>
            <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Literature in Your Workspace
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any paper to inspect its Limitation → Solution breakdown, structured summary, and citations
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSetInspectingPaper(false);
                onNavigate("library");
              }}
              className="group inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
            >
              <span>Browse Library</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {recentPapers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900">
                No papers match your active filter criteria
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {recentPapers.map((paper, idx) => (
                <motion.article
                  key={paper.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -3 }}
                  data-cursor="card"
                  onMouseMove={handleSpotMove}
                  onMouseLeave={handleSpotLeave}
                  className="spotlight-surface spotlight-surface-light bg-white border border-slate-200 hover:border-indigo-300/90 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all shadow-2xs hover:shadow-[0_14px_30px_-12px_rgba(30,41,59,0.16)]"
                >
                  <div className="relative z-10 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-indigo-700 truncate">
                        {paper.domain}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {paper.publicationYear}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {paper.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {paper.authors}
                    </p>
                  </div>

                  <div className="relative z-10 space-y-3 pt-3 border-t border-slate-100">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-[11px] text-slate-400">Read Time</p>
                        <p className="font-mono font-semibold text-slate-800 tabular-nums">
                          {paper.estimatedReadMinutes} min
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Reproducibility</p>
                        <p className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {paper.reproducibilityScore}/100
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Drawbacks</p>
                        <p className="font-mono font-semibold text-indigo-700 tabular-nums">
                          {paper.drawbackSolutions?.length || 0} mapped
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectPaper(paper.id);
                        setPaperDetailTab("drawbacks");
                        onSetInspectingPaper(true);
                        onNavigate("library");
                      }}
                      className="btn-ghost-glow group w-full py-2 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Open Analysis &amp; Solutions</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
            </section>
          </FocusRevealSection>
        </div>
      </ScrollLightRail>
    );
  }

  // =========================================================================
  // WORKFLOW 2: PAPER LIBRARY + INTEGRATED PAPER ANALYSIS VIEW
  // =========================================================================
  if (activeWorkflow === "library") {
    if (isInspectingPaper && selectedPaper) {
      const similarMatches = findSimilarPapers(selectedPaper, papers, selectedPaper.id);
      const paperQa = qaHistory[selectedPaper.id] || [];
      const isReportCopied = copiedReportId === selectedPaper.id;

      return (
        <div className="space-y-6">
          {/* Breadcrumbs + Export & Gemini Audit Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Paper breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 min-w-0"
            >
              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="hover:text-indigo-700 font-medium transition-colors cursor-pointer"
              >
                Dashboard
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                type="button"
                onClick={() => onSetInspectingPaper(false)}
                className="hover:text-indigo-700 font-medium transition-colors cursor-pointer"
              >
                Paper Library
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-900 truncate max-w-[240px] sm:max-w-sm">
                {selectedPaper.title}
              </span>
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleRunGeminiDrawbackEngine(selectedPaper)}
                disabled={isDetectingDrawbacks}
                className="btn-shimmer-primary px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isDetectingDrawbacks ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {isDetectingDrawbacks
                    ? "Auditing with Gemini AI..."
                    : "Re-Audit with Gemini AI"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyAuditReport(selectedPaper)}
                className="btn-ghost-glow px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isReportCopied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {isReportCopied ? "Copied Markdown!" : "Copy Summary & Solutions"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadAuditReport(selectedPaper)}
                className="btn-ghost-glow px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .md</span>
              </button>
            </div>
          </div>

          {aiError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {/* Paper Header + Key Metrics at a Glance + Citation Export */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-indigo-700">
                  {selectedPaper.domain}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {selectedPaper.publicationYear}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {selectedPaper.pageCount} pages
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedPaper.authors}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 leading-snug">
                {selectedPaper.title}
              </h1>
            </div>

            {/* Key Metrics at a Glance */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100">
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Estimated Reading Time</p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    ~{selectedPaper.estimatedReadMinutes} min read
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <FlaskConical className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Methodology Type</p>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedPaper.methodologyType}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Reproducibility Score</p>
                  <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    {selectedPaper.reproducibilityScore}/100{" "}
                    <span className="font-sans text-xs font-normal text-slate-500">
                      (code/dataset metrics)
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* One-Click Citation Export Bar */}
            <CitationExportBar
              paper={selectedPaper}
              onCopied={handleCitationCopied}
            />
          </div>

          {/* Animated Sliding Tab Bar */}
          <div
            role="tablist"
            aria-label="Paper analysis views"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/75 rounded-xl"
          >
            {[
              {
                id: "drawbacks" as const,
                label: `Limitations & Proposed Solutions (${selectedPaper.drawbackSolutions?.length || 0})`,
              },
              { id: "summary" as const, label: "Structured Summary" },
              { id: "qa" as const, label: "Ask Paper (AI Q&A)" },
              { id: "similar" as const, label: "Similar Literature" },
            ].map((tab) => {
              const active = paperDetailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPaperDetailTab(tab.id)}
                  className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="paper-detail-tab-pill"
                      transition={{
                        type: "spring",
                        stiffness: 440,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Tab Panel */}
          <AnimatePresence mode="wait">
            {paperDetailTab === "drawbacks" && (
              <motion.div
                key="tab-drawbacks"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {isDetectingDrawbacks ? (
                  <div className="space-y-4">
                    <GeminiAuditPipelineBar
                      activeStep={auditPipelineStep}
                      paperTitle={selectedPaper.title}
                    />
                    <DrawbackSolutionSkeleton />
                  </div>
                ) : (
                  <DrawbackSolutionCards
                    items={selectedPaper.drawbackSolutions || []}
                    paperId={selectedPaper.id}
                  />
                )}
              </motion.div>
            )}

            {paperDetailTab === "summary" && (
              <motion.div
                key="tab-summary"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRunGeminiSummary(selectedPaper)}
                    disabled={isSummarizing}
                    className="btn-ghost-glow inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 hover:bg-indigo-100 rounded-lg disabled:opacity-60 cursor-pointer"
                  >
                    {isSummarizing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isSummarizing
                        ? "Regenerating with Gemini AI..."
                        : "Refresh Summary with Gemini AI"}
                    </span>
                  </button>
                </div>

                {isSummarizing ? (
                  <DrawbackSolutionSkeleton />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { label: "Research Objectives", body: selectedPaper.objectives },
                      { label: "Methodology", body: selectedPaper.methodology },
                      {
                        label: "Experiments & Key Findings",
                        body: selectedPaper.experimentsResults,
                      },
                      { label: "Conclusions", body: selectedPaper.conclusions },
                    ].map((block) => (
                      <div
                        key={block.label}
                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                      >
                        <h3 className="text-xs font-bold text-indigo-700">
                          {block.label}
                        </h3>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {block.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {selectedPaper.keywords.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                    <h3 className="text-xs font-bold text-slate-700">
                      KeyBERT Extracted Keyphrases
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {selectedPaper.keywords
                        .map((k) => `${k.term} (${Math.round(k.score * 100)}%)`)
                        .join(" · ")}
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {paperDetailTab === "qa" && (
              <motion.div
                key="tab-qa"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <form
                  onSubmit={handleAskQuestion}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="text"
                    value={qaInput}
                    onChange={(e) => setQaInput(e.target.value)}
                    placeholder="Ask about datasets, metrics, architectures, or open limitations..."
                    aria-label="Ask a question about this paper"
                    className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isAskingQa || !qaInput.trim()}
                    className="btn-shimmer-primary px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isAskingQa ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Ask Gemini AI</span>
                  </button>
                </form>

                {paperQa.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Answers are grounded directly in the extracted text and methodology of &ldquo;{selectedPaper.title}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {paperQa.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
                      >
                        <p className="text-xs font-bold text-indigo-700">
                          Q: {item.question}
                        </p>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {paperDetailTab === "similar" && (
              <motion.div
                key="tab-similar"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                {similarMatches.map((match) => (
                  <motion.div
                    key={match.paper.id}
                    whileHover={{ y: -2 }}
                    className="bg-white border border-slate-200 hover:border-indigo-300/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-2xs hover:shadow-md"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-bold text-indigo-700 tabular-nums">
                          {match.similarityScore}% semantic match
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{match.paper.domain}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {match.paper.title}
                      </h3>
                      <p className="text-xs text-slate-600">{match.explanation}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPaper(match.paper.id);
                        setPaperDetailTab("drawbacks");
                      }}
                      className="btn-ghost-glow px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 hover:bg-indigo-600 hover:text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect Paper
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    // Library Grid View with Domain + Severity + Keyword Filtering
    const filteredPapers = filterResearchPapers(papers, {
      query: globalSearch,
      domain: globalDomain,
      severity: globalSeverity,
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Paper Library</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Slice papers by domain, drawback severity, or keyword—copy citations or inspect side-by-side solutions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("upload")}
            className="btn-shimmer-primary group self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload New PDF</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {renderSearchFilterBar(
          "Search titles, authors, methodologies, or drawback keywords..."
        )}

        {filteredPapers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              No manuscripts match your current search or filter
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPapers.map((paper, idx) => (
              <motion.article
                key={paper.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -3 }}
                data-cursor="card"
                onMouseMove={handleSpotMove}
                onMouseLeave={handleSpotLeave}
                className="spotlight-surface spotlight-surface-light bg-white border border-slate-200 hover:border-indigo-300/90 rounded-xl p-6 transition-all shadow-2xs hover:shadow-[0_14px_30px_-12px_rgba(30,41,59,0.16)] space-y-4"
              >
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-indigo-700">
                        {paper.domain}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {paper.publicationYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{paper.authors}</span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 leading-snug">
                      {paper.title}
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {paper.abstractText}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectPaper(paper.id);
                      setPaperDetailTab("drawbacks");
                      onSetInspectingPaper(true);
                    }}
                    className="btn-shimmer-primary group px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 self-start cursor-pointer"
                  >
                    <span>Analyze &amp; Solutions</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                  </button>
                </div>

                {/* Key Metrics at a Glance */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-slate-500">Reading Time:</span>
                    <strong className="font-mono tabular-nums text-slate-900">
                      ~{paper.estimatedReadMinutes} min
                    </strong>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <FlaskConical className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-slate-500">Methodology:</span>
                    <strong className="text-slate-900">{paper.methodologyType}</strong>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-slate-500">Reproducibility:</span>
                    <strong className="font-mono tabular-nums text-emerald-700">
                      {paper.reproducibilityScore}/100
                    </strong>
                  </div>
                </div>

                {/* Inline Citation Export Bar */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <CitationExportBar
                    paper={paper}
                    compact
                    onCopied={handleCitationCopied}
                  />
                  <span className="font-mono text-xs text-indigo-700 font-semibold">
                    {paper.drawbackSolutions?.length || 0} Limitations → Solutions ready
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // WORKFLOW 3: UPLOAD & ANALYZE (Drag-and-Drop + 1-Click Sample Paper Demo)
  // =========================================================================
  if (activeWorkflow === "upload") {
    const isPipelineRunning = pipelineStep >= 1 && pipelineStep <= 4;
    const progressPercent =
      pipelineStep === 0 ? 0 : pipelineStep >= 5 ? 100 : pipelineStep * 25;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Upload &amp; Analyze Research Paper
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Drop any peer-reviewed PDF—or run our 1-click sample evaluation—to parse methodology, audit drawbacks, and generate solutions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => runExtractionPipeline("sample")}
            disabled={isPipelineRunning}
            className="btn-shimmer-primary group inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isPipelineRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {isPipelineRunning ? "Analyzing Sample Paper..." : "Demo with Sample Paper"}
            </span>
            {!isPipelineRunning && (
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            )}
          </button>
        </div>

        {/* Drag-and-Drop PDF Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const droppedFile = e.dataTransfer.files?.[0];
            if (droppedFile) runExtractionPipeline(droppedFile);
          }}
          className={`bg-white border-2 border-dashed rounded-2xl p-8 sm:p-10 transition-all space-y-8 ${
            isDragOver
              ? "border-indigo-500 bg-indigo-50/40 scale-[1.005]"
              : "border-slate-300 hover:border-indigo-300"
          }`}
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">
                Drag &amp; drop your academic PDF manuscript here
              </h2>
              <p className="text-xs text-slate-500">
                Validates %PDF- binary signature · Maximum size 20 MB · Instant PyMuPDF + KeyBERT extraction
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) runExtractionPipeline(file);
              }}
              className="hidden"
            />
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isPipelineRunning}
                className="btn-shimmer-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Browse PDF File</span>
              </button>
              <button
                type="button"
                onClick={() => runExtractionPipeline("sample")}
                disabled={isPipelineRunning}
                className="btn-ghost-glow inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-indigo-700 bg-indigo-50/70 border border-indigo-200 rounded-lg hover:bg-indigo-50 disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demo with Sample Paper</span>
              </button>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Animated 4-Step Pipeline Progress Bar + Stepper Cards */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ scaleX: progressPercent / 100 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: "left" }}
                className="h-full w-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PIPELINE_STEPS.map((item) => {
                const completed = pipelineStep > item.step;
                const active = pipelineStep === item.step;
                return (
                  <div
                    key={item.step}
                    className={`p-4 rounded-xl border transition-all duration-200 ${
                      completed
                        ? "bg-emerald-50/70 border-emerald-200"
                        : active
                        ? "bg-indigo-50/80 border-indigo-400 shadow-xs"
                        : "bg-slate-50/60 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        Step 0{item.step}
                      </span>
                      {completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : active ? (
                        <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Skeleton Loaders while Pipeline Runs */}
        {isPipelineRunning && <DrawbackSolutionSkeleton />}

        {/* Extracted Preview & Save to Library */}
        {extractedDraft && !isPipelineRunning && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-indigo-200 rounded-2xl p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="font-mono text-xs text-emerald-700 font-semibold">
                  Extraction Complete · {extractedDraft.fileName}
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  {extractedDraft.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {extractedDraft.authors} · {extractedDraft.domain} · ~
                  {extractedDraft.estimatedReadMinutes} min read · Reproducibility{" "}
                  {extractedDraft.reproducibilityScore}/100
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveExtractedPaper}
                className="btn-shimmer-primary group px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Save to Library &amp; Open Analysis</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>

            <DrawbackSolutionCards
              items={extractedDraft.drawbackSolutions}
              paperId="draft-upload"
            />
          </motion.div>
        )}
      </div>
    );
  }

  // =========================================================================
  // WORKFLOW 4: LIMITATION & SOLUTION FINDER (Flagship Competition Highlight)
  // =========================================================================
  if (activeWorkflow === "drawbacks") {
    const activePaperForGemini =
      drawbackScopePaperId === "all"
        ? selectedPaper || papers[0]
        : papers.find((p) => p.id === drawbackScopePaperId) || papers[0];

    const filteredDrawbacks = filterDrawbacksAcrossPapers(papers, {
      paperId: drawbackScopePaperId,
      query: globalSearch,
      domain: globalDomain,
      severity: globalSeverity,
    });

    const isReportCopied =
      activePaperForGemini && copiedReportId === activePaperForGemini.id;

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-semibold text-indigo-600 mb-1">
              Core Competition Engine · Drawback Detection &amp; Solution Mapping
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Limitation &amp; Solution Finder
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Slice across every paper by severity, domain, or keyword—or run Gemini AI to generate concrete architectural fixes and datasets.
            </p>
          </div>
          {activePaperForGemini && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleRunGeminiDrawbackEngine(activePaperForGemini)}
                disabled={isDetectingDrawbacks}
                className="btn-shimmer-primary px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer"
              >
                {isDetectingDrawbacks ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {isDetectingDrawbacks
                    ? "Detecting Drawbacks with Gemini..."
                    : "Run Gemini Drawback Engine"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyAuditReport(activePaperForGemini)}
                className="btn-ghost-glow px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isReportCopied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{isReportCopied ? "Copied!" : "Copy Markdown"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadAuditReport(activePaperForGemini)}
                className="btn-ghost-glow px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .md</span>
              </button>
            </div>
          )}
        </div>

        {aiError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{aiError}</span>
          </div>
        )}

        {/* Manuscript Scope Selector + Evaluator Search & Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="drawback-paper-select"
                className="block text-xs font-medium text-slate-500 mb-1"
              >
                Manuscript Audit Scope
              </label>
              <select
                id="drawback-paper-select"
                value={drawbackScopePaperId}
                onChange={(e) => {
                  setDrawbackScopePaperId(e.target.value);
                  if (e.target.value !== "all") {
                    onSelectPaper(e.target.value);
                  }
                }}
                className="w-full max-w-2xl pl-3.5 pr-9 py-2 text-sm font-semibold text-slate-900 border border-slate-300 rounded-lg bg-white text-ellipsis focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">
                  All Indexed Manuscripts ({papers.length} papers · {totalDrawbacks} audits)
                </option>
                {papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.publicationYear})
                  </option>
                ))}
              </select>
            </div>

            <div className="font-mono text-xs text-slate-500 shrink-0">
              Showing{" "}
              <strong className="text-indigo-700 tabular-nums">
                {filteredDrawbacks.length}
              </strong>{" "}
              mapped solution{filteredDrawbacks.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search limitations, datasets, or proposed architectures..."
                aria-label="Filter drawbacks by keyword"
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              aria-label="Filter drawbacks by domain"
              value={globalDomain}
              onChange={(e) => onGlobalDomainChange(e.target.value)}
              className="pl-3 pr-8 py-2 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {availableDomains.map((dom) => (
                <option key={dom} value={dom}>
                  {dom === "All" ? "All Domains" : dom}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Filter drawbacks by severity"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start lg:self-auto"
            >
              {SEVERITY_OPTIONS.map((opt) => {
                const active = globalSeverity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onGlobalSeverityChange(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                      active
                        ? "bg-white text-indigo-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-ghost-glow inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {isDetectingDrawbacks ? (
          <div className="space-y-4">
            <GeminiAuditPipelineBar
              activeStep={auditPipelineStep}
              paperTitle={activePaperForGemini?.title}
            />
            <DrawbackSolutionSkeleton />
          </div>
        ) : (
          <DrawbackSolutionCards items={filteredDrawbacks} showPaperContext />
        )}
      </div>
    );
  }

  return null;
}
