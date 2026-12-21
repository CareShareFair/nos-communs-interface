import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { SearchResultsStatus } from '../useSearchResults'

/**
 * "N results" of the search, in a polite live region always mounted so each new count is
 * announced (WCAG 4.1.3). Left empty while the search runs or failed.
 */
export const ResultsCount = ({
  status,
  totalCount,
}: {
  status: SearchResultsStatus
  totalCount: number
}) => {
  const { t } = useTranslation()
  const showCount = status === 'results' || status === 'empty'

  return (
    <Text
      role="status"
      aria-live="polite"
      aria-atomic="true"
      fontFamily="heading"
      fontWeight="bold"
      textStyle={{ base: 'md', md: 'xl' }}
      whiteSpace="nowrap"
      textAlign="center"
      me={{ md: 2 }}
    >
      {showCount && t('pooling.search.v2.count', { count: totalCount })}
    </Text>
  )
}
