import type { BeforeSendEvent } from "@vercel/analytics";

/**
 * Share links keep answers in the URL fragment. Vercel builds a page-view URL
 * from location.href, so the fragment must be removed before an event leaves
 * the browser.
 */
export function stripUrlFragment(event: BeforeSendEvent): BeforeSendEvent {
  const fragment = event.url.indexOf("#");
  if (fragment === -1) return event;

  return { ...event, url: event.url.slice(0, fragment) };
}
