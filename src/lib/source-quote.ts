/**
 * Every number in a source quote, with thousands separators removed.
 *
 * The source watch compares these tokens with the live page text. It is a
 * figure check, not a prose diff: a quote may join exact phrases with an
 * ellipsis, but every number in it still has to appear on the source.
 */
export function numberTokens(text: string): Set<string> {
  const cleaned = text.replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1");
  return new Set(cleaned.match(/\d+(?:\.\d+)?/g) ?? []);
}

/** Numbers in the quote that the live source does not contain. */
export function missingNumbers(text: string, quote: string): string[] {
  const live = numberTokens(text);
  return [...numberTokens(quote)].filter((token) => !live.has(token));
}
