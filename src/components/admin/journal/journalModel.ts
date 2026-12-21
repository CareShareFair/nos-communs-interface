import { refHref } from '../assistant/conversation/answerSegments'
import type { ListEntity } from '../list/core/listSpec'
import type {
  JournalEntry,
  JournalQuery,
} from '../operations/adminOperationsApi'
import { SUPPORT_OPERATIONS } from '../operations/operationPlans'

/**
 * Pure rules of the journal page: its filters as URL parameters, the lines of one batch shown
 * together, what can be undone, and the link to the record a line targets.
 */

/** The filters the page writes in its URL; the others the API reads come from links. */
export const JOURNAL_FILTER_KEYS = [
  'action',
  'origin',
  'actor',
  'from',
  'to',
  'targetType',
  'targetId',
  'batch',
] as const
export type JournalFilterKey = (typeof JOURNAL_FILTER_KEYS)[number]
export type JournalFilters = Partial<Record<JournalFilterKey, string>>

/** The actions offered by the « Action » filter: the support actions, then the creations. */
export const JOURNAL_ACTIONS: readonly string[] = [
  ...SUPPORT_OPERATIONS,
  'material.create',
  'community.create',
  'member.add',
  'booking.create',
  'network.create',
  'network.configure',
]

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** The filters of a URL: unknown keys, empty values and malformed dates dropped. */
export function filtersOf(params: URLSearchParams): JournalFilters {
  const filters: JournalFilters = {}
  for (const key of JOURNAL_FILTER_KEYS) {
    const value = params.get(key)?.trim()
    if (!value) continue
    if ((key === 'from' || key === 'to') && !DATE.test(value)) continue
    filters[key] = value
  }
  return filters
}

/** The URL parameters of filters, the other parameters of `current` kept. */
export function withFilters(
  current: URLSearchParams,
  filters: JournalFilters
): URLSearchParams {
  const next = new URLSearchParams(current)
  for (const key of JOURNAL_FILTER_KEYS) {
    const value = filters[key]?.trim()
    if (value) next.set(key, value)
    else next.delete(key)
  }
  return next
}

export const queryOf = (
  filters: JournalFilters,
  cursor?: string | null
): JournalQuery => ({ ...filters, ...(cursor ? { cursor } : {}) })

export const hasFilters = (filters: JournalFilters): boolean =>
  JOURNAL_FILTER_KEYS.some((key) => !!filters[key])

/** The lines of one batch, or a line on its own. */
export interface JournalGroup {
  readonly key: string
  readonly batchId: string | null
  readonly entries: readonly JournalEntry[]
}

/**
 * The lines as shown: those of one batch together, at the place of the batch's newest line
 * (the lines come newest first); a line without a batch stands alone. Lines of a batch loaded on
 * a later page join their batch.
 */
export function groupEntries(entries: readonly JournalEntry[]): JournalGroup[] {
  const groups: {
    key: string
    batchId: string | null
    entries: JournalEntry[]
  }[] = []
  const byBatch = new Map<string, JournalEntry[]>()
  const seen = new Set<string>()
  for (const entry of entries) {
    if (seen.has(entry.id)) continue
    seen.add(entry.id)
    const batch = entry.batchId
    const existing = batch ? byBatch.get(batch) : undefined
    if (existing) {
      existing.push(entry)
      continue
    }
    const list = [entry]
    if (batch) byBatch.set(batch, list)
    groups.push({
      key: batch ? `batch:${batch}` : `line:${entry.id}`,
      batchId: batch,
      entries: list,
    })
  }
  return groups
}

export const undoableCount = (group: JournalGroup): number =>
  group.entries.filter((entry) => entry.undoable).length

/** « Annuler le lot » is offered for a batch of several lines, one of them at least undoable. */
export const canUndoBatch = (group: JournalGroup): boolean =>
  !!group.batchId && group.entries.length > 1 && undoableCount(group) > 0

const TARGET_ENTITIES: Record<string, ListEntity> = {
  user: 'user',
  material: 'material',
  booking: 'booking',
  community: 'community',
  network: 'network',
}

/** The admin list previewing the target, or null for a record without a list (a membership). */
export function targetHref(entry: JournalEntry): string | null {
  const entity = entry.target ? TARGET_ENTITIES[entry.target.type] : undefined
  return entity && entry.target ? refHref(entity, entry.target.id) : null
}

const shown = (value: unknown): string =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value)

/** « status : enabled → disabled », one per value the line changed (plain text). */
export function changesOf(entry: JournalEntry): string[] {
  const before = entry.before ?? {}
  const after = entry.after ?? {}
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
  return keys.flatMap((key) => {
    const from = shown(before[key])
    const to = shown(after[key])
    return from === to ? [] : [`${key} : ${from} → ${to}`]
  })
}
