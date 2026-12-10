export interface ExtractedKeyword {
  term: string;
  score: number;
  domain: string;
}

export type DrawbackSeverity = "High" | "Medium" | "Low";

export interface DrawbackSolutionItem {
  id: string;
  category: string;
  limitation: string;
  evidence: string;
  severity: DrawbackSeverity;
  proposedSolution: string;
  suggestedArchitectureOrDataset: string;
}

export interface ReproducibilityAssessment {
  score: number;
  hasCode: boolean;
  hasDataset: boolean;
  hasQuantitativeMetrics: boolean;
  label: "High" | "Moderate" | "Low";
}

export interface ResearchPaperRecord {
  id: string;
  ownerId: string;
  title: string;
  authors: string;
  publicationYear: string;
  domain: string;
  abstractText: string;
  extractedText: string;
  pageCount: number;
  fileSizeBytes: number;
  keywords: ExtractedKeyword[];
  objectives: string;
  methodology: string;
  experimentsResults: string;
  conclusions: string;
  limitations: string;
  researchGaps: string;
  estimatedReadMinutes: number;
  methodologyType: string;
  reproducibilityScore: number;
  drawbackSolutions: DrawbackSolutionItem[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfileRecord {
  id: string;
  ownerId: string;
  fullName: string;
  department: string;
  academicYear: string;
  primaryDomain: string;
  researchInterests: string[];
  technicalSkills: string[];
  bio: string;
  consentGranted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceNoteRecord {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  linkedPaperTitle: string;
  collaboratorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SimilarPaperMatch {
  paper: ResearchPaperRecord;
  similarityScore: number;
  sharedKeywords: string[];
  explanation: string;
}

export interface CollaboratorMatchResult {
  profile: StudentProfileRecord;
  matchScore: number;
  sharedInterests: string[];
  complementarySkills: string[];
  explanation: string;
}

const ACADEMIC_STOPWORDS = new Set([
  "the", "and", "for", "that", "with", "this", "from", "are", "were", "was",
  "have", "has", "had", "into", "using", "used", "paper", "study", "results",
  "method", "methods", "approach", "based", "propose", "proposed", "show",
  "shows", "shown", "also", "such", "these", "those", "their", "our", "can",
  "may", "between", "through", "over", "under", "more", "most", "which",
  "while", "where", "when", "than", "then", "both", "each", "other", "some",
  "many", "however", "therefore", "thus", "table", "figure", "section", "et",
  "al", "data", "model", "models", "system", "systems", "analysis", "research",
  "evaluation", "performance", "experiments", "experimental", "conclusion",
]);

const DOMAIN_LEXICON: Record<string, string[]> = {
  "Natural Language Processing & LLMs": [
    "transformer", "llm", "language model", "rag", "retrieval-augmented", "summarization",
    "keybert", "embedding", "attention", "bert", "gemini", "hallucination", "token",
    "citation", "semantic", "nlp", "sentence transformer", "pgvector", "pymupdf",
  ],
  "Smart Campus & IoT Edge Systems": [
    "iot", "edge", "microgrid", "hvac", "sensor", "smart campus", "federated",
    "energy", "telemetry", "raspberry pi", "jetson", "mqtt", "latency", "power",
    "solar", "building", "grid", "quantized", "real-time",
  ],
  "Computer Vision & Multimodal AI": [
    "vision", "image", "ocr", "segmentation", "detection", "diffusion", "vit",
    "multimodal", "layout", "diagram", "medical imaging", "radiology", "cnn",
  ],
  "Cybersecurity & Privacy-Preserving ML": [
    "privacy", "differential privacy", "encryption", "zero-trust", "adversarial",
    "intrusion", "anomaly", "federated learning", "security", "access control",
  ],
  "Graph Neural Networks & Recommendation": [
    "graph", "gnn", "node", "edge", "recommendation", "collaborative filtering",
    "knowledge graph", "citation network", "topology", "similarity", "link prediction",
    "contrastive", "attention network",
  ],
};

export function estimateReadingTimeMinutes(text: string, pageCount: number): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wordMinutes = Math.ceil(words / 210);
  const pageMinutes = Math.max(1, Math.round(pageCount * 1.6));
  return Math.max(3, Math.max(wordMinutes, pageMinutes));
}

export function detectMethodologyType(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(systematic review|meta-analysis|taxonomy of|literature review|comprehensive survey)\b/.test(lower)) {
    return "Systematic Survey";
  }
  if (/\b(real-world deployment|field study|jetson|raspberry pi|microgrid|hvac|iot telemetry)\b/.test(lower)) {
    return "Applied Field Deployment";
  }
  if (/\b(theorem|convergence bound|asymptotic complexity|lemma \d+|formal verification|axiom)\b/.test(lower)) {
    return "Theoretical & Formal";
  }
  if (/\b(architecture|pipeline|framework|transformer|graph attention|encoder|retrieval-augmented)\b/.test(lower)) {
    return "Architecture & Empirical";
  }
  return "Empirical Benchmark";
}

export function computeReproducibilityMetrics(text: string): ReproducibilityAssessment {
  const lower = text.toLowerCase();
  const hasCode = /(github\.com|gitlab\.com|open-source|code available|repository|pymupdf|pytorch|tensorflow|fastapi|pgvector)/.test(lower);
  const hasDataset = /(dataset|corpus|benchmark|ieee|acm|telemetry|evaluated on|1,?\d{2,}|3,?\d{2,}|\d{3,}\s+(papers|manuscripts|projects|samples|buildings))/.test(lower);
  const hasQuantitativeMetrics = /(\d+(\.\d+)?%|f1|rouge|ndcg|mae|rmse|latency|ms|epsilon|ablation)/.test(lower);
  const hasHyperparams = /(token|dim|384-d|epsilon|window|batch|learning rate|layers|hnsw|mmr)/.test(lower);

  let score = 38;
  if (hasCode) score += 22;
  if (hasDataset) score += 18;
  if (hasQuantitativeMetrics) score += 14;
  if (hasHyperparams) score += 8;

  score = Math.min(98, score);
  const label: "High" | "Moderate" | "Low" =
    score >= 80 ? "High" : score >= 60 ? "Moderate" : "Low";

  return { score, hasCode, hasDataset, hasQuantitativeMetrics, label };
}

export function formatCitation(
  paper: Pick<ResearchPaperRecord, "id" | "title" | "authors" | "publicationYear" | "domain">,
  style: "bibtex" | "apa" | "ieee"
): string {
  const cleanAuthors = paper.authors.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const authorList = cleanAuthors.split(/,\s*/).map((a) => a.trim()).filter(Boolean);
  const firstAuthorLast =
    (authorList[0] || "author").split(/\s+/).slice(-1)[0].toLowerCase().replace(/[^a-z]/g, "") || "reva";
  const year = paper.publicationYear || "2026";
  const firstTitleWord =
    paper.title.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).find((w) => w.length > 3) || "research";

  if (style === "bibtex") {
    const key = `${firstAuthorLast}${year}${firstTitleWord}`;
    return `@article{${key},
  title={${paper.title}},
  author={${authorList.join(" and ")}},
  journal={Proceedings of REVA University Smart Campus Research ({${paper.domain}})},
  year={${year}},
  publisher={REVA University}
}`;
  }

  if (style === "apa") {
    const formattedAuthors =
      authorList.length > 1
        ? `${authorList.slice(0, -1).join(", ")}, & ${authorList[authorList.length - 1]}`
        : cleanAuthors;
    return `${formattedAuthors} (${year}). ${paper.title}. REVA University Research Repository (${paper.domain}).`;
  }

  const ieeeAuthors =
    authorList.length > 1
      ? `${authorList.slice(0, -1).join(", ")}, and ${authorList[authorList.length - 1]}`
      : cleanAuthors;
  return `${ieeeAuthors}, "${paper.title}," in Proc. REVA Univ. Smart Campus Research Conf. (${paper.domain}), ${year}.`;
}

export function deriveFallbackDrawbackSolutions(paper: {
  title: string;
  domain: string;
  limitations: string;
  researchGaps: string;
  extractedText: string;
}): DrawbackSolutionItem[] {
  const combined = `${paper.limitations}\n${paper.researchGaps}`.trim();
  const rawPoints = combined
    .split(/\n+/)
    .map((line) => line.replace(/^\d+\.\s*|^[-•]\s*/, "").trim())
    .filter((line) => line.length > 18);

  if (rawPoints.length === 0) {
    return [
      {
        id: "ds-default-1",
        category: "Real-World Validation",
        limitation: `Limited cross-institution validation reported in "${paper.title}".`,
        evidence: "Manuscript evaluation is constrained to a single benchmark environment.",
        severity: "High",
        proposedSolution:
          "Conduct multi-campus cross-domain evaluation using stratified k-fold validation and out-of-distribution stress tests.",
        suggestedArchitectureOrDataset:
          "Multi-domain benchmark suite (SciBench / arXiv-QA + REVA Smart Campus telemetry)",
      },
      {
        id: "ds-default-2",
        category: "Scalability & Compute Cost",
        limitation: "Inference latency and memory footprint under large-scale academic corpora are not quantized.",
        evidence: "Full-precision dense encoder pipelines increase hardware cost for undergraduate labs.",
        severity: "Medium",
        proposedSolution:
          "Apply INT8/FP16 post-training quantization with HNSW approximate nearest-neighbor indexing in pgvector.",
        suggestedArchitectureOrDataset:
          "ONNX Runtime quantized all-MiniLM-L6-v2 + pgvector HNSW (m=16, ef_construction=64)",
      },
    ];
  }

  return rawPoints.slice(0, 4).map((point, idx) => {
    const lower = point.toLowerCase();
    let category = "Methodological Constraint";
    let severity: DrawbackSeverity = idx === 0 ? "High" : "Medium";
    let solution =
      "Introduce modular ablation benchmarks and hybrid retrieval-augmented verification to resolve this bottleneck.";
    let arch = "Hybrid Dense-Sparse Retrieval + Cross-Encoder Re-Ranking";

    if (/(ocr|scan|diagram|equation|multimodal|table|image|figure)/.test(lower)) {
      category = "Multimodal Parsing Gap";
      severity = "High";
      solution =
        "Pair PyMuPDF spatial bounding boxes with a layout-aware vision-language encoder to reconstruct equations and multi-column tables natively.";
      arch = "Donut / Nougat Vision-Language Encoder + DocLayNet / PubTables-1M";
    } else if (/(offline|straggler|sync|latency|scale|scalab|memory|compute|non-iid)/.test(lower)) {
      category = "Scalability Bottleneck";
      severity = "High";
      solution =
        "Adopt asynchronous staleness-aware aggregation and quantized edge distillation to eliminate straggler blocking and cut memory overhead.";
      arch = "FedAsync / Clustered FedAvg + TensorRT INT8 Quantized PatchTST";
    } else if (/(cold-start|sparse|bias|cross-lingual|generaliz|domain)/.test(lower)) {
      category = "Dataset & Generalization Bias";
      severity = "Medium";
      solution =
        "Augment sparse representations with zero-shot multilingual embeddings and contrastive self-supervised pretraining.";
      arch = "BGE-M3 Multilingual Embeddings + Contrastive Hard-Negative Mining";
    } else if (/(privacy|consent|security|pii)/.test(lower)) {
      category = "Privacy & Governance Risk";
      severity = "High";
      solution =
        "Enforce zero-trust field isolation, explicit opt-in consent gates, and calibrated Gaussian differential privacy on shared embeddings.";
      arch = "DP-SGD (epsilon <= 1.0) + Consent-Gated Vector Access Control";
    }

    return {
      id: `ds-${idx + 1}`,
      category,
      limitation: point,
      evidence: `Extracted from Limitations & Future Work section of "${paper.title}".`,
      severity,
      proposedSolution: solution,
      suggestedArchitectureOrDataset: arch,
    };
  });
}

export function cleanAcademicText(rawText: string): string {
  if (!rawText) return "";
  return rawText
    .replace(/\r\n/g, "\n")
    .replace(/(\w)-\n(\w)/g, "$1$2")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, " ")
    .replace(/\n\s*\d+\s*\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function chunkAcademicText(
  text: string,
  maxChunkChars = 2400,
  overlapChars = 300
): string[] {
  const cleaned = cleanAcademicText(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxChunkChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + maxChunkChars, cleaned.length);
    if (end < cleaned.length) {
      const lastPeriod = cleaned.lastIndexOf(". ", end);
      if (lastPeriod > start + maxChunkChars * 0.6) {
        end = lastPeriod + 1;
      }
    }
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start = Math.max(start + 1, end - overlapChars);
  }
  return chunks;
}

export function tokenizeAcademicTerms(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 3 && !ACADEMIC_STOPWORDS.has(t) && !/^\d+$/.test(t));
}

