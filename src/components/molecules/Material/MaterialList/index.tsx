import { Box, Flex, SimpleGrid } from '@chakra-ui/react'
import * as React from 'react'

import { MaterialCard } from '../../Cards/MaterialCard/MaterialCard'
import { Props } from './types'

// Memoized so the results grid skips re-rendering when an ancestor re-renders
// for unrelated state — e.g. typing in the search bar updates the SearchContext,
// which re-renders SearchView; with a stable `materials` reference none of the
// cards re-render. The card grid was the dominant cost behind /pooling's INP.
export const MaterialList = React.memo(function MaterialList({
  materials,
  columns = {
    base: 1,
    sm: 1,
    md: 2,
    lg: 3,
    xl: 4,
  },
}: Props) {
  return (
    <Flex
      textAlign="center"
      justifyContent="center"
      direction="column"
      width="full"
    >
      <SimpleGrid columns={columns} gap={{ base: 4, md: 10 }} mt={5} mx="auto">
        {materials.map((material) => (
          <Box key={material.slug}>
            <MaterialCard material={material} />
          </Box>
        ))}
      </SimpleGrid>
    </Flex>
  )
})
