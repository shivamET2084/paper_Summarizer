"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Users,
  ShieldCheck,
  UserPlus,
  Plus,
  NotebookPen,
  Lock,
} from "lucide-react";
import {
  StudentProfileRecord,
  WorkspaceNoteRecord,
  ResearchPaperRecord,
  matchCollaborators,
} from "../lib/research-engine";

interface DiscoveryAndCollabModulesProps {
  papers: ResearchPaperRecord[];
  profiles: StudentProfileRecord[];
  notes: WorkspaceNoteRecord[];
  onAddProfile: (
    input: Omit<StudentProfileRecord, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onAddNote: (
    input: Omit<WorkspaceNoteRecord, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onNotify: (message: string) => void;
}

const DOMAINS = [
  "Natural Language Processing & LLMs",
  "Smart Campus & IoT Edge Systems",
  "Graph Neural Networks & Recommendation",
  "Computer Vision & Multimodal AI",
  "Cybersecurity & Privacy-Preserving ML",
];

export function DiscoveryAndCollabModules({
  papers,
  profiles,
  notes,
  onAddProfile,
  onAddNote,
  onNotify,
}: DiscoveryAndCollabModulesProps) {
  const [interestQuery, setInterestQuery] = useState(
    "Retrieval-Augmented Generation, KeyBERT, Multimodal PDF Parsing"
  );
  const [skillQuery, setSkillQuery] = useState("React, TypeScript, Next.js");
  const [domainQuery, setDomainQuery] = useState(DOMAINS[0]);

  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState(
    "School of Computing & IT (REVA University)"
  );
  const [academicYear, setAcademicYear] = useState("3rd Year B.Tech CSE");
  const [primaryDomain, setPrimaryDomain] = useState(DOMAINS[0]);
  const [interestsText, setInterestsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [consentGranted, setConsentGranted] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCollab, setNoteCollab] = useState("Aarav Sharma");

  const matches = matchCollaborators(
    interestQuery,
    skillQuery,
    domainQuery,
    profiles
  );

  const privateProfileCount = profiles.filter((p) => !p.consentGranted).length;

  const handleRegisterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError("Please enter your full name.");
      return;
    }
    setFormError(null);
    await onAddProfile({
      fullName: fullName.trim(),
      department: department.trim(),
      academicYear: academicYear.trim(),
      primaryDomain,
      researchInterests: interestsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8),
      technicalSkills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
      bio: bio.trim() || "REVA University undergraduate researcher.",
      consentGranted,
    });
    setFullName("");
    setInterestsText("");
    setSkillsText("");
    setBio("");
    setShowProfileDrawer(false);
    onNotify(
      consentGranted
        ? "Student profile saved with collaborator discovery consent enabled."
        : "Private profile saved. Hidden from peer matching per your consent choice."
    );
  };

  const handleInviteToSquad = async (student: StudentProfileRecord) => {
    await onAddNote({
      title: `Invited ${student.fullName} to research squad`,
      content: `Matched on ${student.primaryDomain} (${student.technicalSkills.slice(0, 3).join(", ")}). Ready to collaborate on paper gap validation.`,
      linkedPaperTitle: papers[0]?.title || "REVA Smart Campus Research",
      collaboratorName: student.fullName,
    });
    onNotify(`Added ${student.fullName} to your collaborative research squad.`);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await onAddNote({
      title: noteTitle.trim(),
      content: noteContent.trim(),
      linkedPaperTitle: papers[0]?.title || "REVA Smart Campus Research",
      collaboratorName: noteCollab,
    });
    setNoteTitle("");
    setNoteContent("");
    onNotify("Saved collaborative squad note.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Collaborator Match
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Semantic student matching across REVA University departments—strictly filtered to opt-in consenting profiles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowProfileDrawer((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>
            {showProfileDrawer ? "Close Profile Form" : "Register Student Profile"}
          </span>
        </button>
      </div>

      {/* Collapsible Consent-Protected Student Registration Form */}
      {showProfileDrawer && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleRegisterProfile}
          className="bg-white border border-indigo-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Create Consent-Protected Student Profile
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Consent-Gated</span>
            </span>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-700 font-medium">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Shivu Tengali"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Academic Year
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Primary Research Domain
              </label>
              <select
                value={primaryDomain}
                onChange={(e) => setPrimaryDomain(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Research Interests (comma-separated)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="RAG, Multimodal OCR, Edge AI"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Technical Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Python, FastAPI, PyTorch"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Short Research Bio
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Briefly describe your thesis or research goals..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                I explicitly consent to make my academic interests visible for REVA University collaborator matching.
              </span>
            </label>

            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </motion.form>
      )}

      {/* Matching Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Your Target Domain
          </label>
          <select
            value={domainQuery}
            onChange={(e) => setDomainQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Research Interests
          </label>
          <input
            type="text"
            value={interestQuery}
            onChange={(e) => setInterestQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Your Existing Skills
          </label>
          <input
            type="text"
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Consent Privacy Notice */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>
            Consent Governance Active: Showing{" "}
            <strong className="text-slate-900">{matches.length}</strong> opt-in
            REVA student profiles ({privateProfileCount} non-consenting profile
            automatically excluded).
          </span>
        </div>
      </div>

      {/* Collaborator Match Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {matches.map((match) => (
          <motion.article
            key={match.profile.id}
            whileHover={{ y: -2 }}
            className="bg-white border border-slate-200 hover:border-indigo-200 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {match.profile.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {match.profile.academicYear} · {match.profile.department}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums shrink-0">
                  {match.matchScore}% match
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {match.explanation}
              </p>

              <p className="text-xs text-slate-500">
                <strong className="text-slate-700">Skills:</strong>{" "}
                {match.profile.technicalSkills.join(" · ")}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-indigo-700 truncate">
                {match.profile.primaryDomain}
              </span>
              <button
                type="button"
                onClick={() => handleInviteToSquad(match.profile)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-600 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Squad</span>
              </button>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Collaborative Research Squad Notes */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Collaborative Squad Activity
          </h2>
        </div>

        <form onSubmit={handleCreateNote} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Milestone or experiment title..."
            className="md:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Share benchmark note or gap-fixing task with your squad..."
            className="md:col-span-5 px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <select
            value={noteCollab}
            onChange={(e) => setNoteCollab(e.target.value)}
            aria-label="Select collaborator"
            className="md:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {matches.map((m) => (
              <option key={m.profile.id} value={m.profile.fullName}>
                {m.profile.fullName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="md:col-span-1 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Post
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {notes.map((note) => (
            <div key={note.id} className="py-3 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {note.title}
                </p>
                <span className="text-xs text-indigo-700 font-medium inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>{note.collaboratorName}</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {note.content}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