export function computeSemanticVector(text: string): Map<string, number> {
  const tokens = tokenizeAcademicTerms(text);
  const vector = new Map<string, number>();
  if (tokens.length === 0) return vector;

  for (let i = 0; i < tokens.length; i++) {
    const unigram = tokens[i];
    vector.set(unigram, (vector.get(unigram) || 0) + 1.0);
    if (i < tokens.length - 1) {
      const bigram = `${tokens[i]}_${tokens[i + 1]}`;
      vector.set(bigram, (vector.get(bigram) || 0) + 1.6);
    }
  }

  const lower = text.toLowerCase();
  for (const [domain, keywords] of Object.entries(DOMAIN_LEXICON)) {
    let domainHits = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        domainHits += 1;
        vector.set(`__concept_${kw}`, (vector.get(`__concept_${kw}`) || 0) + 2.2);
      }
    }
    if (domainHits > 0) {
      vector.set(`__domain_${domain}`, domainHits * 1.8);
    }
  }

  let normSq = 0;
  for (const val of vector.values()) normSq += val * val;
  const norm = Math.sqrt(normSq) || 1;
  for (const [key, val] of vector.entries()) {
    vector.set(key, val / norm);
  }
  return vector;
}

export function cosineSimilarity(
  vecA: Map<string, number>,
  vecB: Map<string, number>
): number {
  if (vecA.size === 0 || vecB.size === 0) return 0;
  let dot = 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [key, valA] of smaller.entries()) {
    const valB = larger.get(key);
    if (valB !== undefined) dot += valA * valB;
  }
  return Math.max(0, Math.min(1, Number(dot.toFixed(4))));
}

