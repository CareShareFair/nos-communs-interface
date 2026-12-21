import { withContextRequestHeader } from '@/auth/contextRequestHeader'

import type { AssistantAuth } from '../assistant/assistantApi'
import {
  type PlanReport,
  type PlanStep,
  readPlanReport,
  readPlanSteps,
} from '../assistant/conversation/plan'
import { objectOf, textOf } from '../assistant/conversation/readValues'

/**
 * The REST client of the admin's support actions, journal and undo (lot 5,
 * `back/src/Admin/Operation/README.md`). Every shape the server sends is read here and only
 * here, so that a change of contract is a change of this file.
 *
 * Pure: the caller hands over the API URL, the token and `fetch`. Every answer is read like any
 * input the front did not write: unknown values are dropped, text stays text.
 */

export type OperationsAuth = AssistantAuth

/** A step as a caller writes it: the server resolves the names (uuid, slug, name). */
export interface OperationStepInput {
  readonly id: string
  readonly op: string
  readonly input: Readonly<Record<string, unknown>>
}

export interface OperationPlanInput {
  readonly title?: string
  readonly steps: readonly OperationStepInput[]
}

/** `POST /admin/operations/stage`: the plan as `StagedPlan::display()` writes it. */
export interface StagedOperationPlan {
  readonly title: string | null
  readonly steps: readonly PlanStep[]
}

/**
 * The steps to apply, and the fingerprint of each as the staged display the admin saw gave it:
 * the server reports a step whose facts changed since as stale instead of applying it. No
 * fingerprints when nothing was staged (a single step applied at once).
 */
export interface OperationSelection {
  readonly stepIds: readonly string[]
  readonly fingerprints?: Readonly<Record<string, string>>
}

/** A step the server could not resolve (`errors` of the apply answer): skipped as blocked. */
export interface UnresolvedOperationStep {
  readonly id: string
  readonly op: string
  readonly message: string | null
}

/** `POST /admin/operations/apply`: the report, each applied step with its journal line. */
export interface AppliedOperationPlan {
  readonly batchId: string | null
  readonly report: PlanReport
  readonly errors: readonly UnresolvedOperationStep[]
}

export const JOURNAL_ORIGINS = ['manual', 'assistant', 'mcp', 'rule'] as const
export type JournalOrigin = (typeof JOURNAL_ORIGINS)[number]

export interface JournalActor {
  readonly id: string
  readonly name: string
}

export interface JournalTarget {
  readonly type: string
  readonly id: string
  readonly label: string | null
}

export interface JournalEntry {
  readonly id: string
  readonly occurredAt: string
  readonly action: string
  /** One of `JOURNAL_ORIGINS`, or a newer origin shown as is. */
  readonly origin: string
  readonly originRef: string | null
  readonly status: string
  readonly actor: JournalActor | null
  readonly target: JournalTarget | null
  readonly before: Readonly<Record<string, unknown>> | null
  readonly after: Readonly<Record<string, unknown>> | null
  readonly reason: string | null
  readonly error: string | null
  readonly batchId: string | null
  readonly undoable: boolean
  readonly undoableUntil: string | null
  readonly undoOfId: string | null
  readonly undoneById: string | null
}

export interface JournalPage {
  readonly items: readonly JournalEntry[]
  readonly nextCursor: string | null
}

export interface JournalQuery {
  readonly action?: string
  readonly origin?: string
  readonly actor?: string
  readonly targetType?: string
  readonly targetId?: string
  readonly batch?: string
  /** `YYYY-MM-DD`, inclusive. */
  readonly from?: string
  readonly to?: string
  readonly cursor?: string
}

/**
 * What became of one line: `undone`; `skipped` (reasons `undo_of_undo`, `already_undone`,
 * `not_applied`, `no_inverse`, `expired`, `superseded` — a later action changed the record —,
 * `changed` — the record changed since —, or a step's `blocked`); `stale` (`now_blocked`,
 * `changed`), `partial` (undone in Communo, not in Keycloak: retry) or `failed` (`refused`,
 * `error`) as the step of the undo's plan was.
 */
export const UNDO_LINE_STATUSES = [
  'undone',
  'partial',
  'skipped',
  'stale',
  'failed',
] as const
export type UndoLineStatus = (typeof UNDO_LINE_STATUSES)[number]

