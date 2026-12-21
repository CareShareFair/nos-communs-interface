import { Badge, Link as ChakraLink, Text } from '@chakra-ui/react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

import type { ListChoice } from '../core/entityConfig'

/** A day, as the lists write it; « — » without one. */
export function DateCell({ value }: { value: string | null | undefined }) {
  return (
    <Text color="fg.muted" fontSize="sm" whiteSpace="nowrap">
      {value ? format(new Date(value), 'dd/MM/yyyy') : '—'}
    </Text>
  )
}

/** A choice of the config as a badge in its palette (« coupé » in red); « … » while unknown. */
export function ChoiceBadge({
  choices,
  value,
}: {
  choices: readonly ListChoice[] | undefined
  value: string | null | undefined
}) {
  const { t } = useTranslation()
  if (value === undefined) return <Text color="fg.muted">…</Text>
  const choice = choices?.find((item) => item.value === value)
  if (!choice) return <Text color="fg.muted">{value ?? '—'}</Text>
  return (
    <Badge colorPalette={choice.palette ?? 'gray'} whiteSpace="nowrap">
      {t(choice.labelKey)}
    </Badge>
  )
}

/**
 * A counter of a row (members, communities), as a link to the list it counts when there is
 * one: the list opened has exactly that total. « … » while it is read.
 */
export function CountCell({
  value,
  href,
  label,
}: {
  value: number | undefined
  /** The list it counts. */
  href?: string
  /** The link's accessible name: « 12 communautés de Réseau X ». */
  label?: string
}) {
  if (value === undefined) return <Text color="fg.muted">…</Text>
  if (!href) return <Text>{value}</Text>
  return (
    <ChakraLink asChild variant="underline" aria-label={label}>
      <Link to={href}>{value}</Link>
    </ChakraLink>
  )
}
