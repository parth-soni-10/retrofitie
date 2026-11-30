import { draftAnswersSchema, type DraftAnswers } from "./questionnaire/schema";

/**
 * Share links.
 *
 * The answers travel in the URL fragment, which a browser never sends to the
 * server. Nothing is stored, nothing is identified, and a link can be opened
 * on any device. The schema is the same one the wizard validates against, so a
 * hand-edited link cannot inject an answer the app does not understand.
 */

const PREFIX = "v1.";

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): string | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded + "=".repeat((4 - (value.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeAnswers(answers: DraftAnswers): string {
  return PREFIX + toBase64Url(JSON.stringify(answers));
}

export function decodeAnswers(value: string | null | undefined): DraftAnswers | null {
  if (!value || !value.startsWith(PREFIX)) return null;

  const json = fromBase64Url(value.slice(PREFIX.length));
  if (!json) return null;

  try {
    const parsed = draftAnswersSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The part after "#" for a result link. */
export function shareHash(answers: DraftAnswers): string {
  return `plan=${encodeAnswers(answers)}`;
}

export function readShareHash(hash: string): DraftAnswers | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return decodeAnswers(params.get("plan"));
}
