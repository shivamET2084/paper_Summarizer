import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanAcademicText,
  chunkAcademicText,
  extractKeyBertKeywords,
  computeSemanticVector,
  cosineSimilarity,
  findSimilarPapers,
  matchCollaborators,
  estimateReadingTimeMinutes,
  detectMethodologyType,
  computeReproducibilityMetrics,
  formatCitation,
  deriveFallbackDrawbackSolutions,
} from "./research-engine";
import {
  validatePdfBuffer,
  buildSampleAcademicPdfBytes,
  extractTextFromRawPdfBytes,
} from "./pdf-parser";
import { INITIAL_RESEARCH_PAPERS, INITIAL_STUDENT_PROFILES } from "./seed-data";

test("cleanAcademicText removes hyphenated line breaks and normalizes whitespace", () => {
  const dirty = "We propose a trans-\nformer architecture   with\r\n\r\n\r\nmulti-head atten-\ntion.";
  assert.equal(cleanAcademicText(dirty), "We propose a transformer architecture with\n\nmulti-head attention.");
});

test("chunkAcademicText splits long manuscripts with semantic boundary preservation", () => {
  const sentence = "PyMuPDF extracts text and bounding boxes from academic PDF documents accurately. ";
  const chunks = chunkAcademicText(sentence.repeat(50), 800, 120);
  assert.ok(chunks.length >= 4);
  for (const chunk of chunks) assert.ok(chunk.length <= 850);
});

test("extractKeyBertKeywords extracts ranked MMR keyphrases with domain classification", () => {
  const sample =
    "We present a retrieval-augmented generation pipeline using sentence transformers, keybert keyword extraction, and pgvector semantic similarity over academic research papers.";
  const keywords = extractKeyBertKeywords(sample, 6);
  assert.ok(keywords.length >= 4);
  assert.ok(keywords[0].score >= 0.4 && keywords[0].score <= 0.99);
});

test("cosineSimilarity returns 1.0 for identical vectors and ranks related texts higher", () => {
  const v1 = computeSemanticVector("transformer attention language model keybert summarization");
  const v2 = computeSemanticVector("language model summarization with transformer attention");
  const v3 = computeSemanticVector("solar microgrid hvac building thermal sensor");
  assert.ok(Math.abs(cosineSimilarity(v1, v1) - 1.0) < 0.001);
  assert.ok(cosineSimilarity(v1, v2) > cosineSimilarity(v1, v3));
});

test("findSimilarPapers ranks corpus papers by semantic similarity", () => {
  const matches = findSimilarPapers(
    "retrieval augmented generation sentence transformers scientific pdf summarization",
    INITIAL_RESEARCH_PAPERS
  );
  assert.equal(matches.length, INITIAL_RESEARCH_PAPERS.length);
  assert.equal(matches[0].paper.id, "paper-reva-rag-2026");
  assert.ok(matches[0].similarityScore >= matches[1].similarityScore);
});

test("matchCollaborators strictly enforces consent-based access and excludes non-consenting students", () => {
  const matches = matchCollaborators(
    "Retrieval-Augmented Generation, KeyBERT, Scientific PDF Summarization",
    "React, TypeScript, UI Design",
    "Natural Language Processing & LLMs",
    INITIAL_STUDENT_PROFILES
  );
  assert.ok(matches.every((m) => m.profile.consentGranted === true));
  assert.ok(!matches.some((m) => m.profile.id === "profile-private-student"));
  assert.equal(matches[0].profile.id, "profile-aarav-sharma");
});

