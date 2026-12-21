import { Alert, Button, chakra, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { clauseLabel } from './clauseLabel'
import { canonicalise } from './core/canonicalise'
import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import {
  type ListServerRefusal,
  type ListServerViolation,
  violationTarget,
} from './listServer'

/** The spec without the clauses and sort keys the violations point at. */
export function withoutRefused(
  spec: ListSpec,
  violations: readonly ListServerViolation[]
): ListSpec {
  const filters = new Set<number>()
  const sorts = new Set<number>()
  for (const { path } of violations) {
    const target = violationTarget(path)
    if (target?.kind === 'filter') filters.add(target.index)
    if (target?.kind === 'sort') sorts.add(target.index)
  }
  // The spec was sent in canonical form: `filters[i]` is the i-th clause of that form.
  const canonical = canonicalise(spec)
  return canonicalise({
    ...canonical,
    filters: canonical.filters.filter((_, index) => !filters.has(index)),
    sort: canonical.sort.filter((_, index) => !sorts.has(index)),
  })
}

/**
 * The server refused the list's spec: says which criteria, in the words of the chips, instead
 * of a blank table, and offers to remove them. A refusal is a bug or a link written by hand —
 * the front only sends what the definition accepts.
 */
export function RefusalNotice<Row>({
  refusal,
  config,
  spec,
  onSpecChange,
}: {
  refusal: ListServerRefusal
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()

  if (refusal.kind === 'forbidden') {
    return (
      <Alert.Root status="error">
        <Alert.Indicator />
        <Alert.Title>{t('admin:list.refused.forbidden')}</Alert.Title>
      </Alert.Root>
    )
  }

  const canonical = canonicalise(spec)
  const describe = (violation: ListServerViolation): string => {
    const target = violationTarget(violation.path)
    if (target?.kind === 'filter' && canonical.filters[target.index]) {
      const filter = canonical.filters[target.index]
      return clauseLabel(fieldOf(config, filter.field), filter, t)
    }
    if (target?.kind === 'sort' && canonical.sort[target.index]) {
      const { field } = canonical.sort[target.index]
      const sortField = fieldOf(config, field)
      return t('admin:list.refused.sort', {
        field: sortField ? t(sortField.labelKey) : field,
      })
    }
    return violation.path || t('admin:list.refused.spec')
  }
  const removable = refusal.violations.some(
    ({ path }) => violationTarget(path) !== null
  )

  return (
    <Alert.Root status="error" variant="subtle">
      <Alert.Indicator />
      <Stack gap="2" flex="1">
        <Alert.Title>
          {t('admin:list.refused.title', { count: refusal.violations.length })}
        </Alert.Title>
        <Alert.Description>
          <chakra.ul ps="4" listStyleType="disc">
            {refusal.violations.map((violation, index) => (
              <li key={`${violation.path}-${index}`}>
                {describe(violation)}{' '}
                <chakra.code fontSize="xs" color="fg.muted">
                  {violation.code}
                  {violation.allowed?.length
                    ? ` (${violation.allowed.join(', ')})`
                    : ''}
                </chakra.code>
              </li>
            ))}
          </chakra.ul>
        </Alert.Description>
      </Stack>
      {removable && (
        <Button
          size="xs"
          variant="outline"
          onClick={() => onSpecChange(withoutRefused(spec, refusal.violations))}
        >
          {t('admin:list.refused.remove')}
        </Button>
      )}
    </Alert.Root>
  )
}
