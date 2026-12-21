import type { TFunction } from 'i18next'

import type { ListExportFailure } from './listExport'

const E = 'admin:list.export'

/** « 2 min », « 45 s »: how long to wait before the next export. */
function delayOf(seconds: number, t: TFunction): string {
  if (seconds < 60) return t(`${E}.seconds`, { count: seconds })
  return t(`${E}.minutes`, { count: Math.ceil(seconds / 60) })
}

/** What the viewer reads when an export does not run. */
export function exportFailureMessage(
  failure: ListExportFailure,
  t: TFunction
): string {
  switch (failure.kind) {
    case 'incomplete':
      return t(`${E}.incomplete`, { count: failure.count })
    case 'rate_limited':
      return failure.retryAfter === null
        ? t(`${E}.rateLimitedLater`)
        : t(`${E}.rateLimited`, { delay: delayOf(failure.retryAfter, t) })
    case 'invalid':
      return failure.violations.length === 0
        ? t(`${E}.invalidUnknown`)
        : t(`${E}.invalid`, {
            count: failure.violations.length,
            details: failure.violations
              .slice(0, 3)
              .map(({ path, code }) => `${path} (${code})`)
              .join(', '),
          })
    case 'unauthenticated':
      return t(`${E}.unauthenticated`)
    case 'forbidden':
      return t(`${E}.forbidden`)
    case 'not_found':
      return t(`${E}.notFound`)
    case 'failed':
      return t(`${E}.failed`)
  }
}
