import { Box, RadioGroup, Stack, Text } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import type { SearchContextState } from '../context/useSearchContext'
import { useWhereOptions } from '../context/useWhereOptions'
import {
  type SearchState,
  WHERE_ALL,
  WHERE_NETWORK_PREFIX,
} from '../searchParams'
import type { SearchFacetsResult } from '../useSearchFacets'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { FacetCheckbox, FacetRadio } from './FacetOption'
import { useFacetHeading } from './FacetSectionContext'
import {
  pickWhereScope,
  splitWhereOptions,
  toggleWhereCircle,
} from './whereFacet'

type Props = {
  state: Pick<SearchState, 'in'>
  updateSearch: UpdateSearch
  context: Pick<SearchContextState, 'lockedNetwork'>
  facets: Pick<SearchFacetsResult, 'facets' | 'total'>
}

/**
 * "Where I search", the last facet: one scope in a radio group (all my access, or one of my
 * networks), or any number of my communities as checkboxes, listed under their network, with
 * the counters of the facets.
 */
export const WhereFacet = ({ state, updateSearch, context, facets }: Props) => {
  const { t } = useTranslation()
  const { headingId, heading } = useFacetHeading(
    t('pooling.search.v2.facets.where.label')
  )
  const communitiesId = useId()
  const { options, whereValue, nameOf } = useWhereOptions(
    state,
    context,
    facets
  )
  const { scopes, groups } = splitWhereOptions(options)

  const isScope =
    whereValue === WHERE_ALL || whereValue.startsWith(WHERE_NETWORK_PREFIX)
  const picked = new Set(state.in)

  return (
    <Stack as="section" gap={1} aria-labelledby={headingId}>
      {heading}
      <RadioGroup.Root
        aria-labelledby={headingId}
        value={isScope ? whereValue : null}
        colorPalette="brand"
        onValueChange={({ value }) => {
          if (value && value !== whereValue) {
            updateSearch(pickWhereScope(value))
          }
        }}
      >
        <Stack gap={0}>
          {scopes.map((option) => (
            <FacetRadio
              key={option.value}
              value={option.value}
              label={nameOf(option)}
              count={option.count}
            />
          ))}
        </Stack>
      </RadioGroup.Root>
      {groups.length > 0 && (
        <Stack gap={0} role="group" aria-labelledby={communitiesId}>
          <Text
            id={communitiesId}
            textStyle="xs"
            fontWeight="bold"
            color="fg.muted"
            textTransform="uppercase"
            letterSpacing="wide"
            pt={2}
          >
            {t('pooling.search.v2.facets.where.communities')}
          </Text>
          {groups.map((group, index) => (
            <Stack
              key={`${index}:${group.network ?? ''}`}
              gap={0}
              role="group"
              aria-label={
                group.network ??
                t('pooling.search.v2.facets.where.otherCommunities')
              }
            >
              {group.network && (
                <Text aria-hidden textStyle="sm" color="fg.muted" pt={2}>
                  {group.network}
                </Text>
              )}
              {group.circles.map((option) => (
                <Box key={option.value} ps={group.network ? 6 : 0}>
                  <FacetCheckbox
                    label={option.name}
                    count={option.count}
                    checked={picked.has(option.value)}
                    onToggle={() =>
                      updateSearch(toggleWhereCircle(state.in, option.value))
                    }
                  />
                </Box>
              ))}
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
