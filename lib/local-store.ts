import {
  ResearchPaperRecord,
  StudentProfileRecord,
  WorkspaceNoteRecord,
} from "./research-engine";
import {
  INITIAL_RESEARCH_PAPERS,
  INITIAL_STUDENT_PROFILES,
  INITIAL_WORKSPACE_NOTES,
} from "./seed-data";

const STORAGE_KEY = "reva_rps_workspace_v2";

export interface LocalWorkspaceSnapshot {
  papers: ResearchPaperRecord[];
  profiles: StudentProfileRecord[];
  notes: WorkspaceNoteRecord[];
}

// In-memory fallback used automatically when localStorage is unavailable (SSR or restricted sandbox)
let memoryFallbackStore: LocalWorkspaceSnapshot = {
  papers: INITIAL_RESEARCH_PAPERS,
  profiles: INITIAL_STUDENT_PROFILES,
  notes: INITIAL_WORKSPACE_NOTES,
};

/**
 * Loads the persisted workspace from localStorage with graceful fallback to the
 * pre-seeded in-memory store so live demos never fail when POSTGRES_* or remote DBs
 * are unconfigured or unreachable.
 */
export function loadLocalWorkspace(): LocalWorkspaceSnapshot {
  if (typeof window === "undefined") {
    return memoryFallbackStore;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return memoryFallbackStore;
    }
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceSnapshot>;
    const papers =
      Array.isArray(parsed.papers) && parsed.papers.length > 0
        ? parsed.papers
        : INITIAL_RESEARCH_PAPERS;
    const profiles =
      Array.isArray(parsed.profiles) && parsed.profiles.length > 0
        ? parsed.profiles
        : INITIAL_STUDENT_PROFILES;
    const notes =
      Array.isArray(parsed.notes) && parsed.notes.length > 0
        ? parsed.notes
        : INITIAL_WORKSPACE_NOTES;

    memoryFallbackStore = { papers, profiles, notes };
    return memoryFallbackStore;
  } catch {
    return memoryFallbackStore;
  }
}

/**
 * Safely persists workspace state to both in-memory store and localStorage without
 * throwing under quota limits or restricted iframe storage policies.
 */
export function saveLocalWorkspace(snapshot: LocalWorkspaceSnapshot): void {
  memoryFallbackStore = snapshot;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Gracefully stay in-memory when storage quota or sandbox blocks localStorage
  }
}

/**
 * Resets workspace to pre-seeded REVA University academic benchmark dataset.
 */
export function resetLocalWorkspace(): LocalWorkspaceSnapshot {
  memoryFallbackStore = {
    papers: INITIAL_RESEARCH_PAPERS,
    profiles: INITIAL_STUDENT_PROFILES,
    notes: INITIAL_WORKSPACE_NOTES,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return memoryFallbackStore;
}
