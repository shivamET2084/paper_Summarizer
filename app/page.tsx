"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Library,
  UploadCloud,
  ShieldAlert,
  Users,
  Menu,
  X,
  LogIn,
  LogOut,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowRight,
  Database,
} from "lucide-react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import {
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from "../lib/firebase";
import {
  ResearchPaperRecord,
  StudentProfileRecord,
  WorkspaceNoteRecord,
  DrawbackSeverity,
} from "../lib/research-engine";
import {
  INITIAL_RESEARCH_PAPERS,
  INITIAL_STUDENT_PROFILES,
  INITIAL_WORKSPACE_NOTES,
} from "../lib/seed-data";
import { loadLocalWorkspace, saveLocalWorkspace } from "../lib/local-store";
import {
  fetchSupabaseWorkspace,
  saveCollaboratorToSupabase,
  savePaperAndDrawbacksToSupabase,
  SupabaseConnectionStatus,
} from "../lib/supabase";
import { mergeById } from "../lib/supabase-mappers";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { PaperModules, CoreWorkflowId } from "../components/PaperModules";
import { DiscoveryAndCollabModules } from "../components/DiscoveryAndCollabModules";
import { CustomCursorRing } from "../components/InteractiveAtmosphere";

const CORE_WORKFLOWS: Array<{
  id: CoreWorkflowId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "library",
    label: "Paper Library",
    shortLabel: "Paper Library",
    icon: Library,
  },
  {
    id: "upload",
    label: "Upload & Analyze",
    shortLabel: "Upload & Analyze",
    icon: UploadCloud,
  },
  {
    id: "drawbacks",
    label: "Limitation & Solution Finder",
    shortLabel: "Limitation & Solution Finder",
    icon: ShieldAlert,
  },
  {
    id: "collaborators",
    label: "Collaborators",
    shortLabel: "Collaborators",
    icon: Users,
  },
];

