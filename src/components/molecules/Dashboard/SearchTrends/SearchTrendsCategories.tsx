import { Badge, Stack, Text, Wrap } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

import {
  type SearchTrendCategory,
  searchTrendCategoryUrl,
  type SearchTrendsScope,
} from './searchTrends'

type SearchTrendsCategoriesProps = {
  categories: SearchTrendCategory[]
  scope: SearchTrendsScope
  /** Slug of the community or the network; without it the categories are not links. */
  slug?: string | null
}

/** The categories the members filter their saved searches on, most shared first. */
export const SearchTrendsCategories = ({
  categories,
  scope,
  slug,
}: SearchTrendsCategoriesProps) => {
  const { t } = useTranslation()

  if (categories.length === 0) return null

  return (
    <Stack gap="2">
      <Text fontSize="sm" fontWeight="semibold">
        {t('communities.dashboard.searchTrends.categoriesTitle')}
      </Text>
      <Wrap gap="2">
        {categories.map((category) => {
          const label = `${category.label} · ${t(
            'communities.dashboard.searchTrends.members',
            { count: category.members }
          )}`
          return (
            <Badge
              key={category.categoryId}
              variant="subtle"
              colorPalette="gray"
              size="md"
              asChild={Boolean(slug)}
            >
              {slug ? (
                <Link to={searchTrendCategoryUrl(category.slug, scope, slug)}>
                  {label}
                </Link>
              ) : (
                label
              )}
            </Badge>
          )
        })}
      </Wrap>
    </Stack>
  )
}