export function classifyResearchDomain(text: string): string {
  const lower = text.toLowerCase();
  let bestDomain = "Natural Language Processing & LLMs";
  let bestScore = -1;

  for (const [domain, terms] of Object.entries(DOMAIN_LEXICON)) {
    let score = 0;
    for (const term of terms) {
      if (lower.includes(term)) score += term.includes(" ") ? 3 : 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }
  return bestScore > 0 ? bestDomain : "Interdisciplinary AI & Computing";
}

export function extractKeyBertKeywords(text: string, topN = 8): ExtractedKeyword[] {
  const cleaned = cleanAcademicText(text);
  const tokens = tokenizeAcademicTerms(cleaned);
  if (tokens.length === 0) return [];

  const docVec = computeSemanticVector(cleaned);
  const candidates = new Map<string, number>();

  for (let i = 0; i < tokens.length; i++) {
    const w1 = tokens[i];
    candidates.set(w1, (candidates.get(w1) || 0) + 1);
    if (i < tokens.length - 1) {
      const phrase = `${tokens[i]} ${tokens[i + 1]}`;
      candidates.set(phrase, (candidates.get(phrase) || 0) + 2.2);
    }
  }

  const scored = Array.from(candidates.entries())
    .map(([phrase, freq]) => {
      const phraseVec = computeSemanticVector(phrase);
      const sim = cosineSimilarity(phraseVec, docVec);
      const boost = Math.min(0.28, Math.log1p(freq) * 0.08);
      return {
        term: phrase,
        rawScore: Math.min(0.98, Number((0.42 + sim * 0.55 + boost).toFixed(2))),
        vec: phraseVec,
      };
    })
    .sort((a, b) => b.rawScore - a.rawScore)
    .slice(0, 35);

  const selected: Array<{ term: string; score: number; vec: Map<string, number> }> = [];
  const lambda = 0.72;

  while (selected.length < topN && scored.length > 0) {
    let bestIdx = 0;
    let bestMmr = -Infinity;
    for (let i = 0; i < scored.length; i++) {
      const cand = scored[i];
      if (selected.some((s) => s.term.includes(cand.term) || cand.term.includes(s.term))) {
        continue;
      }
      const maxOverlap =
        selected.length === 0
          ? 0
          : Math.max(...selected.map((s) => cosineSimilarity(cand.vec, s.vec)));
      const mmr = lambda * cand.rawScore - (1 - lambda) * maxOverlap;
      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIdx = i;
      }
    }
    const chosen = scored.splice(bestIdx, 1)[0];
    if (!chosen) break;
    selected.push({ term: chosen.term, score: chosen.rawScore, vec: chosen.vec });
  }

  const domain = classifyResearchDomain(cleaned);
  return selected.map((s) => ({ term: s.term, score: s.score, domain }));
}

