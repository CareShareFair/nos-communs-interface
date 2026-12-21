import i18next from 'i18next'
import { describe, expect, it } from 'vitest'

import adminEn from '@/translations/en/admin.json'
import adminFr from '@/translations/fr/admin.json'

import { stepOutcomeText } from '../../assistant/conversation/PlanStepRow'
import { historyItemText } from '../../bookings/bookingHistoryText'
import {
  AdminOperationsError,
  type JournalEntry,
  type UndoLine,
} from '../adminOperationsApi'
import type { RowOutcome } from '../operationPlans'
import { outcomeText } from '../OperationRows'
import { operationsErrorText } from '../operationsErrors'
import { undoLineText, undoReasons } from '../operationUndo'

const i18n = i18next.createInstance()
void i18n.init({
  lng: 'fr',
  ns: ['admin'],
  resources: { fr: { admin: adminFr } },
  initAsync: false,
  showSupportNotice: false,
  interpolation: { escapeValue: false },
})
const t = i18n.t.bind(i18n)

const line = (overrides: Partial<UndoLine>): UndoLine => ({
  journalId: '1',
  action: 'user.disable',
  target: null,
  status: 'skipped',
  reason: null,
  message: null,
  undoJournalId: null,
  ...overrides,
})

const journalEntry = (overrides: Partial<JournalEntry>): JournalEntry => ({
  id: 'j',
  occurredAt: '2026-12-01',
  action: 'booking.remind_owner',
  origin: 'manual',
  originRef: null,
  status: 'applied',
  actor: null,
  target: null,
  before: null,
  after: null,
  reason: null,
  error: null,
  batchId: null,
  undoable: false,
  undoableUntil: null,
  undoOfId: null,
  undoneById: null,
  ...overrides,
})

describe('operationsErrorText', () => {
  it('says a 429 with its delay in minutes, or without one', () => {
    expect(
      operationsErrorText(
        new AdminOperationsError(429, 'x', 'too_many_requests', 90),
        t
      )
    ).toBe('Trop de demandes en peu de temps : réessayez dans 2 min.')
    expect(
      operationsErrorText(new AdminOperationsError(429, null), t)
    ).toContain('quelques minutes')
  })

  it('says a 409 undo_of_undo and leaves other errors to the caller', () => {
    expect(
      operationsErrorText(
        new AdminOperationsError(409, 'An undo…', 'undo_of_undo'),
        t
      )
    ).toBe('Cette ligne est déjà une annulation : elle ne s’annule pas.')
    expect(
      operationsErrorText(
        new AdminOperationsError(400, 'Bad', 'bad_request'),
        t
      )
    ).toBeNull()
    expect(operationsErrorText(new Error('network'), t)).toBeNull()
  })
})

describe('undo texts', () => {
  it('names each reason, the server words first', () => {
    expect(undoLineText(line({ reason: 'expired' }), t)).toBe(
      'délai d’annulation dépassé'
    )
    expect(undoLineText(line({ status: 'stale', reason: 'changed' }), t)).toBe(
      'la fiche a changé depuis cette action'
    )
    expect(undoLineText(line({ reason: 'changed' }), t)).toBe(
      'la fiche a changé depuis cette action'
    )
    expect(undoLineText(line({ reason: 'superseded' }), t)).toBe(
      'une action plus récente a modifié cette fiche'
    )
    expect(undoLineText(line({ status: 'partial' }), t)).toBe(
      'appliqué dans Communo, mais Keycloak n’a pas pu être mis à jour : réessayez'
    )
    expect(undoLineText(line({ status: 'failed', reason: 'refused' }), t)).toBe(
      'refusé par une règle'
    )
    expect(undoLineText(line({ status: 'failed' }), t)).toBe('échec')
    expect(
      undoLineText(line({ reason: 'expired', message: 'Hors délai.' }), t)
    ).toBe('Hors délai.')
  })

  it('lists the distinct reasons of the lines not undone, the most frequent first', () => {
    expect(
      undoReasons(
        {
          status: 'partial',
          undone: 1,
          total: 4,
          batchId: 'b',
          lines: [
            line({ status: 'undone' }),
            line({ reason: 'no_inverse' }),
            line({ status: 'stale', reason: 'changed' }),
            line({ status: 'stale', reason: 'changed' }),
          ],
        },
        t
      )
    ).toEqual([
      'la fiche a changé depuis cette action',
      'cette action ne s’annule pas',
    ])
  })
})

describe('outcome texts', () => {
  const outcome = (overrides: Partial<RowOutcome>): RowOutcome => ({
    target: { id: 'u-1', label: 'Alice' },
    stepId: 't1',
    status: 'skipped',
    reason: null,
    message: null,
    journalId: null,
    undoable: false,
    ...overrides,
  })

  it('names a partial step (Keycloak to retry), the reason first, then the status', () => {
    expect(outcomeText(outcome({ status: 'partial' }), t)).toBe(
      'appliqué dans Communo, mais Keycloak n’a pas pu être mis à jour : réessayez'
    )
    expect(
      outcomeText(outcome({ status: 'partial', reason: 'keycloak' }), t)
    ).toBe(
      'appliqué dans Communo, mais Keycloak n’a pas pu être mis à jour : réessayez'
    )
    expect(
      outcomeText(outcome({ status: 'stale', reason: 'changed' }), t)
    ).toBe('la fiche a changé depuis la vérification')
    expect(outcomeText(outcome({ status: 'missing' }), t)).toBe(
      'sans réponse du serveur'
    )
  })

  it('names a partial step of an assistant plan', () => {
    expect(
      stepOutcomeText(
        {
          id: 's1',
          op: 'user.disable',
          status: 'partial',
          reason: null,
          message: null,
          result: null,
        },
        t
      )
    ).toBe(
      'Appliquée dans Communo, mais Keycloak n’a pas pu être mis à jour : réessayez'
    )
  })
})

