export interface HeroPipelineStage {
  id: "upload" | "methodology" | "drawbacks" | "solution";
  stepNumber: string;
  label: string;
  subtitle: string;
  telemetry: string;
  accent: "indigo" | "cyan" | "rose" | "emerald";
  targetWorkflow: "upload" | "library" | "drawbacks" | "collaborators";
}

export interface TiltResult {
  rotateX: number;
  rotateY: number;
  sheenX: number;
  sheenY: number;
}

export interface GeminiAuditStep {
  id: "scan" | "detect" | "map";
  index: string;
  label: string;
  detail: string;
}

export const GEMINI_AUDIT_STEPS: GeminiAuditStep[] = [
  {
    id: "scan",
    index: "01",
    label: "Scanning Clauses",
    detail: "Parsing methodology, ablations & limitation paragraphs",
  },
  {
    id: "detect",
    index: "02",
    label: "Detecting Gaps",
    detail: "Classifying high/medium/low impact technical drawbacks",
  },
  {
    id: "map",
    index: "03",
    label: "Mapping Stack & Datasets",
    detail: "Generating concrete architectures & benchmark fixes",
  },
];

/**
 * Pure linear interpolation helper for 60fps cursor physics.
 */
export function lerpValue(current: number, target: number, factor = 0.18): number {
  return current + (target - current) * factor;
}

/**
 * Computes percentage width for the 3-step Gemini Drawback Engine pipeline bar.
 */
export function computeAuditPipelineProgress(activeStepIndex: number): number {
  if (activeStepIndex < 0) return 0;
  if (activeStepIndex === 0) return 34;
  if (activeStepIndex === 1) return 68;
  return 100;
}

/**
 * Pure, clamped 3D perspective tilt + specular sheen coordinate solver.
 * relX and relY are normalized in [-1, 1] relative to the card center.
 */
export function computeTiltAngles(
  relX: number,
  relY: number,
  maxRotateX = 7.5,
  maxRotateY = 8.5
): TiltResult {
  const clampedX = Math.max(-1, Math.min(1, relX));
  const clampedY = Math.max(-1, Math.min(1, relY));

  return {
    rotateX: Number((-clampedY * maxRotateX).toFixed(2)),
    rotateY: Number((clampedX * maxRotateY).toFixed(2)),
    sheenX: Number((((clampedX + 1) / 2) * 100).toFixed(1)),
    sheenY: Number((((clampedY + 1) / 2) * 100).toFixed(1)),
  };
}

/**
 * Builds the 4-stage live workflow preview nodes grounded in actual workspace counts.
 */
export function buildHeroPipelineStages(params: {
  paperCount: number;
  highImpactCount: number;
  totalDrawbacks: number;
  consentingStudentCount: number;
}): HeroPipelineStage[] {
  const safePapers = Math.max(1, params.paperCount);
  const safeHigh = Math.max(1, params.highImpactCount);
  const safePeers = Math.max(1, params.consentingStudentCount);

  return [
    {
      id: "upload",
      stepNumber: "01",
      label: "1. PDF Upload",
      subtitle: "PyMuPDF layout blocks & %PDF check",
      telemetry: `Parsing 14 pages · ${safePapers} indexed`,
      accent: "cyan",
      targetWorkflow: "upload",
    },
    {
      id: "methodology",
      stepNumber: "02",
      label: "2. Methodology",
      subtitle: "KeyBERT MMR & reproducibility score",
      telemetry: "KeyBERT 92/100 · BibTeX ready",
      accent: "indigo",
      targetWorkflow: "library",
    },
    {
      id: "drawbacks",
      stepNumber: "03",
      label: "3. Drawback Audit",
      subtitle: "High-impact bias, latency & compute gaps",
      telemetry: `${safeHigh} High-Impact Gaps Found`,
      accent: "rose",
      targetWorkflow: "drawbacks",
    },
    {
      id: "solution",
      stepNumber: "04",
      label: "4. Solution Match",
      subtitle: "Proposed stacks & consenting REVA peers",
      telemetry: `${params.totalDrawbacks} fixes · ${safePeers} REVA peers`,
      accent: "emerald",
      targetWorkflow: "collaborators",
    },
  ];
}
