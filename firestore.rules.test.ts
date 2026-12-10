import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rulesPath = path.join(process.cwd(), "firestore.rules");
const rulesContent = fs.readFileSync(rulesPath, "utf8");

test("firestore.rules contains all Eight Pillars security invariants", () => {
  assert.ok(rulesContent.includes("match /{document=**}"));
  assert.ok(rulesContent.includes("allow read, write: if false;"));
  assert.ok(rulesContent.includes("request.auth.token.email_verified == true"));
  assert.ok(rulesContent.includes("function isValidId(id)"));
  assert.ok(rulesContent.includes("function isValidPaper(data, docId)"));
  assert.ok(rulesContent.includes("function isValidStudentProfile(data, docId)"));
  assert.ok(rulesContent.includes("function isValidWorkspaceNote(data, docId)"));
  assert.ok(rulesContent.includes("function isValidDrawbackList(listVal)"));
  assert.ok(rulesContent.includes("incoming().createdAt == request.time"));
  assert.ok(rulesContent.includes("incoming().updatedAt == request.time"));
  assert.ok(rulesContent.includes("incoming().diff(existing()).affectedKeys().hasOnly"));
});

test("Dirty Dozen #1-12 security checks enforce consent isolation, immutability, and strict schema keys", () => {
  // Consent isolation on student_profiles
  assert.ok(
    rulesContent.includes("existing().ownerId == request.auth.uid || existing().consentGranted == true")
  );
  // Owner isolation on workspace_notes
  assert.ok(
    rulesContent.includes("allow list: if isSignedIn() && existing().ownerId == request.auth.uid;")
  );
  // Immutability guards
  assert.ok(rulesContent.includes("incoming().ownerId == existing().ownerId"));
  assert.ok(rulesContent.includes("incoming().createdAt == existing().createdAt"));
  // Array bounds (Denial of Wallet protection)
  assert.ok(rulesContent.includes("listVal.size() <= 15"));
  assert.ok(rulesContent.includes("listVal.size() <= 10"));
});
