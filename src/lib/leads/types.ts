import type { Answers } from "@/lib/questionnaire/schema";
import type { County } from "./counties";
import type { LeadPlanSnapshot } from "./snapshot";
import type { LeadStatus } from "./schema";

export type LeadInput = {
  name: string;
  email: string;
  phone: string | null;
  county: County;
  answers: Answers;
  plan: LeadPlanSnapshot;
  configVersion: string;
  consentText: string;
  source?: string;
};

export type LeadRow = {
  id: string;
  created_at: string;
  updated_at: string;
  status: LeadStatus;
  name: string;
  email: string;
  phone: string | null;
  county: County;
  answers: unknown;
  plan: LeadPlanSnapshot;
  config_version: string;
  consent: boolean;
  consent_text: string;
  consent_at: string;
  source: string;
  notes: string | null;
  contacted_at: string | null;
};
