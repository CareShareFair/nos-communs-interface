import type {
  OperationRequest,
  OperationTarget,
} from '../operations/operationPlans'

/** « Activer » (`user.enable`) or « Désactiver » (`user.disable`) these accounts. */
export const userStatusRequest = (
  enable: boolean,
  targets: readonly OperationTarget[]
): OperationRequest => ({
  op: enable ? 'user.enable' : 'user.disable',
  targets,
})

/** The row of a user as an action names it: full name, else e-mail. */
export const userTargetOf = (user: {
  readonly id: string
  readonly fullname?: string | null
  readonly email?: string | null
}): OperationTarget => ({
  id: user.id,
  label: user.fullname || user.email || user.id,
})
