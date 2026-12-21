/**
 * Tiny JSON tokenizer for syntax-highlighted display. Deliberately not a parser: it walks
 * pretty-printed JSON (what the inspector shows) and tags spans for coloring. Anything it
 * does not recognize (a truncated HTML error body, for instance) falls through as plain
 * text, so feeding it non-JSON degrades gracefully instead of breaking.
 *
 * Written in-house rather than pulling a syntax-highlighting library: JSON is the only
 * language these screens display, and the smallest capable library costs hundreds of kB.
 */

export type JsonTokenType = 'key' | 'string' | 'number' | 'literal' | 'plain'

export type JsonToken = { type: JsonTokenType; text: string }

const TOKEN_PATTERN =
  /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|(\btrue\b|\bfalse\b|\bnull\b)/g

export function tokenizeJson(source: string): JsonToken[] {
  const tokens: JsonToken[] = []
  let lastIndex = 0

  for (const match of source.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0
    if (index > lastIndex) {
      tokens.push({ type: 'plain', text: source.slice(lastIndex, index) })
    }

    const [, string, colon, number, literal] = match
    if (string !== undefined) {
      // A string directly followed by a colon is an object key.
      tokens.push({ type: colon ? 'key' : 'string', text: string })
      if (colon) tokens.push({ type: 'plain', text: colon })
    } else if (number !== undefined) {
      tokens.push({ type: 'number', text: number })
    } else if (literal !== undefined) {
      tokens.push({ type: 'literal', text: literal })
    }

    lastIndex = index + match[0].length
  }

  if (lastIndex < source.length) {
    tokens.push({ type: 'plain', text: source.slice(lastIndex) })
  }

  return tokens
}

/** Whether a body is worth highlighting as JSON (vs. showing as plain text). */
export function looksLikeJson(source: string): boolean {
  const trimmed = source.trim()
  return trimmed.startsWith('{') || trimmed.startsWith('[')
}
