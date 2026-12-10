import test from "node:test";
import assert from "node:assert/strict";
import {
  mapSupabaseCollaboratorRow,
  mapSupabaseDrawbackRow,
  mapSupabasePaperRow,
  mergeById,
  normalizeSeverity,
  serializeCollaboratorForSupabase,
  serializeDrawbacksForSupabase,
  serializePaperForSupabase,
} from "./supabase-mappers";
import { INITIAL_RESEARCH_PAPERS, INITIAL_STUDENT_PROFILES } from "./seed-data";

test("normalizeSeverity maps mixed casing and unknown strings safely", () => {
  assert.equal(normalizeSeverity("high"), "High");
  assert.equal(normalizeSeverity("High Impact"), "High");
  assert.equal(normalizeSeverity("LOW"), "Low");
  assert.equal(normalizeSeverity("unknown"), "Medium");
});

test("mapSupabasePaperRow and mapSupabaseDrawbackRow link drawbacks cleanly", () => {
  const ds = mapSupabaseDrawbackRow({
    id: "ds-1",
    paper_id: "paper-sb-1",
    category: "Compute Bottleneck",
    limitation: "Requires 8x A100 GPUs for fine-tuning.",
    evidence: "Section 5 training logs.",
    severity: "high",
    proposed_solution: "Use QLoRA 4-bit adapters with gradient checkpointing.",
    suggested_architecture_or_dataset: "QLoRA + bitsandbytes NF4",
  });
  assert.ok(ds);
  assert.equal(ds.paperId, "paper-sb-1");
  assert.equal(ds.severity, "High");

  const { paperId: _pid, ...cleanDs } = ds;
  void _pid;

  const paper = mapSupabasePaperRow(
    {
      id: "paper-sb-1",
      title: "Efficient Campus Knowledge Graphs",
      authors: "A. Sharma, R. Nair",
      publication_year: "2026",
      domain: "Graph Neural Networks & Recommendation",
      abstract_text: "A lightweight GNN benchmark for university research discovery.",
      page_count: 10,
      reproducibility_score: 91,
    },
    [cleanDs]
  );

  assert.ok(paper);
  assert.equal(paper.id, "paper-sb-1");
  assert.equal(paper.drawbackSolutions.length, 1);
  assert.equal(paper.drawbackSolutions[0].category, "Compute Bottleneck");
  assert.equal(paper.reproducibilityScore, 91);
});

test("mapSupabaseCollaboratorRow parses array and CSV skills/interests and respects consent", () => {
  const mapped = mapSupabaseCollaboratorRow({
    id: "collab-1",
    full_name: "Neha Rao",
    department: "REVA University CSE",
    academic_year: "4th Year B.Tech",
    primary_domain: "Natural Language Processing & LLMs",
    research_interests: "RAG, Knowledge Graphs",
    technical_skills: ["PyTorch", "Next.js"],
    consent_granted: true,
  });

  assert.ok(mapped);
  assert.equal(mapped.fullName, "Neha Rao");
  assert.equal(mapped.primaryDomain, "Natural Language Processing & LLMs");
  assert.deepEqual(mapped.researchInterests, ["RAG", "Knowledge Graphs"]);
  assert.deepEqual(mapped.technicalSkills, ["PyTorch", "Next.js"]);
  assert.equal(mapped.consentGranted, true);
});

test("serialize helpers produce valid snake_case Supabase payloads and mergeById preserves fallback seed data", () => {
  const samplePaper = INITIAL_RESEARCH_PAPERS[0];
  const serializedPaper = serializePaperForSupabase(samplePaper);
  assert.equal(serializedPaper.id, samplePaper.id);
  assert.equal(serializedPaper.publication_year, samplePaper.publicationYear);
  assert.equal(serializedPaper.reproducibility_score, samplePaper.reproducibilityScore);

  const serializedDrawbacks = serializeDrawbacksForSupabase(
    samplePaper.id,
    samplePaper.drawbackSolutions
  );
  assert.equal(serializedDrawbacks.length, samplePaper.drawbackSolutions.length);
  assert.equal(serializedDrawbacks[0].paper_id, samplePaper.id);

  const sampleProfile = INITIAL_STUDENT_PROFILES[0];
  const serializedCollab = serializeCollaboratorForSupabase(sampleProfile);
  assert.equal(serializedCollab.full_name, sampleProfile.fullName);
  assert.equal(serializedCollab.consent_granted, sampleProfile.consentGranted);

  const keptLocal = mergeById([], INITIAL_RESEARCH_PAPERS);
  assert.equal(keptLocal.length, INITIAL_RESEARCH_PAPERS.length);

  const merged = mergeById(
    [{ ...samplePaper, title: "Updated From Supabase" }],
    INITIAL_RESEARCH_PAPERS
  );
  assert.equal(merged.length, INITIAL_RESEARCH_PAPERS.length);
  assert.equal(merged[0].title, "Updated From Supabase");
});