describe('booking history texts', () => {
  it('names the creation, a changed field (translated or raw) and an admin action', () => {
    expect(
      historyItemText(
        { kind: 'created', id: 'b', occurredAt: '2026-12-01', actor: null },
        t,
        i18n
      )
    ).toEqual({ title: 'Réservation créée', detail: null })
    expect(
      historyItemText(
        {
          kind: 'change',
          id: 'a',
          occurredAt: '2026-12-01',
          actor: null,
          field: 'status',
          from: 'pending',
          to: 'confirmed',
        },
        t,
        i18n
      ).title
    ).toBe('Statut')
    expect(
      historyItemText(
        {
          kind: 'change',
          id: 'a',
          occurredAt: '2026-12-01',
          actor: null,
          field: 'newField',
          from: null,
          to: '3',
        },
        t,
        i18n
      )
    ).toEqual({ title: 'newField', detail: '— → 3' })
  })

  it('says an admin action as a sentence with its actor and origin, never raw fields', () => {
    const admin = (overrides: Partial<JournalEntry>) =>
      historyItemText(
        {
          kind: 'admin',
          id: 'j',
          occurredAt: '2026-12-01',
          entry: journalEntry(overrides),
        },
        t,
        i18n
      )
    const leny = { id: 'u', name: 'Leny Bernard' }

    expect(
      admin({
        action: 'booking.remind_owner',
        actor: leny,
        after: { reminded: 1, discussion: true },
      })
    ).toEqual({
      title: 'Propriétaire relancé par Leny Bernard (manuel)',
      detail: null,
    })
    expect(
      admin({
        action: 'booking.remind_owner',
        actor: leny,
        after: { reminded: 1, discussion: false },
      })
    ).toEqual({
      title: 'Propriétaire relancé par Leny Bernard (manuel)',
      detail:
        'aucun message posté, faute de discussion ; seule la notification a été renvoyée',
    })
    expect(
      admin({
        action: 'booking.remind_return',
        actor: leny,
        origin: 'assistant',
        after: { sent: { applicant: 1, owners: 1 } },
      }).title
    ).toBe('Retour relancé par Leny Bernard (assistant)')
    expect(
      admin({ action: 'booking.message_parties', actor: leny, origin: 'mcp' })
        .title
    ).toBe('Message envoyé aux parties par Leny Bernard (MCP)')
    // No actor (a rule), a newer origin and an unknown action stay readable.
    expect(
      admin({ action: 'booking.remind_owner', origin: 'rule' }).title
    ).toBe('Propriétaire relancé (règle)')
    expect(admin({ action: 'booking.archive', origin: 'cron' }).title).toBe(
      'booking.archive (cron)'
    )
    // A failed action says why.
    expect(
      admin({
        action: 'booking.remind_owner',
        actor: leny,
        status: 'failed',
        error: 'Plus en attente.',
      }).detail
    ).toBe('Plus en attente.')
  })

  it('has the same sentence in English', () => {
    const en = i18next.createInstance()
    void en.init({
      lng: 'en',
      ns: ['admin'],
      resources: { en: { admin: adminEn } },
      initAsync: false,
      showSupportNotice: false,
      interpolation: { escapeValue: false },
    })
    expect(
      historyItemText(
        {
          kind: 'admin',
          id: 'j',
          occurredAt: '2026-12-01',
          entry: journalEntry({
            action: 'booking.remind_owner',
            actor: { id: 'u', name: 'Leny Bernard' },
            after: { reminded: 1, discussion: false },
          }),
        },
        en.t.bind(en),
        en
      )
    ).toEqual({
      title: 'Owner reminded by Leny Bernard (manual)',
      detail:
        'no message posted, as the booking has no discussion; only the notification was sent again',
    })
    expect(
      historyItemText(
        {
          kind: 'change',
          id: 'a',
          occurredAt: '2026-12-01',
          actor: null,
          field: 'requestedQuantity',
          from: '1',
          to: '2',
        },
        en.t.bind(en),
        en
      )
    ).toEqual({ title: 'Quantity', detail: '1 → 2' })
  })

  it('writes a moment in Paris time', () => {
    const { detail } = historyItemText(
      {
        kind: 'change',
        id: 'a',
        occurredAt: '2026-12-01',
        actor: null,
        field: 'startDate',
        from: '2026-12-01T09:00:00+00:00',
        to: '2026-12-02T09:00:00+00:00',
      },
      t,
      i18n
    )
    expect(detail).toBe('01/12/2026 10:00 → 02/12/2026 10:00')
  })
})

describe('owner reminder dialog', () => {
  it('never promises a discussion message: it points to the check, which says it per booking', () => {
    for (const admin of [adminFr, adminEn]) {
      const { body_one, body_other } = admin.operations.ops.booking.remind_owner
      for (const body of [body_one, body_other]) {
        expect(body).not.toMatch(/^(Un message|An automatic message)/)
        expect(body).toMatch(/notification/)
      }
    }
  })
})
