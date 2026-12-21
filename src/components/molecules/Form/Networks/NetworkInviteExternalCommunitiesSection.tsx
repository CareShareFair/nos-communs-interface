'use client'

import { useLazyQuery } from '@apollo/client/react'
import {
  Button,
  Grid,
  HStack,
  Input,
  Separator,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaPlus } from 'react-icons/fa'
import { useDebounce } from 'react-use'

import { Avatar } from '@/components/ui/avatar'
import { SearchCommunitiesDocument } from '@/graphql/api/generated'

export type NetworkInviteExternalCommunity = {
  id: string
  slug: string
  name: string
  logo?: { contentUrl?: string | null } | null
}

type CircleEdge = {
  node?: NetworkInviteExternalCommunity | null
} | null

type NetworkInviteExternalCommunitiesSectionProps = {
  excludeIds: string[]
  managedIds: ReadonlySet<string>
  selectedIds: ReadonlySet<string>
  onAdd: (community: NetworkInviteExternalCommunity) => void
  disabled?: boolean
  layout: 'form' | 'aside'
}

const SEARCH_MIN_LENGTH = 2
const SEARCH_FIRST = 15

export function NetworkInviteExternalCommunitiesSection({
  excludeIds,
  managedIds,
  selectedIds,
  onAdd,
  disabled = false,
  layout,
}: NetworkInviteExternalCommunitiesSectionProps) {
  const { t } = useTranslation()
  const [searchTerms, setSearchTerms] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  useDebounce(() => setDebouncedSearch(searchTerms.trim()), 400, [searchTerms])

  const [runSearch, { data: searchData, loading: searchLoading }] =
    useLazyQuery(SearchCommunitiesDocument, { fetchPolicy: 'network-only' })

  useEffect(() => {
    if (debouncedSearch.length < SEARCH_MIN_LENGTH) {
      return
    }
    void runSearch({
      variables: {
        first: SEARCH_FIRST,
        searchTerms: debouncedSearch,
        excludeIds: excludeIds.length > 0 ? excludeIds : undefined,
      },
    })
  }, [debouncedSearch, excludeIds, runSearch])

  const searchNodes = useMemo(() => {
    const edges = (searchData?.circles?.edges as CircleEdge[] | undefined) ?? []
    return edges
      .map((edge) => edge?.node)
      .filter(
        (node): node is NetworkInviteExternalCommunity =>
          node !== null && node !== undefined && Boolean(node.id)
      )
  }, [searchData?.circles?.edges])

  const filteredSearch = useMemo(
    () =>
      searchNodes.filter(
        (n) => !managedIds.has(n.id) && !selectedIds.has(n.id)
      ),
    [searchNodes, managedIds, selectedIds]
  )

  const searchInProgress =
    searchLoading && debouncedSearch.length >= SEARCH_MIN_LENGTH

  const inputSize = layout === 'aside' ? 'sm' : 'md'
  const buttonSize = layout === 'aside' ? 'xs' : 'sm'

  return (
    <>
      <Separator my={layout === 'aside' ? 2 : 4} />
      <Stack gap={3} minW={0} w="full" maxW="100%">
        <Text fontSize="sm" fontWeight="medium">
          {t('networks.wizard.composition.external.title')}
        </Text>
        <Input
          value={searchTerms}
          onChange={(e) => setSearchTerms(e.target.value)}
          aria-label={t(
            'networks.wizard.composition.external.searchPlaceholder'
          )}
          placeholder={t(
            'networks.wizard.composition.external.searchPlaceholder'
          )}
          size={inputSize}
          disabled={disabled}
        />
        {searchInProgress ? (
          <HStack py={2}>
            <Spinner size="sm" />
          </HStack>
        ) : (
          debouncedSearch.length >= SEARCH_MIN_LENGTH &&
          filteredSearch.length > 0 && (
            <Stack gap={1.5} minW={0} w="full" maxW="100%">
              {filteredSearch.map((n) => (
                <Grid
                  key={n.id}
                  templateColumns="auto minmax(0,1fr) auto"
                  gap={2}
                  alignItems="center"
                  w="full"
                  minW={0}
                  maxW="100%"
                >
                  <Avatar
                    size="sm"
                    name={n.name}
                    src={n.logo?.contentUrl ?? undefined}
                    flexShrink={0}
                  />
                  <Text fontSize="sm" truncate minW={0}>
                    {n.name}
                  </Text>
                  <Button
                    size={buttonSize}
                    variant="outline"
                    flexShrink={0}
                    disabled={disabled}
                    onClick={() => onAdd(n)}
                  >
                    <FaPlus /> {t('global:add')}
                  </Button>
                </Grid>
              ))}
            </Stack>
          )
        )}
        {debouncedSearch.length >= SEARCH_MIN_LENGTH &&
          !searchInProgress &&
          searchNodes.length === 0 && (
            <Text fontSize="sm" color="fg.muted" py={1}>
              {t('networks.wizard.composition.managed.noMatch')}
            </Text>
          )}
      </Stack>
    </>
  )
}
