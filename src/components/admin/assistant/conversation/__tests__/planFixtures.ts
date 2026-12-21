import type { PlanReport, PlanStep } from '../plan'
import { type Proposal, readProposal } from '../proposals'

const step = (
  id: string,
  title: string,
  extra: Partial<PlanStep> = {}
): PlanStep => ({
  id,
  op: 'material.create',
  dependsOn: [],
  group: id,
  title,
  summary: null,
  fields: [],
  warnings: [],
  blocking: [],
  ...extra,
})

/**
 * s1 creates a community, s2 a material it manages, s3 adds a member to s1, s4 books s2 but is
 * blocked, s5 depends on s4.
 */
export const PLAN_STEPS: PlanStep[] = [
  step('s1', 'Créer « Résidence Hugo »', {
    op: 'community.create',
    fields: [{ label: 'Nom', value: 'Résidence Hugo' }],
  }),
  step('s2', 'Créer « Tente »', {
    dependsOn: ['s1'],
    warnings: ['Aucune photo'],
  }),
  step('s3', 'Ajouter Marion Bernard', {
    op: 'member.add',
    dependsOn: ['s1'],
    group: 's1',
  }),
  step('s4', 'Réserver la tente', {
    op: 'booking.create',
    dependsOn: ['s2'],
    blocking: ['Marion est déjà emprunteuse ce jour-là'],
  }),
  step('s5', 'Réserver les sardines', {
    op: 'booking.create',
    dependsOn: ['s4'],
    group: 's4',
  }),
]

export const RAW_PLAN = {
  id: 'p-1',
  kind: 'plan',
  title: 'Matériel de camping',
  summary: 'Une résidence, une tente et une réservation.',
  fields: PLAN_STEPS.map(({ id, title }) => ({ label: id, value: title })),
  warnings: [],
  blocking: [],
  status: 'draft',
  steps: PLAN_STEPS.map((s) => ({
    ...s,
    fingerprint: 'abc',
    creates: null,
    error: null,
  })),
}

export const PLAN = readProposal(RAW_PLAN) as Proposal

export const PARTIAL_REPORT: PlanReport = {
  status: 'partial',
  applied: 1,
  steps: [
    {
      id: 's1',
      op: 'community.create',
      status: 'applied',
      reason: null,
      message: null,
      result: { entity: 'community', id: 'c-1', label: 'Résidence Hugo' },
    },
    {
      id: 's2',
      op: 'material.create',
      status: 'failed',
      reason: 'refused',
      message: 'Le nom est déjà pris.',
      result: null,
    },
    {
      id: 's3',
      op: 'member.add',
      status: 'skipped',
      reason: 'not_selected',
      message: null,
      result: null,
    },
    {
      id: 's4',
      op: 'booking.create',
      status: 'skipped',
      reason: 'blocked',
      message: null,
      result: null,
    },
    {
      id: 's5',
      op: 'booking.create',
      status: 'skipped',
      reason: 'dependency',
      message: null,
      result: null,
    },
  ],
}
