import {
  DrawbackSeverity,
  DrawbackSolutionItem,
  ExtractedKeyword,
  ResearchPaperRecord,
  StudentProfileRecord,
  estimateReadingTimeMinutes,
  computeReproducibilityMetrics,
  detectMethodologyType,
  deriveFallbackDrawbackSolutions,
} from "./research-engine";

export type RawRow = Record<string, unknown>;

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return fallback;
}

function num(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }
  return fallback;
}

export function normalizeSeverity(value: unknown): DrawbackSeverity {
  const s = str(value).toLowerCase();
  if (s === "high" || s.includes("high")) return "High";
  if (s === "low" || s.includes("low")) return "Low";
  return "Medium";
}

function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => str(item))
      .filter((item) => item.length > 0)
      .slice(0, 20);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

function normalizeKeywords(value: unknown, domain: string): ExtractedKeyword[] {
  if (!Array.isArray(value)) return [];
  const mapped: ExtractedKeyword[] = [];
  for (const item of value.slice(0, 15)) {
    if (typeof item === "string" && item.trim()) {
      mapped.push({ term: item.trim(), score: 0.78, domain });
    } else if (item && typeof item === "object") {
      const obj = item as RawRow;
      const term = str(obj.term || obj.keyword || obj.label);
      if (term) {
        mapped.push({
          term,
          score: Math.min(1, Math.max(0.1, num(obj.score, 0.8))),
          domain: str(obj.domain, domain),
        });
      }
    }
  }
  return mapped;
}

export function mapSupabaseDrawbackRow(
  row: RawRow,
  index = 0
): (DrawbackSolutionItem & { paperId: string }) | null {
  const limitation = str(
    row.limitation ?? row.drawback ?? row.description ?? row.gap
  );
  const proposedSolution = str(
    row.proposed_solution ??
      row.proposedSolution ??
      row.solution ??
      row.actionable_solution
  );
  if (!limitation && !proposedSolution) return null;

  return {
    id: str(row.id, `sb-ds-${Date.now()}-${index}`),
    paperId: str(row.paper_id ?? row.paperId),
    category: str(row.category ?? row.drawback_type, "Technical Limitation"),
    limitation: limitation || "Methodological constraint identified in manuscript.",
    evidence: str(
      row.evidence ?? row.supporting_evidence,
      "Extracted from paper experimental evaluation and limitations."
    ),
    severity: normalizeSeverity(row.severity ?? row.impact),
    proposedSolution:
      proposedSolution ||
      "Extend the baseline architecture with cross-domain validation and modular ablation benchmarking.",
    suggestedArchitectureOrDataset: str(
      row.suggested_architecture_or_dataset ??
        row.suggestedArchitectureOrDataset ??
        row.recommended_stack ??
        row.stack_or_dataset,
      "Modular Baseline Architecture + Open Benchmark Suite"
    ),
  };
}

export function mapSupabasePaperRow(
  row: RawRow,
  linkedDrawbacks: DrawbackSolutionItem[] = []
): ResearchPaperRecord | null {
  const id = str(row.id);
  const title = str(row.title);
  if (!id || !title) return null;

  const domain = str(
    row.domain ?? row.research_domain,
    "Natural Language Processing & LLMs"
  );
  const abstractText = str(row.abstract_text ?? row.abstractText ?? row.abstract);
  const extractedText = str(
    row.extracted_text ?? row.extractedText ?? row.content,
    abstractText
  );
  const pageCount = Math.max(1, Math.round(num(row.page_count ?? row.pageCount, 8)));
  const nowIso = new Date().toISOString();

  const inlineDrawbacks: DrawbackSolutionItem[] = Array.isArray(
    row.drawback_solutions ?? row.drawbackSolutions
  )
    ? ((row.drawback_solutions ?? row.drawbackSolutions) as RawRow[])
        .map((d, idx) => mapSupabaseDrawbackRow(d, idx))
        .filter((d): d is DrawbackSolutionItem & { paperId: string } => d !== null)
        .map(({ paperId: _pid, ...rest }) => {
          void _pid;
          return rest;
        })
    : [];

  const limitations = str(row.limitations);
  const researchGaps = str(row.research_gaps ?? row.researchGaps);

  const drawbackSolutions =
    linkedDrawbacks.length > 0
      ? linkedDrawbacks
      : inlineDrawbacks.length > 0
      ? inlineDrawbacks
      : deriveFallbackDrawbackSolutions({
          title,
          domain,
          limitations,
          researchGaps,
          extractedText,
        });

  return {
    id,
    ownerId: str(row.owner_id ?? row.ownerId, "supabase-user"),
    title,
    authors: str(row.authors, "REVA University Research Team"),
    publicationYear: str(row.publication_year ?? row.publicationYear ?? row.year, "2026"),
    domain,
    abstractText: abstractText || title,
    extractedText: extractedText || abstractText || title,
    pageCount,
    fileSizeBytes: Math.max(
      0,
      Math.round(num(row.file_size_bytes ?? row.fileSizeBytes, 512000))
    ),
    keywords: normalizeKeywords(row.keywords, domain),
    objectives: str(
      row.objectives,
      "Synthesize structured research objectives and technical contributions from the manuscript."
    ),
    methodology: str(
      row.methodology,
      "Structured experimental and architectural methodology extracted from paper."
    ),
    experimentsResults: str(
      row.experiments_results ?? row.experimentsResults ?? row.results,
      "Empirical evaluation metrics extracted from manuscript."
    ),
    conclusions: str(
      row.conclusions,
      "Summarized conclusions and academic takeaways."
    ),
    limitations:
      limitations ||
      drawbackSolutions.map((d, idx) => `${idx + 1}. ${d.limitation}`).join("\n"),
    researchGaps:
      researchGaps ||
      drawbackSolutions[0]?.proposedSolution ||
      "Open future research directions.",
    estimatedReadMinutes: Math.max(
      1,
      Math.round(
        num(
          row.estimated_read_minutes ?? row.estimatedReadMinutes,
          estimateReadingTimeMinutes(extractedText || abstractText, pageCount)
        )
      )
    ),
    methodologyType: str(
      row.methodology_type ?? row.methodologyType,
      detectMethodologyType(extractedText || abstractText)
    ),
    reproducibilityScore: Math.min(
      100,
      Math.max(
        0,
        Math.round(
          num(
            row.reproducibility_score ?? row.reproducibilityScore,
            computeReproducibilityMetrics(extractedText || abstractText).score
          )
        )
      )
    ),
    drawbackSolutions,
    isPublic: bool(row.is_public ?? row.isPublic, true),
    createdAt: str(row.created_at ?? row.createdAt, nowIso),
    updatedAt: str(row.updated_at ?? row.updatedAt, nowIso),
  };
}

