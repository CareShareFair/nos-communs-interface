import { Box, Grid, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

import { resultsGridProps } from '../results/resultsGrid'

export const SEARCH_SKELETON_COUNT = 6

/** Placeholder rows shown while a search runs; announced as busy to assistive tech. */
export const SearchResultsSkeleton = () => {
  const { t } = useTranslation()

  return (
    <Box
      aria-busy="true"
      aria-label={t('pooling.search.v2.loading')}
      role="region"
      data-testid="search-results-skeleton"
      {...resultsGridProps}
    >
      {Array.from({ length: SEARCH_SKELETON_COUNT }).map((_, index) => (
        <Grid
          key={index}
          templateColumns="96px minmax(0, 1fr)"
          gap={3.5}
          p={3}
          bg="bg.panel"
          borderWidth="2px"
          borderColor="border.muted"
          rounded={{ base: '2xl', md: '3xl' }}
        >
          <Skeleton boxSize="96px" rounded="xl" />
          <Stack gap={2} pt={1}>
            <Skeleton height="4" width="70%" rounded="full" />
            <Skeleton height="3" width="35%" rounded="full" />
            <Skeleton height="3" width="55%" rounded="full" />
            <Skeleton height="5" width="45%" rounded="full" mt="auto" />
          </Stack>
        </Grid>
      ))}
    </Box>
  )
}
