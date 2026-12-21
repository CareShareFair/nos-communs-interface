import { Badge, Box, chakra, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuSparkles } from 'react-icons/lu'

import { CategoryMonogram } from './CategoryMonogram'
import { type CategoryNode } from './categoryTreeUtils'

export const CategorySuggestions = ({
  suggestions,
  materialName,
  labelFor,
  onApply,
}: {
  suggestions: CategoryNode[]
  materialName: string
  labelFor: (id: string) => string | null
  onApply: (id: string) => void
}) => {
  const { t } = useTranslation()

  if (suggestions.length === 0) return null

  return (
    <Box
      bg="yellow.subtle"
      borderWidth="1px"
      borderColor="yellow.muted"
      rounded="xl"
      p={3.5}
      w="100%"
    >
      <Flex align="center" gap={2} mb={2.5}>
        <Box color="yellow.fg">
          <LuSparkles size={15} />
        </Box>
        <Text fontSize="xs" fontWeight="extrabold">
          {t('pooling.form.categories.suggestions.title', {
            name: materialName,
          })}
        </Text>
      </Flex>
      <Flex direction="column" gap={2}>
        {suggestions.map((node, index) => (
          <chakra.button
            key={node.id}
            type="button"
            title={labelFor(node.id) ?? node.name}
            onClick={() => onApply(node.id)}
            display="flex"
            alignItems="center"
            gap={2.5}
            w="100%"
            textAlign="left"
            px={2.5}
            py={2}
            minH="44px"
            rounded="lg"
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border"
            cursor="pointer"
            _hover={{ borderColor: 'yellow.emphasized', bg: 'bg.muted' }}
          >
            <CategoryMonogram name={node.name} seed={node.slug} size="26px" />
            <Text flex={1} minW={0} fontSize="sm" fontWeight="bold" truncate>
              {labelFor(node.id) ?? node.name}
            </Text>
            {index === 0 && (
              <Badge
                variant="solid"
                colorPalette="brand"
                rounded="full"
                textTransform="uppercase"
                letterSpacing="wider"
                fontSize="2xs"
                fontWeight="extrabold"
                px={2}
                flexShrink={0}
              >
                {t('pooling.form.categories.suggestions.recommended')}
              </Badge>
            )}
            <Flex
              align="center"
              gap={0.5}
              fontSize="xs"
              fontWeight="extrabold"
              color="yellow.fg"
              flexShrink={0}
            >
              <LuPlus size={13} />
              {t('pooling.form.categories.actions.add')}
            </Flex>
          </chakra.button>
        ))}
      </Flex>
    </Box>
  )
}
