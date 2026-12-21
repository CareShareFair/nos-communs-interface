import type { ListEntity } from '../list/core/listSpec'

/**
 * Example sentences per entity, as translation keys under `admin:assistant.suggestions`. A list
 * without its own examples shows the generic ones.
 */
export const ASSISTANT_SUGGESTIONS: Partial<
  Record<ListEntity, readonly string[]>
> = {
  user: ['disabledThisMonth', 'pendingMembers', 'unconfirmedRecent'],
  network: ['networksRecent'],
  community: ['communitiesRecent'],
  material: ['noPhoto', 'neverBooked'],
}

export const suggestionKeysOf = (entity: ListEntity): string[] =>
  (ASSISTANT_SUGGESTIONS[entity] ?? ['generic']).map(
    (key) => `admin:assistant.suggestions.${entity}.${key}`
  )

/**
 * Questions per entity for the conversation (lot 3b), as translation keys under
 * `admin:assistant.questions`.
 */
export const ASSISTANT_QUESTIONS: Record<ListEntity, readonly string[]> = {
  user: ['neverBooked', 'unconfirmedThisMonth', 'pendingMembers'],
  network: ['inactive', 'mostCommunities'],
  community: ['dormant', 'pendingMembers'],
  booking: ['lateReturns', 'thisMonth'],
  material: ['neverBooked', 'noPhoto'],
}

/** Cross-entity questions for an admin page without a list (dashboard, a record's page). */
export const ASSISTANT_GLOBAL_QUESTIONS = [
  'topMaterials',
  'dormantCommunities',
  'topBorrowers',
] as const

export const questionKeysOf = (entity: ListEntity | null): string[] =>
  entity
    ? ASSISTANT_QUESTIONS[entity].map(
        (key) => `admin:assistant.questions.${entity}.${key}`
      )
    : ASSISTANT_GLOBAL_QUESTIONS.map(
        (key) => `admin:assistant.questions.global.${key}`
      )
