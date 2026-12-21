import type { TFunction } from 'i18next'

import { AdminOperationsError } from './adminOperationsApi'

const T = 'admin:operations.errors'

/**
 * The sentence for a request of the admin operations that failed, for the codes the screens
 * name themselves (429, 409 `undo_of_undo`, 404, 403); null otherwise, so that the caller says
 * it its own way. The server's words (English, technical) are never shown.
 */
export function operationsErrorText(
  error: unknown,
  t: TFunction
): string | null {
  if (!(error instanceof AdminOperationsError)) return null
  if (error.tooManyRequests)
    return error.retryAfter
      ? t(`${T}.tooManyRequests`, {
          minutes: Math.max(1, Math.ceil(error.retryAfter / 60)),
        })
      : t(`${T}.tooManyRequestsLater`)
  if (error.undoOfUndo) return t(`${T}.undoOfUndo`)
  if (error.notFound) return t(`${T}.notFound`)
  if (error.forbidden) return t(`${T}.forbidden`)
  return null
}
