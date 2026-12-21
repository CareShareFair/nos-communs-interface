import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Field,
  Flex,
  Heading,
  Link as ChakraLink,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaPlus, FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import { useAuth } from '@/auth/useAuth'
import { NewCircleWizard } from '@/components/molecules/Form/Circles/CircleForm/newCircle/NewCircleWizard'
import { NetworkInviteExternalCommunitiesSection } from '@/components/molecules/Form/Networks/NetworkInviteExternalCommunitiesSection'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogRoot,
} from '@/components/ui/dialog'
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select'
import {
  CirclePermissionType,
  EditFormNetworkDocument,
  GetManagedCommunitiesDocument,
  NetworkCommunitiesManager_CancelCircleJoinDocument,
  NetworkCommunitiesManager_NetworkCirclesPageDocument,
  NetworkCommunitiesManager_NetworkCirclesPageQuery,
  NetworkCommunitiesManager_NetworkCirclesPageQueryVariables,
  NetworkCommunitiesManager_RequestCircleJoinDocument,
  NetworkShowView_NetworkDocument,
  SearchCommunitiesDocument,
  UpdateNetworkDocument,
} from '@/graphql/api/generated'
import {
  CommunitiesRoutes,
  NetworksRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

const NETWORK_CIRCLES_PAGE_SIZE = 100

type Community = {
  id: string
  slug: string
  name: string
}

type CircleEdge = {
  node?: Community | null
} | null

type MembershipEdge = {
  node?: {
    permission?: CirclePermissionType | null
    circle?: Community | null
  } | null
} | null

type PendingOutgoingInvite = {
  requestId: string
  circle: Community
}

export type NetworkCommunitiesManagerProps = {
  networkSlug: string
  onCommunitiesUpdated?: () => Promise<unknown> | void
  onSelectionChange?: (count: number) => void
  layout: 'form' | 'aside'
  /** When true, UI is non-interactive (e.g. network is deactivated). */
  managementDisabled?: boolean
}

export const NetworkCommunitiesManager = ({
  networkSlug,
  onCommunitiesUpdated,
  onSelectionChange,
  layout,
  managementDisabled = false,
}: NetworkCommunitiesManagerProps) => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const apolloClient = useApolloClient()
  const networkIri = useMemo(
    () => generatePath(NetworksRoutes.IRI, { slug: networkSlug }),
    [networkSlug]
  )

  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([])
  const [searchTerms, setSearchTerms] = useState('')
  const [debouncedSearchTerms, setDebouncedSearchTerms] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [previousManagedCommunityIds, setPreviousManagedCommunityIds] =
    useState<string[]>([])
  const [allNetworkCircles, setAllNetworkCircles] = useState<Community[]>([])
  const [pendingOutgoingInvites, setPendingOutgoingInvites] = useState<
    PendingOutgoingInvite[]
  >([])
  // Start true so we never seed selection with [] before the paginated fetch completes.
  const [loadingAllNetworkCircles, setLoadingAllNetworkCircles] = useState(true)
  const [networkCirclesFetchSeq, setNetworkCirclesFetchSeq] = useState(0)
  const selectionSeedDoneRef = useRef(false)
  const [externalInviteCommunityLookup, setExternalInviteCommunityLookup] =
    useState<Record<string, Community>>({})

  const { data: networkData } = useQuery(EditFormNetworkDocument, {
    variables: {
      id: networkIri,
    },
    skip: !networkSlug,
  })

  useEffect(() => {
    selectionSeedDoneRef.current = false
    setLoadingAllNetworkCircles(true)
    setAllNetworkCircles([])
    setPendingOutgoingInvites([])
    setExternalInviteCommunityLookup({})
  }, [networkSlug])

  const fetchAllNetworkCircles = useCallback(async () => {
    if (!networkIri) {
      setLoadingAllNetworkCircles(false)
      setAllNetworkCircles([])
      setPendingOutgoingInvites([])
      return
    }
    setLoadingAllNetworkCircles(true)
    try {
      const accumulated: Community[] = []
      let pendingParsed: PendingOutgoingInvite[] = []
      let after: string | undefined
      let hasNextPage = true
      let isFirstPage = true

      while (hasNextPage) {
        const response = await apolloClient.query<
          NetworkCommunitiesManager_NetworkCirclesPageQuery,
          NetworkCommunitiesManager_NetworkCirclesPageQueryVariables
        >({
          query: NetworkCommunitiesManager_NetworkCirclesPageDocument,
          variables: {
            id: networkIri,
            first: NETWORK_CIRCLES_PAGE_SIZE,
            after,
          },
          fetchPolicy: 'network-only',
        })

        if (isFirstPage) {
          isFirstPage = false
          const pendingEdges =
            response.data?.network?.networkCircleJoinRequests?.edges ?? []
          pendingParsed = []
          for (const edge of pendingEdges) {
            const node = edge?.node
            const circle = node?.circle
            if (node?.id && circle?.id && circle.slug) {
              pendingParsed.push({
                requestId: node.id,
                circle: {
                  id: circle.id,
                  slug: circle.slug,
                  name: circle.name,
                },
              })
            }
          }
        }

        const connection = response.data?.network?.circles
        const edges = (connection?.edges as CircleEdge[] | undefined) ?? []
        for (const edge of edges) {
          const node = edge?.node
          if (node?.id && node.slug) {
            accumulated.push({
              id: node.id,
              slug: node.slug,
              name: node.name,
            })
          }
        }
        hasNextPage = Boolean(connection?.pageInfo?.hasNextPage)
        after = connection?.pageInfo?.endCursor ?? undefined
      }

      setAllNetworkCircles(accumulated)
      setPendingOutgoingInvites(pendingParsed)
    } finally {
      setLoadingAllNetworkCircles(false)
    }
  }, [apolloClient, networkIri, networkCirclesFetchSeq])

  useEffect(() => {
    void fetchAllNetworkCircles()
  }, [fetchAllNetworkCircles, networkCirclesFetchSeq])

  const userIRI = useMemo(() => {
    if (!auth.user?.slug) return null
    return generatePath(UserRoutes.IRI, { slug: auth.user.slug })
  }, [auth.user?.slug])

  const {
    data: managedCommunitiesData,
    loading: loadingCommunities,
    refetch: refetchManagedCommunities,
  } = useQuery(GetManagedCommunitiesDocument, {
    variables: {
      id: userIRI || '',
    },
    skip: !userIRI,
  })

  const managedCommunities = useMemo(() => {
    const edges =
      (managedCommunitiesData?.user?.circleMemberships?.edges as
        | MembershipEdge[]
        | undefined) ?? []
    if (edges.length === 0) return []

    return edges
      .filter((edge) => {
        const permission = edge?.node?.permission
        return (
          permission === CirclePermissionType.Owner ||
          permission === CirclePermissionType.Administrator
        )
      })
      .map((edge) => edge?.node?.circle)
      .filter(
        (circle): circle is Community => circle !== null && circle !== undefined
      )
  }, [managedCommunitiesData])

  useDebounce(
    () => {
      setDebouncedSearchTerms(searchTerms.trim())
    },
    300,
    [searchTerms]
  )

  const circleIrisExcludedFromSearch = useMemo(() => {
    const ids = new Set<string>()
    for (const c of allNetworkCircles) {
      if (c.id.trim()) ids.add(c.id)
    }
    for (const p of pendingOutgoingInvites) {
      if (p.circle.id.trim()) ids.add(p.circle.id)
    }
    return [...ids]
  }, [allNetworkCircles, pendingOutgoingInvites])

  const managedIdsSet = useMemo(
    () => new Set(managedCommunities.map((c) => c.id)),
    [managedCommunities]
  )

  const selectedIdsSet = useMemo(
    () => new Set(selectedCommunities),
    [selectedCommunities]
  )

  const handleAddExternalInvite = useCallback((community: Community) => {
    setExternalInviteCommunityLookup((prev) => ({
      ...prev,
      [community.id]: community,
    }))
    setSelectedCommunities((prev) =>
      prev.includes(community.id) ? prev : [...prev, community.id]
    )
  }, [])

  const { data: searchedCommunitiesData } = useQuery(
    SearchCommunitiesDocument,
    {
      variables: {
        first: 50,
        searchTerms: debouncedSearchTerms || '',
        excludeIds:
          circleIrisExcludedFromSearch.length > 0
            ? circleIrisExcludedFromSearch
            : undefined,
      },
      skip: debouncedSearchTerms.length === 0,
    }
  )

  const availableCommunities = useMemo(() => {
    const communitiesMap = new Map<string, Community>()
    for (const community of managedCommunities) {
      communitiesMap.set(community.id, community)
    }
    for (const community of allNetworkCircles) {
      if (!communitiesMap.has(community.id)) {
        communitiesMap.set(community.id, community)
      }
    }
    for (const invite of pendingOutgoingInvites) {
      if (!communitiesMap.has(invite.circle.id)) {
        communitiesMap.set(invite.circle.id, invite.circle)
      }
    }
    return Array.from(communitiesMap.values()).sort((left, right) =>
      left.name.localeCompare(right.name, i18n.language)
    )
  }, [
    managedCommunities,
    allNetworkCircles,
    pendingOutgoingInvites,
    i18n.language,
  ])

  const searchedCommunities = useMemo(() => {
    const edges =
      (searchedCommunitiesData?.circles?.edges as CircleEdge[] | undefined) ??
      []
    return edges
      .map((edge) => edge?.node)
      .filter((node): node is Community => node !== null && node !== undefined)
  }, [searchedCommunitiesData?.circles?.edges])

  const filteredCommunities = useMemo(() => {
    if (!debouncedSearchTerms) {
      return availableCommunities
    }

    const availableById = new Map(
      availableCommunities.map((community) => [community.id, community])
    )

    const matchedCommunities = searchedCommunities
      .map((community) => availableById.get(community.id))
      .filter((community): community is Community => Boolean(community))

    const selectedInAvailable = selectedCommunities
      .map((id) => availableById.get(id))
      .filter((community): community is Community => Boolean(community))

    const mergedMap = new Map(
      [...matchedCommunities, ...selectedInAvailable].map((community) => [
        community.id,
        community,
      ])
    )

    return Array.from(mergedMap.values()).sort((left, right) =>
      left.name.localeCompare(right.name, i18n.language)
    )
  }, [
    availableCommunities,
    debouncedSearchTerms,
    searchedCommunities,
    selectedCommunities,
    i18n.language,
  ])

  const communityById = useMemo(() => {
    const map = new Map<string, Community>()
    const put = (c: Community | null | undefined) => {
      if (c?.id) map.set(c.id, c)
    }
    for (const c of managedCommunities) put(c)
    for (const c of allNetworkCircles) put(c)
    for (const p of pendingOutgoingInvites) put(p.circle)
    for (const c of searchedCommunities) put(c)
    for (const c of filteredCommunities) put(c)
    for (const c of Object.values(externalInviteCommunityLookup)) put(c)
    return map
  }, [
    managedCommunities,
    allNetworkCircles,
    pendingOutgoingInvites,
    searchedCommunities,
    filteredCommunities,
    externalInviteCommunityLookup,
  ])

  const getLabelForCommunityId = useCallback(
    (id: string) => communityById.get(id)?.name,
    [communityById]
  )

  const selectedSlugsSet = useMemo(() => {
    const slugs = new Set<string>()
    for (const id of selectedCommunities) {
      const c = communityById.get(id)
      if (c?.slug) slugs.add(c.slug)
    }
    return slugs
  }, [selectedCommunities, communityById])

  const isProposedCommunityAlreadySelected = useCallback(
    (optionValue: string) => {
      if (selectedCommunities.includes(optionValue)) return true
      const community =
        communityById.get(optionValue) ??
        filteredCommunities.find((c) => c.id === optionValue)
      return Boolean(community?.slug && selectedSlugsSet.has(community.slug))
    },
    [selectedCommunities, communityById, filteredCommunities, selectedSlugsSet]
  )

  const communityOptions: MultiSelectOption[] = useMemo(
    () =>
      filteredCommunities
        .filter(
          (community) => !isProposedCommunityAlreadySelected(community.id)
        )
        .map((community) => ({
          value: community.id,
          label: community.name,
        })),
    [filteredCommunities, isProposedCommunityAlreadySelected]
  )

  useEffect(() => {
    if (loadingAllNetworkCircles) return
    if (selectionSeedDoneRef.current) return
    const memberIds = allNetworkCircles.map((c) => c.id)
    const pendingIds = pendingOutgoingInvites.map((p) => p.circle.id)
    setSelectedCommunities([...memberIds, ...pendingIds])
    selectionSeedDoneRef.current = true
  }, [loadingAllNetworkCircles, allNetworkCircles, pendingOutgoingInvites])

  useEffect(() => {
    onSelectionChange?.(selectedCommunities.length)
  }, [onSelectionChange, selectedCommunities.length])

  const refetchQueriesAfterNetworkUpdate = useMemo(
    () => [
      {
        query: EditFormNetworkDocument,
        variables: {
          id: networkIri,
        },
      },
      {
        query: NetworkShowView_NetworkDocument,
        variables: {
          id: networkIri,
        },
      },
      ...(userIRI
        ? [
            {
              query: GetManagedCommunitiesDocument,
              variables: {
                id: userIRI,
              },
            },
          ]
        : []),
    ],
    [networkIri, userIRI]
  )

  const [updateNetwork, { loading: updating }] = useMutation(
    UpdateNetworkDocument,
    {
      refetchQueries: refetchQueriesAfterNetworkUpdate,
    }
  )

  const [requestCircleJoin] = useMutation(
    NetworkCommunitiesManager_RequestCircleJoinDocument,
    {
      refetchQueries: refetchQueriesAfterNetworkUpdate,
    }
  )

  const [cancelCircleJoin] = useMutation(
    NetworkCommunitiesManager_CancelCircleJoinDocument,
    {
      refetchQueries: refetchQueriesAfterNetworkUpdate,
    }
  )

  const handleCreateCommunitySuccess = async () => {
    setIsCreateDialogOpen(false)
    setNetworkCirclesFetchSeq((n) => n + 1)
    if (userIRI) {
      const result = await refetchManagedCommunities()
      const edges =
        (result.data?.user?.circleMemberships?.edges as
          | MembershipEdge[]
          | undefined) ?? []
      if (edges.length > 0) {
        const currentManagedCommunityIds = edges
          .filter((edge) => {
            const permission = edge?.node?.permission
            return (
              permission === CirclePermissionType.Owner ||
              permission === CirclePermissionType.Administrator
            )
          })
          .map((edge) => edge?.node?.circle?.id)
          .filter((id): id is string => id !== undefined && id !== null)

        const newCommunityId = currentManagedCommunityIds.find(
          (id) => !previousManagedCommunityIds.includes(id)
        )

        if (newCommunityId) {
          setSelectedCommunities((prev) => {
            if (!prev.includes(newCommunityId)) {
              return [...prev, newCommunityId]
            }
            return prev
          })
        }
      }
    }
    await onCommunitiesUpdated?.()
  }

  const handleSubmit = async () => {
    if (managementDisabled) return
    if (!networkData?.network) return

    const managedIds = new Set(managedCommunities.map((c) => c.id))
    const attachedIds = new Set(allNetworkCircles.map((c) => c.id))
    const joinRequestIdByCircleId: Record<string, string> = {}
    for (const p of pendingOutgoingInvites) {
      joinRequestIdByCircleId[p.circle.id] = p.requestId
    }

    const selectedSet = new Set(selectedCommunities)

    const nextMemberCount = selectedCommunities.filter(
      (id) => managedIds.has(id) || attachedIds.has(id)
    ).length
    const totalSeats = networkData.network.subscription?.seats
    if (totalSeats != null && nextMemberCount > totalSeats) {
      toast.error(
        t('toasts:networks.communities.seats.error', { count: totalSeats })
      )
      return
    }

    const directCircleIris = selectedCommunities
      .filter((id) => managedIds.has(id) || attachedIds.has(id))
      .map((id) => {
        const community = communityById.get(id)
        return community
          ? generatePath(CommunitiesRoutes.IRI, { slug: community.slug })
          : null
      })
      .filter((iri): iri is string => iri !== null)

    const toCancelRequestIds = pendingOutgoingInvites
      .filter((p) => !selectedSet.has(p.circle.id))
      .map((p) => p.requestId)

    const toInviteCircleIds = selectedCommunities.filter(
      (id) =>
        !attachedIds.has(id) &&
        !managedIds.has(id) &&
        joinRequestIdByCircleId[id] === undefined
    )

    try {
      for (const requestId of toCancelRequestIds) {
        await cancelCircleJoin({
          variables: {
            input: { id: requestId },
          },
        })
      }

      await updateNetwork({
        variables: {
          input: {
            id: networkData.network.id,
            circles: directCircleIris,
          },
        },
      })

      for (const circleId of toInviteCircleIds) {
        const community = communityById.get(circleId)
        if (!community) {
          continue
        }
        await requestCircleJoin({
          variables: {
            input: {
              network: networkData.network.id,
              circle: community.id,
            },
          },
        })
      }

      await onCommunitiesUpdated?.()
      setNetworkCirclesFetchSeq((n) => n + 1)
      toast.success(t('toasts:networks.update.success'))
    } catch (error) {
      const serverMessage = CombinedGraphQLErrors.is(error)
        ? (error.errors[0]?.message ?? null)
        : error instanceof Error
          ? error.message
          : null
      toast.error(serverMessage || t('toasts:networks.update.error'))
    }
  }

  const asideBg = useColorModeValue('white', 'gray.900')
  const asideBorder = useColorModeValue('brand.400', 'brand.400')

  if (loadingCommunities || loadingAllNetworkCircles) {
    if (layout === 'aside') {
      return (
        <Box
          w="full"
          p={6}
          display="flex"
          justifyContent="center"
          alignItems="center"
          minH="120px"
          bg={asideBg}
          rounded="lg"
          borderWidth="2px"
          borderColor={asideBorder}
        >
          <Spinner size="md" color="brand.fg" />
        </Box>
      )
    }
    return null
  }

  const multiSelect = (
    <>
      {availableCommunities.length === 0 ? (
        <Box color="fg.muted" py={layout === 'aside' ? 2 : 4}>
          {t('networks.edit.communities.list.empty')}
        </Box>
      ) : (
        <MultiSelect
          options={communityOptions}
          value={selectedCommunities}
          onChange={setSelectedCommunities}
          searchValue={searchTerms}
          onSearchChange={setSearchTerms}
          searchPlaceholder={t('networks.edit.communities.search.placeholder')}
          placeholder={t('networks.edit.communities.select.placeholder')}
          noOptionsMessage={t('networks.edit.communities.select.noOptions')}
          colorPalette="brand"
          size={layout === 'aside' ? 'sm' : 'md'}
          maxVisibleTags={layout === 'aside' ? 5 : 12}
          collapsedSelectionTranslationKey="networks.edit.communities.selectedOverflow"
          getLabelForValue={getLabelForCommunityId}
          isOptionValueSelected={isProposedCommunityAlreadySelected}
        />
      )}
      <Flex mt={3}>
        <ChakraLink
          variant="underline"
          color="brand.600"
          display="inline-flex"
          alignItems="center"
          gap="2"
          href="#"
          onClick={(event) => {
            event.preventDefault()
            setPreviousManagedCommunityIds(managedCommunities.map((c) => c.id))
            setIsCreateDialogOpen(true)
          }}
        >
          <FaPlus />
          {t('networks.edit.communities.create.button')}
        </ChakraLink>
      </Flex>
      <NetworkInviteExternalCommunitiesSection
        excludeIds={circleIrisExcludedFromSearch}
        managedIds={managedIdsSet}
        selectedIds={selectedIdsSet}
        onAdd={handleAddExternalInvite}
        disabled={managementDisabled}
        layout={layout}
      />
    </>
  )

  const saveButton = (
    <Button
      onClick={handleSubmit}
      colorPalette="brand"
      loading={updating}
      disabled={updating || managementDisabled}
      size={layout === 'aside' ? 'sm' : 'md'}
      width={layout === 'aside' ? 'full' : undefined}
    >
      <FaSave />
      {t('global:save')}
    </Button>
  )

  const createDialog = (
    <DialogRoot
      lazyMount
      open={isCreateDialogOpen}
      onOpenChange={(e) => setIsCreateDialogOpen(e.open)}
      placement="center"
    >
      <DialogContent minWidth={{ base: 'auto', md: '3xl' }} maxWidth="6xl">
        <DialogCloseTrigger />
        <DialogBody>
          <NewCircleWizard
            title={t('networks.edit.communities.create.dialog.title')}
            onSuccess={handleCreateCommunitySuccess}
            networkIris={[networkIri]}
            onRequestClose={() => setIsCreateDialogOpen(false)}
          />
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )

  if (layout === 'aside') {
    return (
      <>
        <Box
          w="full"
          minW={0}
          maxW="100%"
          overflow="hidden"
          p={5}
          bg={asideBg}
          rounded="lg"
          boxShadow="xl"
          borderWidth="2px"
          borderColor={asideBorder}
          opacity={managementDisabled ? 0.55 : 1}
          pointerEvents={managementDisabled ? 'none' : 'auto'}
          aria-disabled={managementDisabled || undefined}
        >
          <VStack align="stretch" gap={4} minW={0} maxW="100%">
            <Heading size="sm" color="fg">
              {t('networks.show.communitiesAside.title')}
            </Heading>
            <Text fontSize="sm" color="fg.muted">
              {t('networks.show.communitiesAside.description')}
            </Text>
            {multiSelect}
            {saveButton}
          </VStack>
        </Box>
        {createDialog}
      </>
    )
  }

  return (
    <Box
      w="full"
      minW={0}
      maxW="100%"
      overflow="hidden"
      opacity={managementDisabled ? 0.55 : 1}
      pointerEvents={managementDisabled ? 'none' : 'auto'}
      aria-disabled={managementDisabled || undefined}
    >
      <VStack gap={6} alignItems="stretch" minW={0} maxW="100%">
        <Field.Root>
          <Field.Label>
            <Text fontWeight="medium">
              {t('networks.edit.communities.list.label')}
            </Text>
          </Field.Label>
          <Field.HelperText>
            {t('networks.edit.communities.list.helper')}
          </Field.HelperText>
          {multiSelect}
        </Field.Root>
        {saveButton}
      </VStack>
      {createDialog}
    </Box>
  )
}
