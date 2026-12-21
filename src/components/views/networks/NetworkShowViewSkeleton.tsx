import { Flex, Grid, GridItem } from '@chakra-ui/react'

import { Skeleton } from '@/components/ui/skeleton'

/**
 * Skeleton for the card body only (search / view tools + main + aside columns).
 * Wrap with {@link Card.Root} / {@link Card.Body} in the parent, below breadcrumb and title.
 */
export function NetworkShowViewContentSkeleton() {
  return (
    <>
      <Flex gap={3} flexWrap="wrap">
        <Skeleton height="40px" flex={1} minWidth="160px" borderRadius="md" />
        <Skeleton height="40px" width="44px" borderRadius="md" />
      </Flex>
      <Grid
        templateColumns={{ base: '1fr', lg: 'minmax(0,1fr) 280px' }}
        gap={{ base: 4, md: 8 }}
      >
        <GridItem minWidth={0}>
          <Skeleton minHeight="280px" width="100%" borderRadius="xl" />
        </GridItem>
        <GridItem minWidth={0}>
          <Skeleton minHeight="200px" width="100%" borderRadius="lg" />
        </GridItem>
      </Grid>
    </>
  )
}