export interface UndoLine {
  /** The journal line asked to be undone. */
  readonly journalId: string
  readonly action: string | null
  readonly target: JournalTarget | null
  readonly status: UndoLineStatus
  readonly reason: string | null
  readonly message: string | null
  /** The journal line the undo wrote, when the line was undone. */
  readonly undoJournalId: string | null
}

/** `undone` (every line), `partial`, `nothing` (no line could be undone). */
export const UNDO_STATUSES = ['undone', 'partial', 'nothing'] as const
export type UndoStatus = (typeof UNDO_STATUSES)[number]

/** « 28 sur 30 annulées »: `undone` of `total`, and why each other line was not. */
export interface UndoReport {
  readonly status: UndoStatus
  readonly undone: number
  readonly total: number
  /** The batch of the undo itself; null when nothing was undone. */
  readonly batchId: string | null
  readonly lines: readonly UndoLine[]
}

/** The booking a history is about. */
export interface BookingHistoryBooking {
  readonly id: string
  readonly label: string | null
  readonly status: string | null
}

/** One event of a booking's history (`AdminBookingHistoryController`). */
export type BookingHistoryItem =
  | {
      readonly kind: 'created'
      readonly id: string
      readonly occurredAt: string
      readonly actor: JournalActor | null
    }
  | {
      /** A field of the booking that changed (`MaterialBookingAuditEntry`). */
      readonly kind: 'change'
      readonly id: string
      readonly occurredAt: string
      readonly actor: JournalActor | null
      readonly field: string
      readonly from: string | null
      readonly to: string | null
    }
  | {
      /** An admin action on the booking: a journal line. */
      readonly kind: 'admin'
      readonly id: string
      readonly occurredAt: string
      readonly entry: JournalEntry
    }

export interface BookingHistory {
  readonly booking: BookingHistoryBooking | null
  /** The oldest first. */
  readonly items: readonly BookingHistoryItem[]
}

/**
 * A request the server answered with an error: its status, its code (`bad_request`,
 * `invalid_plan`, `not_found`, `undo_of_undo`, `too_many_requests`) and its own words, if any.
 * The server's words are English and technical: the screens say known codes their own way.
 */
export class AdminOperationsError extends Error {
  constructor(
    readonly status: number,
    readonly serverMessage: string | null,
    readonly code: string | null = null,
    /** Seconds to wait before trying again (429). */
    readonly retryAfter: number | null = null
  ) {
    super(serverMessage ?? `HTTP ${status}`)
    this.name = 'AdminOperationsError'
  }

  get forbidden(): boolean {
    return this.status === 401 || this.status === 403
  }

  get tooManyRequests(): boolean {
    return this.status === 429 || this.code === 'too_many_requests'
  }

  get undoOfUndo(): boolean {
    return this.code === 'undo_of_undo'
  }

  get notFound(): boolean {
    return this.status === 404
  }
}

const headersOf = (auth: OperationsAuth, json: boolean) =>
  withContextRequestHeader({
    ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    'accept-language': auth.language,
    Accept: 'application/json',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  })

const bodyOf = async (response: Response): Promise<unknown> =>
  response.json().catch(() => null)

const messageOf = (body: unknown): string | null => {
  const object = objectOf(body)
  return textOf(object?.message) ?? textOf(object?.detail) ?? null
}

/** A call to an admin REST endpoint, its body read as JSON (null when there is none). */
export async function request(
  auth: OperationsAuth,
  path: string,
  init: { method: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown },
  fetchImpl: typeof fetch
): Promise<{ response: Response; body: unknown }> {
  const json = init.body !== undefined
  const response = await fetchImpl(`${auth.apiUrl}${path}`, {
    method: init.method,
    headers: headersOf(auth, json),
    ...(json ? { body: JSON.stringify(init.body) } : {}),
  })
  return { response, body: await bodyOf(response) }
}

const positiveInteger = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null
}

/** Throws the `AdminOperationsError` of an answer that is not ok. */
export const fail = (response: Response, body: unknown): never => {
  const object = objectOf(body)
  throw new AdminOperationsError(
    response.status,
    messageOf(body),
    textOf(object?.code),
    positiveInteger(object?.retryAfter) ??
      positiveInteger(response.headers.get('Retry-After'))
  )
}

const planBody = (plan: OperationPlanInput) => ({
  ...(plan.title ? { title: plan.title } : {}),
  steps: plan.steps.map(({ id, op, input }) => ({ id, op, input })),
})

