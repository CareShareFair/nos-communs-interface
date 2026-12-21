import { Stack, Text } from '@chakra-ui/react'
import { Trans, useTranslation } from 'react-i18next'

import { H1 } from '@/components/atoms/Heading'
import { Skeleton } from '@/components/ui/skeleton'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

type Props = {
  firstname: string
  /** Name of the circle searched for, null when searching for myself. */
  forName: string | null
  /** Materials of the empty search; null while unknown or degraded. */
  total: number | null
  loading: boolean
  /** Without an active membership there is no scope to describe. */
  showContext: boolean
}

/**
 * "What are you looking for?" and the context of the empty search: for whom (the app's global
 * context), where (all my access) and how many materials, with "Change" opening the search
 * and its filters.
 */
export const SearchHomeHero = ({
  firstname,
  forName,
  total,
  loading,
  showContext,
}: Props) => {
  const { t } = useTranslation()

  return (
    <Stack gap={{ base: 2, md: 3 }}>
      <H1
        fontSize={{ base: '1.75rem', md: '2.5rem' }}
        fontWeight="extrabold"
        letterSpacing="-0.02em"
        lineHeight="1.15"
      >
        {firstname.trim()
          ? t('home.search.hero.title', { firstname })
          : t('home.search.hero.titleAnonymous')}
      </H1>
      {showContext && (
        <Text
          textStyle={{ base: 'sm', md: 'md' }}
          lineHeight="1.5"
          color="fg.muted"
          data-testid="search-home-context"
        >
          <Trans
            i18nKey={
              forName
                ? 'home.search.hero.context'
                : 'home.search.hero.contextMe'
            }
            values={{ name: forName }}
            components={{ strong: <Text as="strong" color="fg" /> }}
          />
          {total !== null && (
            <> · {t('home.search.hero.materials', { count: total })}</>
          )}
          {total === null && loading && (
            <Skeleton
              as="span"
              display="inline-block"
              verticalAlign="middle"
              ms={2}
              height="4"
              width="24"
              rounded="md"
            />
          )}{' '}
          {/* Named by its visible text (WCAG 2.5.3), described by what it opens; `hidden`
              keeps the description out of the name and of the page. */}
          <Link
            to={PoolingRoutes.Search}
            aria-describedby="search-home-change-hint"
          >
            <span hidden id="search-home-change-hint">
              {t('home.search.hero.changeLabel')}
            </span>
            <Text
              as="span"
              fontWeight="bold"
              color="brand.fg"
              textDecoration="underline"
              textUnderlineOffset="2px"
              whiteSpace="nowrap"
            >
              {t('home.search.hero.change')}
            </Text>
          </Link>
        </Text>
      )}
    </Stack>
  )
}