export default function ResearchPaperSummarizerApp() {
  const [activeWorkflow, setActiveWorkflow] =
    useState<CoreWorkflowId>("dashboard");
  const [isInspectingPaper, setIsInspectingPaper] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Quick global search & filter state shared cleanly across views
  const [globalSearch, setGlobalSearch] = useState("");
  const [globalDomain, setGlobalDomain] = useState("All");
  const [globalSeverity, setGlobalSeverity] = useState<"All" | DrawbackSeverity>(
    "All"
  );

  const [papers, setPapers] = useState<ResearchPaperRecord[]>(
    INITIAL_RESEARCH_PAPERS
  );
  const [selectedPaperId, setSelectedPaperId] = useState<string>(
    INITIAL_RESEARCH_PAPERS[0].id
  );
  const [profiles, setProfiles] = useState<StudentProfileRecord[]>(
    INITIAL_STUDENT_PROFILES
  );
  const [notes, setNotes] = useState<WorkspaceNoteRecord[]>(
    INITIAL_WORKSPACE_NOTES
  );
  const hydratedRef = useRef(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [supabaseStatus, setSupabaseStatus] =
    useState<SupabaseConnectionStatus>("checking");
  const [supabaseReason, setSupabaseReason] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Hydrate resilient localStorage / in-memory fallback store cleanly after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadLocalWorkspace();
      setPapers(saved.papers);
      setProfiles(saved.profiles);
      setNotes(saved.notes);
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist workspace mutations to localStorage fallback seamlessly
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveLocalWorkspace({ papers, profiles, notes });
  }, [papers, profiles, notes]);

  // Hydrate live papers, drawbacks, and consenting collaborators from Supabase (with zero-crash Demo Fallback)
  useEffect(() => {
    let active = true;
    async function loadFromSupabase() {
      const result = await fetchSupabaseWorkspace();
      if (!active) return;

      if (result.status === "live") {
        setSupabaseStatus("live");
        setSupabaseReason("");
        if (result.papers.length > 0) {
          setPapers((prev) => mergeById(result.papers, prev));
        }
        if (result.collaborators.length > 0) {
          setProfiles((prev) => mergeById(result.collaborators, prev));
        }
      } else {
        setSupabaseStatus("fallback");
        setSupabaseReason(result.reason || "Tables or RLS policies pending");
      }
    }
    loadFromSupabase();
    return () => {
      active = false;
    };
  }, []);

  // Graceful Firebase Auth + Firestore connection (zero crashes if unconfigured or offline)
  useEffect(() => {
    try {
      testFirestoreConnection();
      const unsub = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setAuthReady(true);
      });
      return () => unsub();
    } catch {
      const t = window.setTimeout(() => setAuthReady(true), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !currentUser) return;
    const uid = currentUser.uid;

    async function loadUserWorkspace() {
      try {
        const paperSnap = await getDocs(
          query(collection(db, "papers"), where("ownerId", "==", uid), limit(30))
        );
        if (!paperSnap.empty) {
          const loaded: ResearchPaperRecord[] = [];
          paperSnap.forEach((docSnap) => {
            const d = docSnap.data();
            loaded.push({
              id: d.id,
              ownerId: d.ownerId,
              title: d.title,
              authors: d.authors,
              publicationYear: d.publicationYear,
              domain: d.domain,
              abstractText: d.abstractText,
              extractedText: d.extractedText,
              pageCount: d.pageCount,
              fileSizeBytes: d.fileSizeBytes,
              keywords: Array.isArray(d.keywords) ? d.keywords : [],
              objectives: d.objectives,
              methodology: d.methodology,
              experimentsResults: d.experimentsResults,
              conclusions: d.conclusions,
              limitations: d.limitations,
              researchGaps: d.researchGaps,
              estimatedReadMinutes: d.estimatedReadMinutes || 12,
              methodologyType: d.methodologyType || "Architecture & Empirical",
              reproducibilityScore: d.reproducibilityScore ?? 80,
              drawbackSolutions: Array.isArray(d.drawbackSolutions)
                ? d.drawbackSolutions
                : [],
              isPublic: Boolean(d.isPublic),
              createdAt:
                typeof d.createdAt?.toDate === "function"
                  ? d.createdAt.toDate().toISOString()
                  : String(d.createdAt || new Date().toISOString()),
              updatedAt:
                typeof d.updatedAt?.toDate === "function"
                  ? d.updatedAt.toDate().toISOString()
                  : String(d.updatedAt || new Date().toISOString()),
            });
          });
          setPapers((prev) => {
            const seen = new Set(loaded.map((p) => p.id));
            return [...loaded, ...prev.filter((p) => !seen.has(p.id))];
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, "papers");
      }

      try {
        const noteSnap = await getDocs(
          query(
            collection(db, "workspace_notes"),
            where("ownerId", "==", uid),
            limit(25)
          )
        );
        if (!noteSnap.empty) {
          const loadedNotes: WorkspaceNoteRecord[] = [];
          noteSnap.forEach((docSnap) => {
            const d = docSnap.data();
            loadedNotes.push({
              id: d.id,
              ownerId: d.ownerId,
              title: d.title,
              content: d.content,
              linkedPaperTitle: d.linkedPaperTitle || "",
              collaboratorName: d.collaboratorName || "",
              createdAt:
                typeof d.createdAt?.toDate === "function"
                  ? d.createdAt.toDate().toISOString()
                  : String(d.createdAt || new Date().toISOString()),
              updatedAt:
                typeof d.updatedAt?.toDate === "function"
                  ? d.updatedAt.toDate().toISOString()
                  : String(d.updatedAt || new Date().toISOString()),
            });
          });
          setNotes((prev) => {
            const seen = new Set(loadedNotes.map((n) => n.id));
            return [...loadedNotes, ...prev.filter((n) => !seen.has(n.id))];
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, "workspace_notes");
      }
    }

    loadUserWorkspace();
  }, [authReady, currentUser]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [activeWorkflow, isInspectingPaper]);

  const handleAddPaper = async (paper: ResearchPaperRecord) => {
    const record: ResearchPaperRecord = {
      ...paper,
      ownerId: currentUser?.uid || paper.ownerId,
    };
    setPapers((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);

    const sbRes = await savePaperAndDrawbacksToSupabase(record);
    if (sbRes.synced) {
      setSupabaseStatus("live");
      setSupabaseReason("");
    } else if (sbRes.reason) {
      setSupabaseStatus("fallback");
      setSupabaseReason(sbRes.reason);
    }

    if (currentUser && currentUser.emailVerified) {
      try {
        await setDoc(doc(db, "papers", record.id), {
          ...record,
          ownerId: currentUser.uid,
          keywords: record.keywords.slice(0, 15),
          drawbackSolutions: record.drawbackSolutions.slice(0, 10),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `papers/${record.id}`);
      }
    }
  };

  const handleUpdatePaper = async (updated: ResearchPaperRecord) => {
    setPapers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

    const sbRes = await savePaperAndDrawbacksToSupabase(updated);
    if (sbRes.synced) {
      setSupabaseStatus("live");
      setSupabaseReason("");
    } else if (sbRes.reason) {
      setSupabaseStatus("fallback");
      setSupabaseReason(sbRes.reason);
    }

    if (
      currentUser &&
      currentUser.emailVerified &&
      updated.ownerId === currentUser.uid
    ) {
      try {
        await setDoc(
          doc(db, "papers", updated.id),
          {
            ...updated,
            keywords: updated.keywords.slice(0, 15),
            drawbackSolutions: updated.drawbackSolutions.slice(0, 10),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `papers/${updated.id}`);
      }
    }
  };

  const handleAddProfile = async (
    input: Omit<StudentProfileRecord, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => {
    const now = new Date().toISOString();
    const existing = profiles.find(
      (p) => p.fullName.trim().toLowerCase() === input.fullName.trim().toLowerCase()
    );
    const id = existing ? existing.id : `profile-${Date.now()}`;
    const record: StudentProfileRecord = {
      id,
      ownerId: currentUser?.uid || existing?.ownerId || "demo-researcher",
      ...input,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    setProfiles((prev) => [record, ...prev.filter((p) => p.id !== id)]);

    const sbRes = await saveCollaboratorToSupabase(record);
    if (sbRes.synced) {
      setSupabaseStatus("live");
      setSupabaseReason("");
    } else if (sbRes.reason) {
      setSupabaseStatus("fallback");
      setSupabaseReason(sbRes.reason);
    }

    if (currentUser && currentUser.emailVerified) {
      try {
        await setDoc(
          doc(db, "student_profiles", id),
          {
            ...record,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `student_profiles/${id}`
        );
      }
    }
  };

  const handleAddWorkspaceNote = async (
    input: Omit<WorkspaceNoteRecord, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => {
    const now = new Date().toISOString();
    const id = `note-${Date.now()}`;
    const record: WorkspaceNoteRecord = {
      id,
      ownerId: currentUser?.uid || "demo-researcher",
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [record, ...prev]);

    if (currentUser && currentUser.emailVerified) {
      try {
        await setDoc(doc(db, "workspace_notes", id), {
          ...record,
          ownerId: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `workspace_notes/${id}`
        );
      }
    }
  };

  const handleNavigateWorkflow = (workflow: CoreWorkflowId) => {
    setActiveWorkflow(workflow);
    if (workflow !== "library") {
      setIsInspectingPaper(false);
    }
    setMobileNavOpen(false);
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showToast("Signed in with Google. Cloud Firestore sync active.");
    } catch {
      showToast("Running in local demo store mode (Sign-in cancelled).");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast("Signed out of Google account.");
    } catch {
      showToast("Session closed.");
    }
  };

  const consentingStudentCount = profiles.filter((p) => p.consentGranted).length;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-clip">
        {/* Sticky Glassmorphic Navigation Bar with Animated Active-Tab Indicator */}
        <header className="sticky top-0 z-40 flex items-center justify-between gap-2 sm:gap-5 xl:gap-8 px-3 sm:px-6 h-16 bg-slate-950/88 backdrop-blur-xl text-white border-b border-indigo-400/15 shadow-sm">
          {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label="Toggle workspace navigation"
              aria-expanded={mobileNavOpen}
              className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {mobileNavOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <a
              href="#dashboard"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateWorkflow("dashboard");
              }}
              className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap truncate hover:text-indigo-200 transition-colors"
            >
              Research Paper Summarizer
            </a>
          </div>

          {/* Zone 2: Animated Sliding-Indicator Glassmorphic Nav Links */}
          <nav
            aria-label="Primary Top Navigation"
            className="hidden xl:flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]"
          >
            {CORE_WORKFLOWS.map((wf) => {
              const active = activeWorkflow === wf.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => handleNavigateWorkflow(wf.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? "text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-indigo-600/90 border border-indigo-400/40 shadow-[0_0_20px_rgba(99,102,241,0.45)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{wf.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Shimmer CTA */}
          <button
            type="button"
            onClick={() => handleNavigateWorkflow("upload")}
            className="btn-shimmer-primary group inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Upload Paper</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </header>

        <div className="flex-1 flex relative">
          {/* Mobile Drawer Backdrop */}
          <AnimatePresence>
            {mobileNavOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileNavOpen(false)}
                className="fixed inset-0 top-16 z-30 bg-slate-950/45 backdrop-blur-xs lg:hidden"
                aria-hidden="true"
              />
            )}
          </AnimatePresence>

          {/* Collapsible Desktop Sidebar + Mobile Drawer */}
          <aside
            aria-label="Core Workflows Sidebar"
            className={`${
              mobileNavOpen
                ? "fixed inset-y-0 left-0 top-16 z-30 flex shadow-2xl"
                : "hidden lg:flex lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]"
            } ${
              sidebarCollapsed ? "lg:w-[76px]" : "w-[272px]"
            } shrink-0 flex-col justify-between bg-white/95 backdrop-blur-md border-r border-slate-200/90 p-3.5 transition-[width] duration-200`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-2 pt-1 pb-2">
                {!sidebarCollapsed && (
                  <p className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                    Research Workspace
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={
                    sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                  }
                  className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ml-auto"
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
              </div>

              {CORE_WORKFLOWS.map((wf) => {
                const Icon = wf.icon;
                const active = activeWorkflow === wf.id;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    title={sidebarCollapsed ? wf.label : undefined}
                    onClick={() => handleNavigateWorkflow(wf.id)}
                    className={`relative w-full flex items-center ${
                      sidebarCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
                    } py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-indicator"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0 relative z-10" />
                    {!sidebarCollapsed && (
                      <span className="relative z-10">{wf.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              {currentUser ? (
                <div className="space-y-2">
                  {!sidebarCollapsed && (
                    <p className="px-2 text-xs font-semibold text-slate-800 truncate">
                      {currentUser.displayName || currentUser.email}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title={sidebarCollapsed ? "Sign Out" : undefined}
                    className="btn-ghost-glow w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200/80 hover:bg-white rounded-lg cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    {!sidebarCollapsed && <span>Sign Out</span>}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  title={sidebarCollapsed ? "Sign In for Cloud Sync" : undefined}
                  className="btn-ghost-glow w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 hover:bg-white rounded-lg cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  {!sidebarCollapsed && <span>Sign In for Cloud Sync</span>}
                </button>
              )}
              <div
                data-testid="supabase-status-indicator"
                title={
                  supabaseStatus === "live"
                    ? "Connected to Supabase database"
                    : supabaseStatus === "fallback"
                      ? `Demo Fallback active (${supabaseReason || "tables or RLS policies not ready"})`
                      : "Checking Supabase connection..."
                }
                className={`flex items-center ${
                  sidebarCollapsed ? "justify-center px-1" : "gap-2 px-2"
                } py-1 text-[11px] font-medium ${
                  supabaseStatus === "live"
                    ? "text-emerald-700"
                    : supabaseStatus === "fallback"
                      ? "text-amber-700"
                      : "text-slate-400"
                }`}
              >
                <Database
                  className={`w-3.5 h-3.5 shrink-0 ${
                    supabaseStatus === "live"
                      ? "text-emerald-600"
                      : supabaseStatus === "fallback"
                        ? "text-amber-600"
                        : "text-slate-400"
                  }`}
                />
                {!sidebarCollapsed && (
                  <span className="truncate">
                    {supabaseStatus === "live"
                      ? "Supabase Live"
                      : supabaseStatus === "fallback"
                        ? "Demo Fallback"
                        : "Connecting..."}
                  </span>
                )}
              </div>
              {!sidebarCollapsed && (
                <p className="px-2 text-[11px] text-slate-400">
                  REVA University · AI for Smart Campus
                </p>
              )}
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-6xl mx-auto w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeWorkflow}-${isInspectingPaper ? "detail" : "list"}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeWorkflow === "collaborators" ? (
                  <DiscoveryAndCollabModules
                    papers={papers}
                    profiles={profiles}
                    notes={notes}
                    onAddProfile={handleAddProfile}
                    onAddNote={handleAddWorkspaceNote}
                    onNotify={showToast}
                  />
                ) : (
                  <PaperModules
                    activeWorkflow={activeWorkflow}
                    papers={papers}
                    selectedPaperId={selectedPaperId}
                    isInspectingPaper={isInspectingPaper}
                    consentingStudentCount={consentingStudentCount}
                    globalSearch={globalSearch}
                    globalDomain={globalDomain}
                    globalSeverity={globalSeverity}
                    onGlobalSearchChange={setGlobalSearch}
                    onGlobalDomainChange={setGlobalDomain}
                    onGlobalSeverityChange={setGlobalSeverity}
                    onSelectPaper={setSelectedPaperId}
                    onSetInspectingPaper={setIsInspectingPaper}
                    onNavigate={handleNavigateWorkflow}
                    onAddPaper={handleAddPaper}
                    onUpdatePaper={handleUpdatePaper}
                    onNotify={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Quiet Academic Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>REVA University · AI for Smart Campus · Tech Team</span>
          <span>
            Drawback Detection &amp; Solution Engine · PyMuPDF · KeyBERT · Gemini AI
          </span>
        </footer>

        {/* Instant Floating Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              role="status"
              aria-live="polite"
              className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-950/95 backdrop-blur-md text-white px-4 py-3 rounded-xl shadow-2xl border border-indigo-400/30 flex items-center gap-2.5 text-xs font-medium"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Subtle Desktop-Only 60fps Custom Cursor Ring */}
        <CustomCursorRing />
      </div>
    </ErrorBoundary>
  );
}
