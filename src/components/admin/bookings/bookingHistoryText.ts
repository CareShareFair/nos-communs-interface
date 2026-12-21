import type { i18n as I18n, TFunction } from 'i18next'

import {
  type BookingHistoryItem,
  JOURNAL_ORIGINS,
  type JournalEntry,
} from '../operations/adminOperationsApi'
import { formatParisDateTime } from './adminBookingListRow'

const T = 'admin:operations.history'

/** An ISO 8601 moment, as the audit trail writes dates (`DateTimeInterface::ATOM`). */
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

/** A changed field's name: its label where the front has one, the server's key otherwise. */
export function historyFieldLabel(
  field: string,
  t: TFunction,
  i18n: Pick<I18n, 'exists'>
): string {
  const key = `${T}.fields.${field}`
  return i18n.exists(key) ? t(key) : field
}

/** A value of a changed field: a status by its label, a moment in Paris time, else as is. */
export function historyValue(
  field: string,
  value: string | null,
  t: TFunction,
  i18n: Pick<I18n, 'exists'>
): string {
  if (value === null || value === '') return '—'
  if (field === 'status') {
    const key = `admin:list.bookings.statuses.${value}`
    return i18n.exists(key) ? t(key) : value
  }
  if (MOMENT.test(value)) return formatParisDateTime(value)
  return value
}

/**
 * What an item of a booking's history says, in one line of plain text: a field's change by its
 * label (its actor apart), an admin action as a sentence naming its actor and origin.
 */
export function historyItemText(
  item: BookingHistoryItem,
  t: TFunction,
  i18n: Pick<I18n, 'exists'>
): { title: string; detail: string | null } {
  switch (item.kind) {
    case 'created':
      return { title: t(`${T}.created`), detail: null }
    case 'change':
      return {
        title: historyFieldLabel(item.field, t, i18n),
        detail: `${historyValue(item.field, item.from, t, i18n)} → ${historyValue(item.field, item.to, t, i18n)}`,
      }
    case 'admin':
      return {
        title: adminSentence(item.entry, t, i18n),
        detail: item.entry.error ?? adminDetail(item.entry, t),
      }
  }
}

/** « manuel », « assistant », « MCP » or « règle »; a newer origin as the server names it. */
function originLabel(origin: string, t: TFunction): string {
  return (JOURNAL_ORIGINS as readonly string[]).includes(origin)
    ? t(`admin:journal.origins.${origin}`)
    : origin
}

/**
 * An admin action as a sentence: what was done, by whom and how, e.g. « Propriétaire relancé
 * par Leny Bernard (manuel) ». An action the front does not know is named by its key.
 */
export function adminSentence(
  entry: JournalEntry,
  t: TFunction,
  i18n: Pick<I18n, 'exists'>
): string {
  const key = `${T}.actions.${entry.action}`
  const action = i18n.exists(key) ? t(key) : entry.action
  const origin = originLabel(entry.origin, t)
  return entry.actor
    ? t(`${T}.adminLine`, { action, actor: entry.actor.name, origin })
    : t(`${T}.adminLineNoActor`, { action, origin })
}

/** What the sentence leaves out and the admin needs: an owner reminder that posted no message. */
function adminDetail(entry: JournalEntry, t: TFunction): string | null {
  if (
    entry.action === 'booking.remind_owner' &&
    entry.after?.discussion === false
  )
    return t(`${T}.details.noDiscussion`)
  return null
}
