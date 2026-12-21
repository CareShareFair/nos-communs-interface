import type { ListFilter, ListSpec } from './listSpec'

/**
 * One clause and the sort keys as the URL writes them — `back/src/Admin/List/README.md`,
 * "URL codec": `f=field.op.v1,v2`, split on the first two dots; `sort=-a,b`.
 */

/** Inside a value `\` is written `\\` and `,` is written `\,`; dots stay as they are. */
export function escapeClauseValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,')
}

/** `field.op` for an operator without values, `field.op.v1,v2` otherwise. */
export function encodeClause(filter: ListFilter): string {
  const head = `${filter.field}.${filter.op}`
  return filter.values.length === 0
    ? head
    : `${head}.${filter.values.map(escapeClauseValue).join(',')}`
}

/** A clause as written, before anything checks its vocabulary. */
export interface RawClause {
  readonly field: string
  readonly op: string
  readonly values: string[]
}

/**
 * Splits the values of a clause on the commas that are not escaped. `null` when an escape is
 * neither `\\` nor `\,` — a link cut in the middle of one, or written by hand.
 */
function splitValues(written: string): string[] | null {
  const values: string[] = []
  let current = ''
  for (let index = 0; index < written.length; index++) {
    const char = written[index]
    if (char === '\\') {
      const next = written[index + 1]
      if (next !== '\\' && next !== ',') return null
      current += next
      index++
    } else if (char === ',') {
      values.push(current)
      current = ''
    } else {
      current += char
    }
  }
  values.push(current)
  return values
}

/**
 * Reads one `f` parameter. Split on the first two dots only, so that a value may hold dots
 * (an e-mail). Whether the field and operator exist is not checked here.
 */
export function decodeClause(raw: string): RawClause | null {
  const firstDot = raw.indexOf('.')
  if (firstDot < 0) return null
  const secondDot = raw.indexOf('.', firstDot + 1)
  const field = raw.slice(0, firstDot)
  const op = raw.slice(firstDot + 1, secondDot < 0 ? undefined : secondDot)
  if (secondDot < 0) return { field, op, values: [] }

  const values = splitValues(raw.slice(secondDot + 1))
  return values === null ? null : { field, op, values }
}

/** `-createdAt,lastname`: fields joined by `,`, a leading `-` meaning descending. */
export function encodeSort(sort: ListSpec['sort']): string | null {
  if (sort.length === 0) return null
  return sort
    .map(({ field, dir }) => (dir === 'desc' ? `-${field}` : field))
    .join(',')
}

export const readSort = (written: string) =>
  written
    .split(',')
    .map((part) =>
      part.startsWith('-')
        ? { field: part.slice(1), dir: 'desc' }
        : { field: part, dir: 'asc' }
    )
