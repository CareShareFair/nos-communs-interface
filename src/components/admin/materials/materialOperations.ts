import type {
  OperationRequest,
  OperationTarget,
} from '../operations/operationPlans'
import type { AdminMaterialListRow } from './adminMaterialListRow'

/**
 * The status action a material offers: pause a published one, publish a paused one. A draft
 * offers none: the server publishes only from `paused` (a draft is published from its editor).
 */
export const materialStatusOp = (
  status: string | null | undefined
): 'material.pause' | 'material.publish' | null =>
  status === 'published'
    ? 'material.pause'
    : status === 'paused'
      ? 'material.publish'
      : null

export const materialTargetOf = (
  row: AdminMaterialListRow
): OperationTarget => ({
  id: row.id,
  label: row.name ?? row.slug,
})

/** « Mettre en pause » or « Publier » one material; null when it offers neither. */
export const materialStatusRequest = (
  row: AdminMaterialListRow
): OperationRequest | null => {
  const op = materialStatusOp(row.status)
  return op ? { op, targets: [materialTargetOf(row)] } : null
}