test("validatePdfBuffer and buildSampleAcademicPdfBytes produce and extract valid PDF streams", () => {
  const pdfBytes = buildSampleAcademicPdfBytes({
    title: "Deep Graph Summarization for Smart Campus Research",
    authors: "Rohan Kulkarni, Ananya Rao (REVA University)",
    year: "2026",
    domain: "Natural Language Processing & LLMs",
    abstractText: "This paper evaluates PyMuPDF and KeyBERT for structured literature analysis.",
    bodyText: "1. Introduction: Academic research requires accurate PDF parsing and semantic similarity.",
  });
  assert.equal(validatePdfBuffer(pdfBytes, "sample_paper.pdf").valid, true);
  assert.equal(validatePdfBuffer(pdfBytes, "malware.exe").valid, false);

  const extracted = extractTextFromRawPdfBytes(pdfBytes);
  assert.equal(extracted.pageCount, 1);
  assert.equal(extracted.infoAuthor, "Rohan Kulkarni, Ananya Rao (REVA University)");
  assert.ok(extracted.text.includes("PyMuPDF and KeyBERT"));
});

test("academic fundamentals compute reading time, methodology type, reproducibility, and BibTeX/APA/IEEE citations", () => {
  const paper = INITIAL_RESEARCH_PAPERS[0];
  const readMins = estimateReadingTimeMinutes(paper.extractedText, paper.pageCount);
  assert.ok(readMins >= 10 && readMins <= 30);

  assert.equal(detectMethodologyType(paper.extractedText), "Architecture & Empirical");

  const repro = computeReproducibilityMetrics(paper.extractedText);
  assert.equal(repro.hasCode, true);
  assert.equal(repro.hasDataset, true);
  assert.equal(repro.hasQuantitativeMetrics, true);
  assert.ok(repro.score >= 80);

  const bibtex = formatCitation(paper, "bibtex");
  const apa = formatCitation(paper, "apa");
  const ieee = formatCitation(paper, "ieee");
  assert.ok(bibtex.startsWith("@article{"));
  assert.ok(apa.includes("(2026)"));
  assert.ok(ieee.includes(`"${paper.title},"`));
});

test("deriveFallbackDrawbackSolutions maps limitations to severity-tagged actionable solutions", () => {
  const items = deriveFallbackDrawbackSolutions({
    title: "Edge Sensor AI",
    domain: "Smart Campus & IoT Edge Systems",
    limitations:
      "1. Synchronous aggregation stalls when edge nodes drop offline.\n2. Scanned OCR diagrams are not parsed.",
    researchGaps: "3. Cold-start student profiles exhibit sparsity bias.",
    extractedText: "",
  });
  assert.equal(items.length, 3);
  assert.equal(items[0].category, "Scalability Bottleneck");
  assert.equal(items[0].severity, "High");
  assert.equal(items[1].category, "Multimodal Parsing Gap");
  assert.equal(items[2].category, "Dataset & Generalization Bias");
});

test("filterResearchPapers and filterDrawbacksAcrossPapers slice cleanly by domain, severity, and keyword", async () => {
  const {
    filterResearchPapers,
    filterDrawbacksAcrossPapers,
    buildAuditReportMarkdown,
  } = await import("./research-engine");
  const { loadLocalWorkspace, saveLocalWorkspace, resetLocalWorkspace } =
    await import("./local-store");

  const highOnly = filterDrawbacksAcrossPapers(INITIAL_RESEARCH_PAPERS, {
    severity: "High",
  });
  assert.ok(highOnly.length >= 3);
  assert.ok(highOnly.every((item) => item.severity === "High"));

  const fedPapers = filterResearchPapers(INITIAL_RESEARCH_PAPERS, {
    domain: "Smart Campus & IoT Edge Systems",
    query: "federated",
  });
  assert.equal(fedPapers.length, 1);
  assert.equal(fedPapers[0].id, "paper-reva-microgrid-2026");

  const md = buildAuditReportMarkdown(INITIAL_RESEARCH_PAPERS[0]);
  assert.ok(md.includes("## Limitations & Proposed Solutions"));
  assert.ok(md.includes("```bibtex"));
  assert.ok(md.includes("High Impact"));

  const initial = resetLocalWorkspace();
  assert.equal(initial.papers.length, INITIAL_RESEARCH_PAPERS.length);
  saveLocalWorkspace({ ...initial, papers: initial.papers.slice(0, 1) });
  assert.equal(loadLocalWorkspace().papers.length, 1);
  resetLocalWorkspace();
});

