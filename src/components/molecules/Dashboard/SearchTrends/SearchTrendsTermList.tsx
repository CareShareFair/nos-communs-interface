import { Box, HStack, Link as ChakraLink, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

import {
  type SearchTrend,
  type SearchTrendsScope,
  searchTrendTermUrl,
  trendBarPercent,
} from './searchTrends'

type SearchTrendsTermListProps = {
  trends: SearchTrend[]
  scope: SearchTrendsScope
  /** Slug of the community or the network; without it the terms are not links. */
  slug?: string | null
}

/** The shared terms, each with a bar proportional to how many members carry it. */
export const SearchTrendsTermList = ({
  trends,
  scope,
  slug,
}: SearchTrendsTermListProps) => {
  const { t } = useTranslation()
  const maxMembers = Math.max(0, ...trends.map((trend) => trend.members))

  return (
    <Stack as="ol" gap="3" listStyleType="none" m="0" p="0">
      {trends.map((trend) => (
        <Stack as="li" key={trend.term} gap="1">
          <HStack justify="space-between" align="baseline" gap="3">
            {slug ? (
              <ChakraLink
                variant="underline"
                fontSize="sm"
                fontWeight="medium"
                lineClamp={1}
                asChild
              >
                <Link
                  to={searchTrendTermUrl(trend.term, scope, slug)}
                  aria-label={t(
                    'communities.dashboard.searchTrends.searchTerm',
                    {
                      context: scope,
                      term: trend.term,
                    }
                  )}
                >
                  {trend.term}
                </Link>
              </ChakraLink>
            ) : (
              <Text fontSize="sm" fontWeight="medium" lineClamp={1}>
                {trend.term}
              </Text>
            )}
            <Text fontSize="xs" color="fg.muted" flexShrink={0}>
              {t('communities.dashboard.searchTrends.members', {
                count: trend.members,
              })}
              {' · '}
              {t('communities.dashboard.searchTrends.searches', {
                count: trend.searches,
              })}
            </Text>
          </HStack>
          <Box
            aria-hidden
            h="1.5"
            bg="bg.muted"
            borderRadius="full"
            overflow="hidden"
          >
            <Box
              h="full"
              w={`${trendBarPercent(trend.members, maxMembers)}%`}
              colorPalette="brand"
              bg="colorPalette.solid"
              borderRadius="full"
            />
          </Box>
        </Stack>
      ))}
    </Stack>
  )
}
