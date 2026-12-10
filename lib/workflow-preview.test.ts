import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHeroPipelineStages,
  computeAuditPipelineProgress,
  computeTiltAngles,
  GEMINI_AUDIT_STEPS,
  lerpValue,
} from "./workflow-preview";

test("computeTiltAngles clamps coordinates and maps tilt & sheen accurately", () => {
  const center = computeTiltAngles(0, 0);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.sheenX, 50);
  assert.equal(center.sheenY, 50);

  const topRight = computeTiltAngles(1, -1, 8, 10);
  assert.equal(topRight.rotateX, 8);
  assert.equal(topRight.rotateY, 10);
  assert.equal(topRight.sheenX, 100);
  assert.equal(topRight.sheenY, 0);

  const clamped = computeTiltAngles(5, -5, 6, 6);
  assert.equal(clamped.rotateX, 6);
  assert.equal(clamped.rotateY, 6);
  assert.equal(clamped.sheenX, 100);
  assert.equal(clamped.sheenY, 0);
});

test("buildHeroPipelineStages builds all 4 clickable stages with live workspace metrics", () => {
  const stages = buildHeroPipelineStages({
    paperCount: 4,
    highImpactCount: 5,
    totalDrawbacks: 12,
    consentingStudentCount: 6,
  });

  assert.equal(stages.length, 4);
  assert.equal(stages[0].label, "1. PDF Upload");
  assert.ok(stages[0].telemetry.includes("4 indexed"));
  assert.equal(stages[1].label, "2. Methodology");
  assert.equal(stages[2].label, "3. Drawback Audit");
  assert.ok(stages[2].telemetry.includes("5 High-Impact Gaps Found"));
  assert.equal(stages[3].label, "4. Solution Match");
  assert.ok(stages[3].telemetry.includes("12 fixes"));
  assert.ok(stages[3].telemetry.includes("6 REVA peers"));
});

test("lerpValue and computeAuditPipelineProgress produce deterministic cursor and pipeline math", () => {
  assert.equal(Number(lerpValue(0, 100, 0.18).toFixed(2)), 18);
  assert.equal(Number(lerpValue(50, 50, 0.18).toFixed(2)), 50);

  assert.equal(GEMINI_AUDIT_STEPS.length, 3);
  assert.equal(GEMINI_AUDIT_STEPS[0].label, "Scanning Clauses");
  assert.equal(GEMINI_AUDIT_STEPS[1].label, "Detecting Gaps");
  assert.equal(GEMINI_AUDIT_STEPS[2].label, "Mapping Stack & Datasets");

  assert.equal(computeAuditPipelineProgress(-1), 0);
  assert.equal(computeAuditPipelineProgress(0), 34);
  assert.equal(computeAuditPipelineProgress(1), 68);
  assert.equal(computeAuditPipelineProgress(2), 100);
});