export function findSimilarPapers(
  target: string | ResearchPaperRecord,
  corpus: ResearchPaperRecord[],
  excludeId?: string
): SimilarPaperMatch[] {
  const queryText =
    typeof target === "string"
      ? target
      : `${target.title} ${target.domain} ${target.abstractText} ${target.keywords.map((k) => k.term).join(" ")}`;
  const targetVec = computeSemanticVector(queryText);
  const targetTokens = new Set(tokenizeAcademicTerms(queryText));

  return corpus
    .filter((p) => p.id !== excludeId)
    .map((paper) => {
      const paperText = `${paper.title} ${paper.domain} ${paper.abstractText} ${paper.keywords.map((k) => k.term).join(" ")}`;
      const paperVec = computeSemanticVector(paperText);
      const rawSim = cosineSimilarity(targetVec, paperVec);
      const sharedKeywords = paper.keywords
        .map((k) => k.term)
        .filter((term) => term.split(/\s+/).some((tok) => targetTokens.has(tok)))
        .slice(0, 4);
      const similarityScore = Math.min(99, Math.max(18, Math.round(rawSim * 100)));
      const explanation =
        sharedKeywords.length > 0
          ? `Strong semantic overlap in ${paper.domain}, anchored by ${sharedKeywords.slice(0, 2).join(" & ")}.`
          : `Conceptual alignment across methodology and domain vocabulary (${paper.domain}).`;
      return { paper, similarityScore, sharedKeywords, explanation };
    })
    .sort((a, b) => b.similarityScore - a.similarityScore);
}

