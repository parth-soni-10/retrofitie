import { z } from "zod";
import { draftAnswersSchema } from "./schema";

/**
 * Draft persistence.
 *
 * Every call is wrapped: localStorage throws on access in some private modes
 * and on write when the quota is full. A failure here must never stop someone
 * filling in the questionnaire, so the wizard treats storage as optional.
 */

const KEY = "retrofitie.questionnaire.v1";

const savedDraftSchema = z.object({
  version: z.literal(1),
  answers: draftAnswersSchema,
  step: z.number().int().min(0),
  savedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T/, "Must be an ISO timestamp"),
});

export type SavedDraft = z.infer<typeof savedDraftSchema>;

/** localStorage, or null when it is unavailable for any reason. */
function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDraft(): SavedDraft | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(KEY);
    if (!raw) return null;

    const parsed = savedDraftSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      // Written by an older version of the app, or edited by hand. Discard it
      // rather than resume from answers the current schema cannot describe.
      storage.removeItem(KEY);
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

export function saveDraft(draft: SavedDraft): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Quota full or private mode. Losing a draft is not worth an error dialog.
  }
}

export function clearDraft(): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(KEY);
  } catch {
    // Nothing to recover from.
  }
}
