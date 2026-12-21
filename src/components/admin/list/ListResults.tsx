import { Alert, Box, Button } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { ListEntityConfig } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import type { ListServerRefusal } from './listServer'
import { ListPeekLayout } from './peek/ListPeekLayout'
import type { ListPeek } from './peek/useListPeek'
import { RefusalNotice } from './RefusalNotice'

export interface ListResultsProps<Row> {
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  /** The server refused the spec (422 with violations, 403): stated, not a blank table. */
  refusal: ListServerRefusal | null | undefined
  error: unknown
  onRetry: () => void
  /** The rows shown are the previous spec's, or still being completed: dimmed, busy. */
  stale: boolean
  peek: ListPeek
  /** The id of the preview's region, which the rows' buttons point at. */
  regionId: string
  /** The preview's heading (the record's name) and its accessible name. */
  peekTitle: string
  peekContent: ReactNode
  /** The table. */
  children: ReactNode
}

/**
 * What answers the spec of an admin list: the server's refusal, an error with « Réessayer »,
 * or the table beside the side preview of the row whose name was opened.
 */
export function ListResults<Row>({
  config,
  spec,
  onSpecChange,
  refusal,
  error,
  onRetry,
  stale,
  peek,
  regionId,
  peekTitle,
  peekContent,
  children,
}: ListResultsProps<Row>) {
  const { t } = useTranslation()

  if (refusal)
    return (
      <RefusalNotice
        refusal={refusal}
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
      />
    )

  if (error)
    return (
      <Alert.Root status="error">
        <Alert.Indicator />
        <Alert.Title flex="1">{t('admin:list.error')}</Alert.Title>
        <Button size="xs" variant="outline" onClick={onRetry}>
          {t('admin:list.retry')}
        </Button>
      </Alert.Root>
    )

  return (
    <ListPeekLayout
      peek={peek}
      regionId={regionId}
      title={peekTitle}
      label={t('admin:list.peek.label', { name: peekTitle })}
      content={peekContent}
    >
      <Box
        aria-busy={stale}
        opacity={stale ? 0.6 : 1}
        transition="opacity 0.2s"
      >
        {children}
      </Box>
    </ListPeekLayout>
  )
}
