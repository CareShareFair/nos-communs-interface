export interface ParsedPasteResult {
  items: string[]
  splitReason: 'newline' | 'comma' | null
  raw: string
}

/**
 * Parses pasted or submitted text into multiple items when separated by newlines or commas:
 * - Newlines take precedence (a multi-line list where an item contains a comma stays intact per line).
 * - Commas split into multiple items and flag `splitReason: 'comma'` so the UI can show an Undo toast.
 */
export const parsePastedList = (raw: string): ParsedPasteResult => {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { items: [], splitReason: null, raw }
  }

  if (/[\r\n]/.test(trimmed)) {
    const lines = trimmed
      .split(/\r?\n+/)
      .map((line) => line.replace(/^[\s•\-*]+/, '').trim())
      .filter(Boolean)
    if (lines.length > 1) {
      return { items: lines, splitReason: 'newline', raw: trimmed }
    }
    return { items: lines, splitReason: null, raw: trimmed }
  }

  if (trimmed.includes(',')) {
    const parts = trimmed
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    if (parts.length > 1) {
      return { items: parts, splitReason: 'comma', raw: trimmed }
    }
    return { items: parts, splitReason: null, raw: trimmed }
  }

  return { items: [trimmed], splitReason: null, raw: trimmed }
}