/** `POST /admin/operations/stage`: dry run of every step, nothing written. */
export async function stageOperations(
  plan: OperationPlanInput,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<StagedOperationPlan> {
  const { response, body } = await request(
    auth,
    '/admin/operations/stage',
    { method: 'POST', body: planBody(plan) },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  const object = objectOf(body)
  return { title: textOf(object?.title), steps: readPlanSteps(object?.steps) }
}

function readUnresolved(raw: unknown): UnresolvedOperationStep[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    const object = objectOf(item)
    const id = textOf(object?.id)
    if (!object || !id) return []
    return [
      {
        id,
        op: textOf(object.op) ?? '',
        message: textOf(objectOf(object.error)?.message),
      },
    ]
  })
}

/** The fingerprints of the selected steps only, as `{stepId: fingerprint}`. */
const fingerprintsOf = ({ stepIds, fingerprints }: OperationSelection) => {
  if (!fingerprints) return null
  const entries = stepIds.flatMap((id) => {
    const fingerprint = fingerprints[id]
    return fingerprint ? [[id, fingerprint] as const] : []
  })
  return entries.length > 0 ? Object.fromEntries(entries) : null
}

/**
 * `POST /admin/operations/apply`: the server stages the plan again and applies the selected
 * steps. `selectedStepIds` is required (sent even empty); `fingerprints`, when the admin saw a
 * staged display, makes the server refuse as stale a step whose record changed since.
 */
