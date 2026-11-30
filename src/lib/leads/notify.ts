import "server-only";

import { Resend } from "resend";
import { SITE } from "@/lib/site";
import { leadEmailSubject, leadEmailText } from "./email-text";
import type { LeadInput } from "./types";

export type NotificationResult = "sent" | "skipped" | "failed";

function firstConfigured(values: Array<string | undefined>): string | null {
  return values.map((value) => value?.trim()).find(Boolean) ?? null;
}

export async function notifyNewLead(
  lead: LeadInput,
): Promise<NotificationResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.LEAD_FROM_EMAIL?.trim();
  const to = firstConfigured([
    process.env.LEAD_NOTIFICATION_EMAIL,
    process.env.ADMIN_EMAIL,
  ]);

  if (!apiKey || !from || !to) return "skipped";

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: lead.email,
      subject: leadEmailSubject(lead),
      text: `${leadEmailText(lead)}\n\nInbox: ${SITE.url}/admin`,
    });

    if (error) {
      console.error("Lead notification failed", error.name);
      return "failed";
    }

    return "sent";
  } catch (error) {
    console.error(
      "Lead notification failed",
      error instanceof Error ? error.name : "unknown",
    );
    return "failed";
  }
}