export function mapSupabaseCollaboratorRow(row: RawRow): StudentProfileRecord | null {
  const id = str(row.id);
  const fullName = str(row.full_name ?? row.fullName ?? row.name);
  if (!id || !fullName) return null;

  const nowIso = new Date().toISOString();
  return {
    id,
    ownerId: str(row.owner_id ?? row.ownerId, "supabase-user"),
    fullName,
    department: str(row.department, "REVA University School of Computing"),
    academicYear: str(row.academic_year ?? row.academicYear, "3rd Year B.Tech"),
    primaryDomain: str(
      row.primary_domain ?? row.primaryDomain ?? row.domain,
      "Natural Language Processing & LLMs"
    ),
    bio: str(row.bio, "Undergraduate researcher collaborating on Smart Campus AI."),
    researchInterests: normalizeStringArray(
      row.research_interests ?? row.researchInterests ?? row.interests
    ),
    technicalSkills: normalizeStringArray(
      row.technical_skills ?? row.technicalSkills ?? row.skills
    ),
    consentGranted: bool(
      row.consent_granted ?? row.consentGranted ?? row.consent,
      true
    ),
    createdAt: str(row.created_at ?? row.createdAt, nowIso),
    updatedAt: str(row.updated_at ?? row.updatedAt, nowIso),
  };
}

export function serializePaperForSupabase(paper: ResearchPaperRecord) {
  return {
    id: paper.id,
    owner_id: paper.ownerId,
    title: paper.title.trim().slice(0, 400),
    authors: paper.authors.trim().slice(0, 400),
    publication_year: paper.publicationYear.trim().slice(0, 12),
    domain: paper.domain.trim().slice(0, 160),
    abstract_text: paper.abstractText.trim().slice(0, 5000),
    extracted_text: paper.extractedText.trim().slice(0, 25000),
    page_count: Math.max(1, Math.round(paper.pageCount)),
    file_size_bytes: Math.max(0, Math.round(paper.fileSizeBytes)),
    keywords: paper.keywords.slice(0, 15),
    objectives: paper.objectives.trim().slice(0, 4000),
    methodology: paper.methodology.trim().slice(0, 4000),
    experiments_results: paper.experimentsResults.trim().slice(0, 4000),
    conclusions: paper.conclusions.trim().slice(0, 4000),
    limitations: paper.limitations.trim().slice(0, 4000),
    research_gaps: paper.researchGaps.trim().slice(0, 4000),
    estimated_read_minutes: Math.max(1, Math.round(paper.estimatedReadMinutes)),
    methodology_type: paper.methodologyType.trim().slice(0, 120),
    reproducibility_score: Math.min(
      100,
      Math.max(0, Math.round(paper.reproducibilityScore))
    ),
    is_public: Boolean(paper.isPublic),
    created_at: paper.createdAt,
    updated_at: paper.updatedAt,
  };
}

export function serializeDrawbacksForSupabase(
  paperId: string,
  items: DrawbackSolutionItem[]
) {
  return items.slice(0, 12).map((item, idx) => ({
    id: item.id || `${paperId}-ds-${idx + 1}`,
    paper_id: paperId,
    category: item.category.trim().slice(0, 140),
    limitation: item.limitation.trim().slice(0, 2000),
    evidence: item.evidence.trim().slice(0, 1500),
    severity: normalizeSeverity(item.severity),
    proposed_solution: item.proposedSolution.trim().slice(0, 2000),
    suggested_architecture_or_dataset: item.suggestedArchitectureOrDataset
      .trim()
      .slice(0, 400),
  }));
}

export function serializeCollaboratorForSupabase(profile: StudentProfileRecord) {
  return {
    id: profile.id,
    owner_id: profile.ownerId,
    full_name: profile.fullName.trim().slice(0, 160),
    department: profile.department.trim().slice(0, 160),
    academic_year: profile.academicYear.trim().slice(0, 80),
    primary_domain: profile.primaryDomain.trim().slice(0, 160),
    bio: (profile.bio || "").trim().slice(0, 1500),
    research_interests: (profile.researchInterests || []).slice(0, 20),
    technical_skills: (profile.technicalSkills || []).slice(0, 20),
    consent_granted: Boolean(profile.consentGranted),
    created_at: profile.createdAt,
    updated_at: profile.updatedAt,
  };
}

/**
 * Merges live Supabase records into the workspace so Supabase rows take priority
 * while preserving pre-seeded demo items if Supabase tables are still empty.
 */
export function mergeById<T extends { id: string }>(
  remote: T[],
  local: T[]
): T[] {
  if (remote.length === 0) return local;
  const seen = new Set(remote.map((item) => item.id));
  return [...remote, ...local.filter((item) => !seen.has(item.id))];
}