export async function applyOperations(
  plan: OperationPlanInput,
  auth: OperationsAuth,
  selection: OperationSelection,
  fetchImpl: typeof fetch = fetch
): Promise<AppliedOperationPlan> {
  const fingerprints = fingerprintsOf(selection)
  const { response, body } = await request(
    auth,
    '/admin/operations/apply',
    {
      method: 'POST',
      body: {
        ...planBody(plan),
        selectedStepIds: [...selection.stepIds],
        ...(fingerprints ? { fingerprints } : {}),
      },
    },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  const object = objectOf(body)
  const report = readPlanReport(body)
  if (!report) return fail(response, body)
  return {
    batchId: textOf(object?.batchId),
    report,
    errors: readUnresolved(object?.errors),
  }
}

const targetOf = (raw: unknown): JournalTarget | null => {
  const target = objectOf(raw)
  const type = textOf(target?.type)
  const id = textOf(target?.id)
  return type && id ? { type, id, label: textOf(target?.label) } : null
}

const oneOf = <T extends string>(
  values: readonly T[],
  value: unknown,
  fallback: T
): T =>
  typeof value === 'string' && (values as readonly string[]).includes(value)
    ? (value as T)
    : fallback

function readUndoLine(raw: unknown): UndoLine | null {
  const line = objectOf(raw)
  const journalId = textOf(line?.journalId)
  if (!line || !journalId) return null
  return {
    journalId,
    action: textOf(line.action),
    target: targetOf(line.target),
    // An unknown status is not claimed undone.
    status: oneOf(UNDO_LINE_STATUSES, line.status, 'failed'),
    reason: textOf(line.reason),
    message: textOf(line.message),
    undoJournalId: textOf(line.undoJournalId),
  }
}

const countOf = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback

/** `{status, undone, total, batchId, lines: [{journalId, action, target, status, …}]}`. */
export function readUndoReport(raw: unknown): UndoReport | null {
  const object = objectOf(raw)
  if (!object || !Array.isArray(object.lines)) return null
  const lines = object.lines.flatMap((item) => {
    const line = readUndoLine(item)
    return line ? [line] : []
  })
  const undone = countOf(
    object.undone,
    lines.filter((line) => line.status === 'undone').length
  )
  const total = countOf(object.total, lines.length)
  return {
    status: oneOf(
      UNDO_STATUSES,
      object.status,
      undone === 0 ? 'nothing' : undone === total ? 'undone' : 'partial'
    ),
    undone,
    total,
    batchId: textOf(object.batchId),
    lines,
  }
}

/** 404 unknown line or batch, 409 `undo_of_undo`, 429: thrown with their code. */
async function undo(
  path: string,
  auth: OperationsAuth,
  fetchImpl: typeof fetch
): Promise<UndoReport> {
  const { response, body } = await request(
    auth,
    path,
    { method: 'POST' },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  const report = readUndoReport(body)
  if (!report) return fail(response, body)
  return report
}

/** `POST /admin/journal/{id}/undo`. */
export const undoJournalLine = (
  id: string,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<UndoReport> =>
  undo(`/admin/journal/${encodeURIComponent(id)}/undo`, auth, fetchImpl)

/** `POST /admin/journal/batches/{batchId}/undo`: every undoable line of the batch. */
export const undoJournalBatch = (
  batchId: string,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<UndoReport> =>
  undo(
    `/admin/journal/batches/${encodeURIComponent(batchId)}/undo`,
    auth,
    fetchImpl
  )

const actorOf = (raw: unknown): JournalActor | null => {
  const actor = objectOf(raw)
  const id = textOf(actor?.id)
  return actor && id ? { id, name: textOf(actor.name) ?? id } : null
}

const recordOf = (raw: unknown): Readonly<Record<string, unknown>> | null =>
  objectOf(raw)

export function readJournalEntry(raw: unknown): JournalEntry | null {
  const item = objectOf(raw)
  const id = textOf(item?.id)
  const occurredAt = textOf(item?.occurredAt)
  if (!item || !id || !occurredAt) return null
  return {
    id,
    occurredAt,
    action: textOf(item.action) ?? '',
    origin: textOf(item.origin) ?? 'manual',
    originRef: textOf(item.originRef),
    status: textOf(item.status) ?? '',
    actor: actorOf(item.actor),
    target: targetOf(item.target),
    before: recordOf(item.before),
    after: recordOf(item.after),
    reason: textOf(item.reason),
    error: textOf(item.error),
    batchId: textOf(item.batchId),
    undoable: item.undoable === true,
    undoableUntil: textOf(item.undoableUntil),
    undoOfId: textOf(item.undoOfId),
    undoneById: textOf(item.undoneById),
  }
}

/** The query string of a journal request: empty values left out. */
export function journalSearch(query: JournalQuery): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query))
    if (typeof value === 'string' && value.trim() !== '')
      params.set(key, value.trim())
  const search = params.toString()
  return search ? `?${search}` : ''
}

/** `GET /admin/journal`: 50 lines a page, newest first; `nextCursor` null on the last page. */
export async function fetchJournal(
  query: JournalQuery,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<JournalPage> {
  const { response, body } = await request(
    auth,
    `/admin/journal${journalSearch(query)}`,
    { method: 'GET' },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  const object = objectOf(body)
  const items = Array.isArray(object?.items) ? object.items : []
  return {
    items: items.flatMap((item) => {
      const entry = readJournalEntry(item)
      return entry ? [entry] : []
    }),
    nextCursor: textOf(object?.nextCursor),
  }
}

/** One item of a booking's history; null for a kind the front does not know. */
export function readBookingHistoryItem(
  raw: unknown
): BookingHistoryItem | null {
  const item = objectOf(raw)
  const id = textOf(item?.id)
  const occurredAt = textOf(item?.occurredAt)
  if (!item || !id || !occurredAt) return null
  switch (item.kind) {
    case 'created':
      return { kind: 'created', id, occurredAt, actor: actorOf(item.actor) }
    case 'change': {
      const field = textOf(item.field)
      if (!field) return null
      return {
        kind: 'change',
        id,
        occurredAt,
        actor: actorOf(item.actor),
        field,
        from: textOf(item.from),
        to: textOf(item.to),
      }
    }
    case 'admin': {
      const entry = readJournalEntry(item)
      return entry ? { kind: 'admin', id, occurredAt, entry } : null
    }
    default:
      return null
  }
}

/** `{booking: {id, label, status}, items}`: the booking's creation, changes and admin actions. */
export function readBookingHistory(raw: unknown): BookingHistory {
  const object = objectOf(raw)
  const booking = objectOf(object?.booking)
  const bookingId = textOf(booking?.id)
  const items = Array.isArray(object?.items) ? object.items : []
  return {
    booking: bookingId
      ? {
          id: bookingId,
          label: textOf(booking?.label),
          status: textOf(booking?.status),
        }
      : null,
    items: items.flatMap((item) => {
      const read = readBookingHistoryItem(item)
      return read ? [read] : []
    }),
  }
}

/** `GET /admin/bookings/{id}/history`: the oldest first; 404 for an unknown booking. */
export async function fetchBookingHistory(
  bookingId: string,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<BookingHistory> {
  const { response, body } = await request(
    auth,
    `/admin/bookings/${encodeURIComponent(bookingId)}/history`,
    { method: 'GET' },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  return readBookingHistory(body)
}
