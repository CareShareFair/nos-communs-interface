/**
 * Readers for what the assistant's endpoints send: every value is checked, anything unexpected
 * is dropped, text stays text.
 */

export interface LabelledValue {
  readonly label: string
  readonly value: string
}

export const objectOf = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

export const textOf = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== ''
    ? value
    : typeof value === 'number' && Number.isFinite(value)
      ? String(value)
      : null

export const stringsOf = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        const text = textOf(item)
        return text ? [text] : []
      })
    : []

/** `[{label, value}]`, a pair without a label or a value dropped. */
export function readFields(value: unknown): LabelledValue[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const field = objectOf(item)
    const label = textOf(field?.label)
    const fieldValue = textOf(field?.value)
    return label && fieldValue ? [{ label, value: fieldValue }] : []
  })
}
