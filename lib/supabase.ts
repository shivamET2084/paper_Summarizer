import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  DrawbackSolutionItem,
  ResearchPaperRecord,
  StudentProfileRecord,
} from "./research-engine";
import {
  RawRow,
  mapSupabaseCollaboratorRow,
  mapSupabaseDrawbackRow,
  mapSupabasePaperRow,
  serializeCollaboratorForSupabase,
  serializeDrawbacksForSupabase,
  serializePaperForSupabase,
} from "./supabase-mappers";

const FALLBACK_SUPABASE_URL = "https://bqcngcboqskfvzdfwost.supabase.co";
const FALLBACK_SUPABASE_ANON_KEY =
  "sb_publishable_NQ_DdR3la3EHXEjULxmxQQ__vWKSLI5";

export function resolveValidSupabaseUrl(
  raw: string | undefined,
  fallback = FALLBACK_SUPABASE_URL
): string {
  const candidate = (raw || "").trim();
  if (/^https?:\/\/[^/\s]+/i.test(candidate)) {
    try {
      new URL(candidate);
      return candidate;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function resolveValidSupabaseKey(
  raw: string | undefined,
  fallback = FALLBACK_SUPABASE_ANON_KEY
): string {
  const candidate = (raw || "").trim();
  if (/^(sb_publishable_|eyJ)[A-Za-z0-9._-]+$/.test(candidate) && candidate.length >= 24) {
    return candidate;
  }
  return fallback;
}

const SUPABASE_URL = resolveValidSupabaseUrl(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  FALLBACK_SUPABASE_URL
);

const SUPABASE_ANON_KEY = resolveValidSupabaseKey(
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  FALLBACK_SUPABASE_ANON_KEY
);

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

export type SupabaseConnectionStatus = "checking" | "live" | "fallback";

export interface SupabaseWorkspacePayload {
  status: "live" | "fallback";
  papers: ResearchPaperRecord[];
  collaborators: StudentProfileRecord[];
  reason?: string;
}

/**
 * Fetches papers, drawbacks, and consenting collaborators from Supabase.
 * Gracefully falls back to Demo Fallback without throwing if tables or RLS aren't ready yet.
 */
export async function fetchSupabaseWorkspace(): Promise<SupabaseWorkspacePayload> {
  try {
    const [papersRes, drawbacksRes, collabRes] = await Promise.all([
      supabase
        .from("papers")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("drawbacks").select("*").limit(250),
      supabase
        .from("collaborators")
        .select("*")
        .eq("consent_granted", true)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (papersRes.error || drawbacksRes.error || collabRes.error) {
      const firstErr =
        papersRes.error?.message ||
        drawbacksRes.error?.message ||
        collabRes.error?.message ||
        "Supabase tables or RLS policies not ready";
      return {
        status: "fallback",
        papers: [],
        collaborators: [],
        reason: firstErr,
      };
    }

    const drawbacksByPaper = new Map<string, DrawbackSolutionItem[]>();
    for (const [idx, raw] of ((drawbacksRes.data as RawRow[]) || []).entries()) {
      const mapped = mapSupabaseDrawbackRow(raw, idx);
      if (!mapped) continue;
      const { paperId, ...item } = mapped;
      if (!paperId) continue;
      const list = drawbacksByPaper.get(paperId) || [];
      list.push(item);
      drawbacksByPaper.set(paperId, list);
    }

    const papers: ResearchPaperRecord[] = [];
    for (const raw of (papersRes.data as RawRow[]) || []) {
      const rawId = typeof raw.id === "string" ? raw.id : String(raw.id || "");
      const linked = drawbacksByPaper.get(rawId) || [];
      const mapped = mapSupabasePaperRow(raw, linked);
      if (mapped) papers.push(mapped);
    }

    const collaborators: StudentProfileRecord[] = [];
    for (const raw of (collabRes.data as RawRow[]) || []) {
      const mapped = mapSupabaseCollaboratorRow(raw);
      if (mapped && mapped.consentGranted) {
        collaborators.push(mapped);
      }
    }

    return {
      status: "live",
      papers,
      collaborators,
    };
  } catch (err) {
    return {
      status: "fallback",
      papers: [],
      collaborators: [],
      reason: err instanceof Error ? err.message : "Network unavailable",
    };
  }
}

/**
 * Persists a paper record and its Limitation -> Proposed Solution rows into Supabase.
 * Returns { synced: boolean } and never throws so demos never break.
 */
export async function savePaperAndDrawbacksToSupabase(
  paper: ResearchPaperRecord
): Promise<{ synced: boolean; reason?: string }> {
  try {
    const paperPayload = serializePaperForSupabase(paper);
    const { error: paperError } = await supabase
      .from("papers")
      .upsert(paperPayload, { onConflict: "id" });

    if (paperError) {
      return { synced: false, reason: paperError.message };
    }

    if (paper.drawbackSolutions && paper.drawbackSolutions.length > 0) {
      const drawbackRows = serializeDrawbacksForSupabase(
        paper.id,
        paper.drawbackSolutions
      );
      const { error: drawbacksError } = await supabase
        .from("drawbacks")
        .upsert(drawbackRows, { onConflict: "id" });

      if (drawbacksError) {
        return { synced: false, reason: drawbacksError.message };
      }
    }

    return { synced: true };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : "Supabase write failed",
    };
  }
}

/**
 * Persists a student collaborator profile into Supabase `collaborators` table.
 * Returns { synced: boolean } and never throws.
 */
export async function saveCollaboratorToSupabase(
  profile: StudentProfileRecord
): Promise<{ synced: boolean; reason?: string }> {
  try {
    const payload = serializeCollaboratorForSupabase(profile);
    const { error } = await supabase
      .from("collaborators")
      .upsert(payload, { onConflict: "id" });

    if (error) {
      return { synced: false, reason: error.message };
    }
    return { synced: true };
  } catch (err) {
    return {
      synced: false,
      reason:
        err instanceof Error ? err.message : "Supabase collaborator write failed",
    };
  }
}
