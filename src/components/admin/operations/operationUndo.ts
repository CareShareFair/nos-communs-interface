import type { TFunction } from 'i18next'

import {
  type OperationsAuth,
  undoJournalBatch,
  undoJournalLine,
  type UndoLine,
  type UndoReport,
} from './adminOperationsApi'
import { mergeUndoReports, type UndoTarget } from './operationPlans'

export interface UndoOutcome {
  /** Every line asked, merged; null when no request got an answer. */
  readonly report: UndoReport | null
  /** Requests that got no report (refused as a whole, or did not go out). */
  readonly failures: number
  /** The first failure, if any (an `AdminOperationsError` when the server answered). */
  readonly error: unknown
}

/**
 * Undoes an application: each batch, or each line when no batch was named, one request after
 * the other. A request that fails does not stop the others: what could be undone is.
 */
export async function runUndo(
  target: UndoTarget,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<UndoOutcome> {
  const reports: UndoReport[] = []
  let failures = 0
  let error: unknown = null
  const calls = [
    ...target.batchIds.map((id) => () => undoJournalBatch(id, auth, fetchImpl)),
    ...target.journalIds.map(
      (id) => () => undoJournalLine(id, auth, fetchImpl)
    ),
  ]
  for (const call of calls) {
    try {
      reports.push(await call())
    } catch (caught) {
      failures++
      error ??= caught
    }
  }
  return {
    report: reports.length > 0 ? mergeUndoReports(reports) : null,
    failures,
    error,
  }
}

const T = 'admin:operations'

/**
 * Why a line was not undone: the server's words when it sent some, else the label of its
 * reason (`expired`, `no_inverse`…, or the step's `changed`, `refused`…), else of its status.
 */
export function undoLineText(line: UndoLine, t: TFunction): string {
  if (line.message) return line.message
  const unknown = t(`${T}.reasons.unknown`)
  if (line.reason)
    return t(`${T}.undoReasons.${line.reason}`, {
      defaultValue: t(`${T}.reasons.${line.reason}`, {
        defaultValue: t(`${T}.reasons.${line.status}`, {
          defaultValue: unknown,
        }),
      }),
    })
  return t(`${T}.reasons.${line.status}`, { defaultValue: unknown })
}

/** The distinct reasons of the lines not undone, the most frequent first (at most `max`). */
export function undoReasons(
  report: UndoReport,
  t: TFunction,
  max = 3
): string[] {
  const counts = new Map<string, number>()
  for (const line of report.lines)
    if (line.status !== 'undone') {
      const text = undoLineText(line, t)
      counts.set(text, (counts.get(text) ?? 0) + 1)
    }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([text]) => text)
}
