"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { LEAD_STATUSES } from "@/lib/leads/schema";
import { updateLeadStatus as updateStoredLeadStatus } from "@/lib/leads/store";
import { getAdminSession, getSupabaseServerClient } from "@/lib/supabase/server";

const updateSchema = z.object({
  id: z
    .string()
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      "Invalid lead id.",
    ),
  status: z.enum(LEAD_STATUSES),
});

export async function updateLeadStatus(formData: FormData): Promise<void> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const parsed = updateSchema.safeParse({
    id: formData.get("id") ?? "",
    status: formData.get("status") ?? "",
  });

  if (!parsed.success) {
    redirect("/admin?error=update");
  }

  try {
    await updateStoredLeadStatus(parsed.data.id, parsed.data.status);
  } catch {
    redirect("/admin?error=update");
  }

  revalidatePath("/admin");
}

export async function signOutAdmin(): Promise<void> {
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }

  redirect("/admin/login");
}
