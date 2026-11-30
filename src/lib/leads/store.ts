import "server-only";

import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { LeadStatus } from "./schema";
import type { LeadInput, LeadRow } from "./types";

export class LeadStorageError extends Error {}

export async function createLead(input: LeadInput): Promise<string> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new LeadStorageError("Quote storage is not configured.");
  }

  const { data, error } = await supabase
    .from("leads")
    .insert({
      name: input.name,
      email: input.email,
      phone: input.phone,
      county: input.county,
      answers: input.answers,
      plan: input.plan,
      config_version: input.configVersion,
      consent: true,
      consent_text: input.consentText,
      source: input.source ?? "result",
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new LeadStorageError(error?.message ?? "Lead could not be stored.");
  }

  return String(data.id);
}

export async function listLeads(limit = 100): Promise<LeadRow[]> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new LeadStorageError("Quote storage is not configured.");
  }

  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new LeadStorageError(error.message);
  }

  return (data ?? []) as LeadRow[];
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus,
): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new LeadStorageError("Quote storage is not configured.");
  }

  const update: { status: LeadStatus; contacted_at?: string } = { status };
  if (status === "contacted") {
    update.contacted_at = new Date().toISOString();
  }

  const { error } = await supabase.from("leads").update(update).eq("id", id);

  if (error) {
    throw new LeadStorageError(error.message);
  }
}
