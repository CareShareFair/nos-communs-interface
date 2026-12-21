import { Card, HStack, Icon, Skeleton, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import type { SearchTrendsCard__SavedSearchTrendsFragment } from '@/graphql/api/generated'

import {
  SEARCH_TRENDS_PERIOD_DAYS,
  type SearchTrendsScope,
  searchTrendsView,
} from './searchTrends'
import { SearchTrendsCategories } from './SearchTrendsCategories'
import { SearchTrendsTermList } from './SearchTrendsTermList'
import { useSearchTrendsLinkable } from './useSearchTrendsLinkable'

/** The k-anonymity threshold of the API, shown before its answer arrives. */
const DEFAULT_MIN_MEMBERS = 3

type SearchTrendsCardProps = {
  data: SearchTrendsCard__SavedSearchTrendsFragment | null | undefined
  loading: boolean
  error: boolean
  scope: SearchTrendsScope
  /**
   * Slug of the community or the network, to link each term to its search there (only when
   * the viewer gets the new search, see `useSearchTrendsLinkable`).
   */
  slug?: string | null
}

const KEY = 'communities.dashboard.searchTrends'

/**
 * "What your members are looking for": anonymous statistics of the members' saved searches
 * (COM-257). Only aggregated terms and rounded counts, never who searched what.
 */
export const SearchTrendsCard = ({
  data,
  loading,
  error,
  scope,
  slug,
}: SearchTrendsCardProps) => {
  const { t } = useTranslation()
  const minMembers = data?.minMembers ?? DEFAULT_MIN_MEMBERS
  // Without the new search for this viewer, the v2 links would open an unfiltered search.
  const linkSlug = useSearchTrendsLinkable() ? slug : null

  const renderBody = () => {
    if (!data && loading) {
      return (
        <Stack gap="3" data-testid="search-trends-loading">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} h="8" borderRadius="md" />
          ))}
        </Stack>
      )
    }
    if (!data && error) {
      return (
        <Text fontSize="sm" color="fg.muted">
          {t(`${KEY}.error`)}
        </Text>
      )
    }

    const view = data ? searchTrendsView(data) : { kind: 'notEnough' as const }
    if (view.kind === 'notEnough') {
      return (
        <Text fontSize="sm" color="fg.muted">
          {t(`${KEY}.notEnough`, { minMembers })}
        </Text>
      )
    }

    return (
      <Stack gap="5">
        <Text fontSize="sm" color="fg.muted">
          {t(`${KEY}.summary`, {
            searches: view.totalSearches,
            members: view.distinctMembers,
          })}
        </Text>
        {view.trends.length === 0 ? (
          <Text fontSize="sm" color="fg.muted">
            {t(`${KEY}.empty`, { minMembers })}
          </Text>
        ) : (
          <SearchTrendsTermList
            trends={view.trends}
            scope={scope}
            slug={linkSlug}
          />
        )}
        {view.trends.length > 0 && view.othersSearches > 0 && (
          <Text fontSize="xs" color="fg.muted">
            {t(`${KEY}.others`, { count: view.othersSearches })}
          </Text>
        )}
        <SearchTrendsCategories
          categories={view.categories}
          scope={scope}
          slug={linkSlug}
        />
        {data?.roundedTo ? (
          <Text fontSize="xs" color="fg.subtle">
            {t(`${KEY}.rounded`, { roundedTo: data.roundedTo })}
          </Text>
        ) : null}
      </Stack>
    )
  }

  return (
    <Card.Root>
      <Card.Header>
        <Stack gap="1">
          <HStack>
            <Icon as={LuSearch} color="fg.muted" />
            <Text as="h2" fontSize="lg" fontWeight="semibold">
              {t(`${KEY}.title`)}
            </Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {t(`${KEY}.description`, {
              minMembers,
              days: SEARCH_TRENDS_PERIOD_DAYS,
            })}
          </Text>
        </Stack>
      </Card.Header>
      <Card.Body>{renderBody()}</Card.Body>
    </Card.Root>
  )
}
