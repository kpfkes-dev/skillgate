/**
 * Deterministic, dependency-free BPE-approximating token counter.
 * Counts subword-like chunks (alphanumeric runs split every ~4 chars, Cyrillic chunks ~2.5 chars,
 * punctuation/whitespace tokens) so baseline vs routed comparisons remain consistent without external downloads.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;

  let tokens = 0;
  // Split into ASCII word runs, Cyrillic/Unicode word runs, numbers, and punctuation/whitespace.
  const chunks = text.match(/[A-Za-z0-9_]+|[\u0400-\u04FF]+|[^\sA-Za-z0-9_\u0400-\u04FF]+|\s+/g);
  if (!chunks) return 0;

  for (const chunk of chunks) {
    if (/^\s+$/.test(chunk)) {
      // Short whitespace usually merges into adjacent BPE tokens; newlines add ~1 token per 2 breaks.
      const newlines = (chunk.match(/\n/g) ?? []).length;
      if (newlines > 0) tokens += Math.ceil(newlines * 0.5);
      continue;
    }

    if (/^[A-Za-z0-9_]+$/.test(chunk)) {
      tokens += Math.max(1, Math.ceil(chunk.length / 4));
    } else if (/^[\u0400-\u04FF]+$/.test(chunk)) {
      // Cyrillic words tokenize more densely in standard BPE (~2.2-2.5 chars/token).
      tokens += Math.max(1, Math.ceil(chunk.length / 2.3));
    } else {
      tokens += Math.max(1, Math.ceil(chunk.length / 2));
    }
  }

  return tokens;
}

export const STATIC_GATEWAY_OVERHEAD_TOKENS = 380;
