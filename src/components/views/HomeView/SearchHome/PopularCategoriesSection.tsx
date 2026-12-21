import { Box, Flex, Image, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuShapes } from 'react-icons/lu'

import { Skeleton } from '@/components/ui/skeleton'
import { Link } from '@/routing'

import {
  categorySearchUrl,
  POPULAR_CATEGORY_LIMIT,
  type PopularCategory,
} from './searchHome'
import { SearchHomeSection } from './SearchHomeSection'

type Props = {
  categories: PopularCategory[]
  loading: boolean
}

const SWATCH_SIZE = { base: '8', md: '10' } as const

/** Picture of the category, or a neutral icon on a brand tint. */
const CategorySwatch = ({ imageUrl }: { imageUrl: string | null }) =>
  imageUrl ? (
    <Image
      src={imageUrl}
      alt=""
      boxSize={SWATCH_SIZE}
      flexShrink={0}
      rounded={{ base: 'lg', md: 'xl' }}
      objectFit="cover"
    />
  ) : (
    <Flex
      as="span"
      boxSize={SWATCH_SIZE}
      flexShrink={0}
      rounded={{ base: 'lg', md: 'xl' }}
      bg="brand.subtle"
      color="brand.fg"
      align="center"
      justify="center"
      aria-hidden
    >
      <LuShapes size={18} />
    </Flex>
  )

/**
 * A category tile: swatch above the name on a wide screen, beside it on a phone (two tiles per
 * row), so the six fit without scrolling.
 */
const CategoryTile = ({ category }: { category: PopularCategory }) => {
  const { t } = useTranslation()

  return (
    <Link
      to={categorySearchUrl(category.slug)}
      style={{ display: 'flex', height: '100%' }}
    >
      <Flex
        as="span"
        flex="1"
        direction={{ base: 'row', md: 'column' }}
        align={{ base: 'center', md: 'flex-start' }}
        gap={{ base: 2.5, md: 1.5 }}
        minH="14"
        p={{ base: 3, md: 4 }}
        rounded={{ base: '2xl', md: '1.125rem' }}
        borderWidth="2px"
        borderColor="border.muted"
        bg="bg.panel"
        color="fg"
        transition="border-color 0.15s"
        _hover={{ borderColor: 'brand.solid' }}
        css={{
          'a:focus-visible > &': {
            outline: '3px solid',
            outlineColor: 'var(--chakra-colors-brand-border)',
            outlineOffset: '2px',
            borderColor: 'brand.solid',
          },
        }}
      >
        <CategorySwatch imageUrl={category.imageUrl} />
        <Stack as="span" gap={{ base: 0, md: 0.5 }} minW={0}>
          <Text
            as="span"
            fontWeight="bold"
            textStyle={{ base: 'sm', md: 'md' }}
            lineHeight="1.25"
            lineClamp={2}
          >
            {category.label}
          </Text>
          <Text as="span" textStyle="xs" color="fg.muted">
            {t('home.search.popularCategories.materials', {
              count: category.count,
            })}
          </Text>
        </Stack>
      </Flex>
    </Link>
  )
}

/**
 * The most counted root categories of the empty search, each opening `/pooling?cat=<slug>`.
 * Hidden when the counters are unavailable (degraded search) or empty.
 */
export const PopularCategoriesSection = ({ categories, loading }: Props) => {
  const { t } = useTranslation()

  if (!loading && categories.length === 0) {
    return null
  }

  return (
    <SearchHomeSection
      id="search-home-popular-categories"
      title={t('home.search.popularCategories.title')}
    >
      <SimpleGrid
        as="ul"
        listStyleType="none"
        gridTemplateColumns={{
          base: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(auto-fill, minmax(170px, 1fr))',
        }}
        gap={{ base: 2.5, md: 3 }}
      >
        {categories.length === 0
          ? Array.from({ length: POPULAR_CATEGORY_LIMIT }).map((_, index) => (
              <Box as="li" key={index}>
                <Skeleton h={{ base: '14', md: '32' }} rounded="2xl" />
              </Box>
            ))
          : categories.map((category) => (
              <Box as="li" key={category.slug}>
                <CategoryTile category={category} />
              </Box>
            ))}
      </SimpleGrid>
    </SearchHomeSection>
  )
}
