"use server";

import { redirect } from "next/navigation";
import { saveEntry, type EntryKind } from "@/lib/verify/workbench";

const KINDS: readonly EntryKind[] = ["grant", "eligibility", "cost", "ber"];

function back(status: string, entry: string, message?: string) {
  const query = new URLSearchParams({ status, entry });
  if (message) query.set("message", message);
  redirect(`/verify?${query.toString()}`);
}

export async function saveConfigEntry(formData: FormData): Promise<void> {
  // The workbench writes into the repository, so it must never run anywhere
  // but a local development server.
  if (process.env.NODE_ENV !== "development") {
    throw new Error("The config workbench only runs in development.");
  }

  const kind = String(formData.get("kind") ?? "");
  const id = String(formData.get("id") ?? "");
  const quote = String(formData.get("quote") ?? "").trim();
  const entry = `${kind}:${id}`;

  if (!KINDS.includes(kind as EntryKind) || !id) {
    back("error", entry, "Unknown entry");
  }

  if (!quote) {
    back("quote", entry);
  }

  try {
    await saveEntry(kind as EntryKind, id, formData, quote);
  } catch (error) {
    back(
      "error",
      entry,
      error instanceof Error ? error.message : "Could not save",
    );
  }

  back("saved", entry);
}