export function matchCollaborators(
  userInterests: string,
  userSkills: string,
  userDomain: string,
  profiles: StudentProfileRecord[]
): CollaboratorMatchResult[] {
  const queryVec = computeSemanticVector(`${userDomain} ${userInterests} ${userSkills}`);
  const userInterestTokens = new Set(tokenizeAcademicTerms(`${userInterests} ${userDomain}`));
  const userSkillLower = new Set(
    userSkills.split(/[,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)
  );

  // Strict Consent-Based Access Enforcement: never expose non-consenting student profiles
  return profiles
    .filter((profile) => profile.consentGranted === true)
    .map((profile) => {
      const profileText = `${profile.primaryDomain} ${profile.researchInterests.join(" ")} ${profile.technicalSkills.join(" ")} ${profile.bio}`;
      const profileVec = computeSemanticVector(profileText);
      const semanticSim = cosineSimilarity(queryVec, profileVec);
      const domainBonus =
        profile.primaryDomain.toLowerCase() === userDomain.toLowerCase() ? 0.16 : 0;
      const matchScore = Math.min(
        98,
        Math.max(42, Math.round((semanticSim * 0.84 + domainBonus) * 100))
      );

      const sharedInterests = profile.researchInterests
        .filter((interest) =>
          tokenizeAcademicTerms(interest).some((tok) => userInterestTokens.has(tok))
        )
        .slice(0, 3);

      const complementarySkills = profile.technicalSkills
        .filter((skill) => !userSkillLower.has(skill.toLowerCase()))
        .slice(0, 3);

      const explanation =
        sharedInterests.length > 0
          ? `Aligned on ${sharedInterests.join(", ")} while bringing complementary strength in ${complementarySkills.slice(0, 2).join(" & ") || profile.technicalSkills[0]}.`
          : `Cross-disciplinary synergy within ${profile.primaryDomain} with practical skills in ${profile.technicalSkills.slice(0, 2).join(" & ")}.`;

      return { profile, matchScore, sharedInterests, complementarySkills, explanation };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export interface SearchFilterCriteria {
  query?: string;
  domain?: string; // "All" or exact domain name
  severity?: "All" | DrawbackSeverity;
}

/**
 * Filters indexed papers by keyword, research domain, and whether the paper contains
 * limitations matching a target severity level.
 */
export function filterResearchPapers(
  papers: ResearchPaperRecord[],
  criteria: SearchFilterCriteria
): ResearchPaperRecord[] {
  const q = (criteria.query || "").trim().toLowerCase();
  const domain = criteria.domain || "All";
  const severity = criteria.severity || "All";

  return papers.filter((paper) => {
    if (domain !== "All" && paper.domain !== domain) {
      return false;
    }

    if (
      severity !== "All" &&
      !(paper.drawbackSolutions || []).some((d) => d.severity === severity)
    ) {
      return false;
    }

    if (!q) return true;

    const inMeta =
      paper.title.toLowerCase().includes(q) ||
      paper.authors.toLowerCase().includes(q) ||
      paper.domain.toLowerCase().includes(q) ||
      paper.methodologyType.toLowerCase().includes(q) ||
      paper.abstractText.toLowerCase().includes(q);
    if (inMeta) return true;

    const inKeywords = (paper.keywords || []).some((k) =>
      k.term.toLowerCase().includes(q)
    );
    if (inKeywords) return true;

    return (paper.drawbackSolutions || []).some(
      (d) =>
        d.category.toLowerCase().includes(q) ||
        d.limitation.toLowerCase().includes(q) ||
        d.proposedSolution.toLowerCase().includes(q) ||
        d.suggestedArchitectureOrDataset.toLowerCase().includes(q)
    );
  });
}

/**
 * Slices drawback-to-solution items across a single manuscript or all indexed papers
 * by domain, severity (High/Medium/Low), and keyword query.
 */
export function filterDrawbacksAcrossPapers(
  papers: ResearchPaperRecord[],
  criteria: SearchFilterCriteria & { paperId?: string }
): Array<DrawbackSolutionItem & { paperTitle: string; paperId: string; paperDomain: string }> {
  const q = (criteria.query || "").trim().toLowerCase();
  const domain = criteria.domain || "All";
  const severity = criteria.severity || "All";
  const paperId = criteria.paperId || "all";

  return papers
    .filter((p) => (paperId === "all" ? true : p.id === paperId))
    .filter((p) => (domain === "All" ? true : p.domain === domain))
    .flatMap((paper) =>
      (paper.drawbackSolutions || []).map((item) => ({
        ...item,
        paperTitle: paper.title,
        paperId: paper.id,
        paperDomain: paper.domain,
      }))
    )
    .filter((item) => (severity === "All" ? true : item.severity === severity))
    .filter((item) => {
      if (!q) return true;
      return (
        item.category.toLowerCase().includes(q) ||
        item.limitation.toLowerCase().includes(q) ||
        item.evidence.toLowerCase().includes(q) ||
        item.proposedSolution.toLowerCase().includes(q) ||
        item.suggestedArchitectureOrDataset.toLowerCase().includes(q) ||
        item.paperTitle.toLowerCase().includes(q)
      );
    });
}

/**
 * Generates a structured Markdown research summary and Limitation -> Solution audit report
 * suitable for downloading or copying directly to clipboard.
 */
export function buildAuditReportMarkdown(paper: ResearchPaperRecord): string {
  const lines = [
    `# Research Paper Audit & Solutions: ${paper.title}`,
    `**Authors:** ${paper.authors}`,
    `**Domain:** ${paper.domain} (${paper.publicationYear})`,
    `**Academic Metrics:** ~${paper.estimatedReadMinutes} min read | ${paper.methodologyType} | Reproducibility ${paper.reproducibilityScore}/100`,
    ``,
    `## Executive Summary`,
    `- **Objectives:** ${paper.objectives}`,
    `- **Methodology:** ${paper.methodology}`,
    `- **Experiments & Results:** ${paper.experimentsResults}`,
    `- **Conclusions:** ${paper.conclusions}`,
    ``,
    `## Limitations & Proposed Solutions (${(paper.drawbackSolutions || []).length})`,
    ...(paper.drawbackSolutions || []).flatMap((d, i) => [
      `### ${i + 1}. ${d.category} — ${d.severity} Impact`,
      `- **Detected Limitation:** ${d.limitation}`,
      `- **Supporting Evidence:** ${d.evidence}`,
      `- **Actionable Proposed Solution:** ${d.proposedSolution}`,
      `- **Recommended Stack / Dataset:** \`${d.suggestedArchitectureOrDataset}\``,
      ``,
    ]),
    `## BibTeX Citation`,
    "```bibtex",
    formatCitation(paper, "bibtex"),
    "```",
  ];
  return lines.join("\n");
}

