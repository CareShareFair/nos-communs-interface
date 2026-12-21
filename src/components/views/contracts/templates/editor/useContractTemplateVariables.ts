import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { ContractTemplateVariablesDocument } from '@/graphql/api/generated'

export type TemplateVariable = {
  key: string
  group: string
  label: string
  description: string
  isBlock: boolean
  /** A published template must always print it. */
  isRequired: boolean
}

/** The groups in the palette's order (the back's catalogue groups). */
export const VARIABLE_GROUPS = [
  'parties',
  'booking',
  'pricing',
  'material',
  'document',
] as const

/** The variables catalogue, served by the back so the palette and the chips agree with the renderer. */
export function useContractTemplateVariables(locale?: string) {
  const { i18n } = useTranslation()
  const query = useQuery(ContractTemplateVariablesDocument, {
    variables: { locale: locale ?? i18n.language.slice(0, 2) },
  })

  const variables = useMemo<TemplateVariable[]>(
    () =>
      (query.data?.contractTemplateVariables ?? [])
        .filter((v): v is NonNullable<typeof v> => Boolean(v))
        .map((v) => ({
          key: v.key,
          group: v.group,
          label: v.label,
          description: v.description,
          isBlock: v.isBlock,
          isRequired: v.isRequired,
        })),
    [query.data]
  )

  const byKey = useMemo(
    () => new Map(variables.map((v) => [v.key, v])),
    [variables]
  )

  return { variables, byKey, loading: query.loading }
}
