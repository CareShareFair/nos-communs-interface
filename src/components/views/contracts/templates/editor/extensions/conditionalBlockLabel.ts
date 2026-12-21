import { enumCaseName } from '@/domain/contracts/templates/contractTemplateDraft'

/**
 * The translation key of the plain sentence telling when a conditional block shows, e.g.
 * "Si aucune caution n'est demandée" for a negated deposit block. `condition` is the stored
 * `data-if` value (has_security_deposit) or the enum case name (HasSecurityDeposit).
 */
export const conditionalBlockLabelKey = (
  condition: string,
  negated: boolean
): string =>
  `contracts.templates.editor.conditional.${negated ? 'whenNot' : 'when'}.${enumCaseName(condition)}`
