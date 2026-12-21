import { Box, chakra, Flex, Mark, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { CategoryHelpButton } from '@/nosCommuns/CategoryHelpButton'

import { CategoryMonogram } from './CategoryMonogram'
import { CategoryToggleButton } from './CategoryToggleButton'
import { type CategorySearchResult } from './useCategoryPicker'

export const CategorySearchResults = ({
  results,
  total,
  query,
  selectedIds,
  onToggle,
  descriptions,
}: {
  results: CategorySearchResult[]
  /** Total match count — can exceed results.length when the list is capped */
  total: number
  query: string
  selectedIds: string[]
  onToggle: (id: string) => void
  /** Nos Communs : descriptions des catégories (bouton « ? ») */
  descriptions?: Map<string, string>
}) => {
  const { t } = useTranslation()

  return (
    <Box borderWidth="1px" borderColor="border" rounded="lg" overflow="hidden">
      <Box
        px={3}
        py={2}
        borderBottomWidth="1px"
        borderColor="border.muted"
        fontSize="xs"
        fontWeight="bold"
        textTransform="uppercase"
        color="fg.muted"
      >
        {t('pooling.form.categories.search.resultsCount', { count: total })}
      </Box>
      {results.length === 0 ? (
        <Box px={3} py={6} textAlign="center">
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.form.categories.search.noResults', { query })}
          </Text>
        </Box>
      ) : (
        <Box maxH={{ base: '50vh', md: '300px' }} overflowY="auto" p={1.5}>
          {results.map(({ node, match, parentPath }) => {
            const selected = selectedIds.includes(node.id)
            return (
              // The row zone and the toggle are SIBLING buttons: nesting a
              // button inside a button is invalid HTML and breaks keyboard use.
              <Flex
                key={node.id}
                align="center"
                gap={1}
                pe={1}
                rounded="md"
                _hover={{ bg: 'bg.muted' }}
              >
                <chakra.button
                  type="button"
                  onClick={() => onToggle(node.id)}
                  display="flex"
                  alignItems="center"
                  gap={3}
                  flex={1}
                  minW={0}
                  textAlign="left"
                  px={2}
                  py={2}
                  minH="44px"
                  cursor="pointer"
                >
                  <CategoryMonogram name={node.name} seed={node.slug} />
                  <Box flex={1} minW={0}>
                    <Text fontSize="sm" fontWeight="medium" truncate>
                      {node.name.slice(0, match.start)}
                      <Mark bg="yellow.subtle" color="inherit" rounded="xs">
                        {node.name.slice(match.start, match.end)}
                      </Mark>
                      {node.name.slice(match.end)}
                    </Text>
                    {parentPath && (
                      <Text fontSize="xs" color="fg.muted" truncate>
                        {parentPath}
                      </Text>
                    )}
                  </Box>
                </chakra.button>
                {descriptions?.get(node.id) && (
                  <CategoryHelpButton
                    name={node.name}
                    description={descriptions.get(node.id) as string}
                  />
                )}
                <CategoryToggleButton
                  selected={selected}
                  onToggle={() => onToggle(node.id)}
                />
              </Flex>
            )
          })}
        </Box>
      )}
    </Box>
  )
}
