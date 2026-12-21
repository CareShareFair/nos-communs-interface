import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  HStack,
  Input,
  InputGroup,
  SimpleGrid,
  Text,
} from '@chakra-ui/react'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch, LuUserPlus } from 'react-icons/lu'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import { useAuth } from '@/auth/useAuth'
import { ToggleViewTableAndCardMode } from '@/components/atoms/Button/ToggleViewTableAndCardMode'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { CommunityMemberCard } from '@/components/molecules/Cards/UserCard/CommunityMemberCard'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { InvitationFormDialog } from '@/components/molecules/Form/AccountManagement/User/InvitationForm/InvitationFormDialog'
import {
  CommunityInvitationRow,
  CommunityInvitationsTable,
} from '@/components/molecules/Table/Circles/CommunityInvitationsTable'
import { CommunityMembersTable } from '@/components/molecules/Table/Circles/CommunityMembersTable'
import {
  inContextualUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { Pagination } from '@/components/ui/pagination'
import { ResendInvitationDialog } from '@/components/views/circles/my/ResendInvitationDialog'
import { CommunityMembersTabs } from '@/components/views/circles/my/useCommunityMembersTabs'
import { MembersManagementShell } from '@/components/views/members/MembersManagementShell'
import { NetworkMembersStatsCards } from '@/components/views/networks/my/NetworkMembersStatsCards'
import {
  GraphqlContextIriOverrideProvider,
  useApolloRequestContext,
} from '@/contexts/GraphqlContextIriOverrideContext'
import {
  CommunityMembersView_InvitationsDocument,
  CommunityMembersView_InvitationsQuery,
  CommunityMembersView_InvitationsQueryVariables,
  MembershipListDocument,
  MembershipListQuery,
  MembershipListQueryVariables,
  NetworkMembersView_MembershipsDocument,
  NetworkMembersView_MembershipsQuery,
  NetworkMembersView_MembershipsQueryVariables,
  NetworkMembersView_NetworkDocument,
  NetworkMembersView_NetworkQuery,
  NetworkMembersView_NetworkQueryVariables,
  NetworkMembersView_UpdateDocument,
  NetworkPermissionType,
  UpdateNetworkInput,
} from '@/graphql/api/generated'
import { usePagination } from '@/hooks/usePagination'
import { useViewMode, ViewMode } from '@/hooks/useViewMode'
import { DATA_TOUR_NETWORK_MEMBERS } from '@/productTour/tourIds'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { NetworkMembersContextSwitcher } from './NetworkMembersContextSwitcher'
import {
  type MembershipRecord,
  normalizeMemberships,
} from './networkMembersView.model'
import { useNetworkMembersWelcomeTour } from './useNetworkMembersWelcomeTour'

const DEFAULT_PAGE_SIZE = 20
const MEMBERS_FETCH_BATCH = 100

const NetworkMembers = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const client = useApolloClient()
  const { slug } = useParams<{ slug: string }>()
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [viewMode, setViewMode] = useViewMode<ViewMode>(
    ViewMode.Table,
    'networkMembersViewMode'
  )
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [inviteModalIsOpen, setInviteModalOpen] = useState(false)
  const [resendDialogIsOpen, setResendDialogOpen] = useState(false)
  const [invitationToResend, setInvitationToResend] =
    useState<CommunityInvitationRow | null>(null)
  const [scopedContextIri, setScopedContextIri] = useState<string | null>(null)
  const [scope, setScope] = useState<'network' | 'community'>('network')
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<CommunityMembersTabs>(
    CommunityMembersTabs.MEMBERS
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState<{
    id: string
    fullname: string
  } | null>(null)
  const pagination = usePagination({ pageSize })
  const apolloRequestContext = useApolloRequestContext(scopedContextIri)

  useDebounce(
    () => {
      setDebouncedSearchTerm(searchTerm.trim().toLowerCase())
    },
    250,
    [searchTerm]
  )

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkIri = generatePath(NetworksRoutes.IRI, { slug })

  const { data: networkData, loading: loadingNetwork } = useQuery<
    NetworkMembersView_NetworkQuery,
    NetworkMembersView_NetworkQueryVariables
  >(NetworkMembersView_NetworkDocument, {
    variables: {
      id: networkIri,
      circlesFirst: 200,
      invitationsFirst:
        scope === 'network' && activeTab === CommunityMembersTabs.INVITATIONS
          ? pageSize
          : undefined,
      invitationsLast:
        scope === 'network' &&
        activeTab === CommunityMembersTabs.INVITATIONS &&
        pagination.variables.beforeCursor
          ? pageSize
          : undefined,
      invitationsAfter:
        scope === 'network' && activeTab === CommunityMembersTabs.INVITATIONS
          ? (pagination.variables.afterCursor ?? undefined)
          : undefined,
      invitationsBefore:
        scope === 'network' && activeTab === CommunityMembersTabs.INVITATIONS
          ? (pagination.variables.beforeCursor ?? undefined)
          : undefined,
    },
    context: apolloRequestContext,
  })

  const network = networkData?.network

  React.useEffect(() => {
    pagination.resetPagination()
  }, [debouncedSearchTerm, scope, selectedCircleId, activeTab])

  const circles = useMemo(
    () =>
      network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node))
        .map((circle) => ({
          id: circle.id,
          slug: circle.slug,
          name: circle.name,
          logo: circle.logo ?? null,
          parentIds:
            circle.parents?.edges
              ?.map((parentEdge) => parentEdge?.node?.id)
              .filter((parentId): parentId is string => Boolean(parentId)) ??
            [],
        })) ?? [],
    [network?.circles?.edges]
  )

  const selectedCircle = circles.find(
    (circle) => circle.id === selectedCircleId
  )
  const membersPath = generatePath(NetworksRoutes.Members, {
    slug,
    communitySlug: null,
  })

  React.useEffect(() => {
    if (network?.id && !scopedContextIri) {
      setScopedContextIri(network.id)
      setScope('network')
      setSelectedCircleId(null)
    }
  }, [network?.id, scopedContextIri])

  const {
    data: networkMembershipsData,
    loading: loadingNetworkMemberships,
    refetch,
  } = useQuery<
    NetworkMembersView_MembershipsQuery,
    NetworkMembersView_MembershipsQueryVariables
  >(NetworkMembersView_MembershipsDocument, {
    variables: {
      networkSlug: slug,
      first: pageSize,
      after: pagination.variables.afterCursor ?? undefined,
      before: pagination.variables.beforeCursor ?? undefined,
      last: pagination.variables.beforeCursor ? pageSize : undefined,
      searchTerms: debouncedSearchTerm || undefined,
    },
    context: apolloRequestContext,
    skip: !network || scope !== 'network',
  })

  const {
    data: communityMembershipsData,
    loading: loadingCommunityMemberships,
  } = useQuery<MembershipListQuery, MembershipListQueryVariables>(
    MembershipListDocument,
    {
      variables: {
        slug: selectedCircle?.slug ?? '',
        statuses:
          activeTab === CommunityMembersTabs.PENDING
            ? ['pending', 'invited']
            : ['ok'],
        searchTerms: debouncedSearchTerm || undefined,
        order:
          activeTab === CommunityMembersTabs.PENDING
            ? [{ createdAt: 'ASC' }]
            : [
                {
                  permission: 'ASC',
                  user_firstname: 'ASC',
                  user_lastname: 'ASC',
                },
              ],
        nbToFetch: pageSize,
        afterCursor: pagination.variables.afterCursor ?? undefined,
        beforeCursor: pagination.variables.beforeCursor ?? undefined,
      },
      context: apolloRequestContext,
      skip:
        scope !== 'community' ||
        !selectedCircle ||
        activeTab === CommunityMembersTabs.INVITATIONS,
    }
  )

  const { data: invitationsData, loading: loadingInvitations } = useQuery<
    CommunityMembersView_InvitationsQuery,
    CommunityMembersView_InvitationsQueryVariables
  >(CommunityMembersView_InvitationsDocument, {
    variables: {
      id: selectedCircle?.id ?? '',
      userId: undefined,
      first: pagination.variables.beforeCursor ? undefined : pageSize,
      last: pagination.variables.beforeCursor ? pageSize : undefined,
      after: pagination.variables.afterCursor ?? undefined,
      before: pagination.variables.beforeCursor ?? undefined,
    },
    context: apolloRequestContext,
    skip:
      scope !== 'community' ||
      !selectedCircle ||
      activeTab !== CommunityMembersTabs.INVITATIONS,
  })

  const [updateNetwork] = useMutation(NetworkMembersView_UpdateDocument)

  const networkMemberships = normalizeMemberships(
    networkMembershipsData?.networkMemberships
  )
  const communityMemberships =
    communityMembershipsData?.circleMemberships?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node)) ?? []
  const invitationsConnection =
    scope === 'network'
      ? networkData?.network?.invitations
      : invitationsData?.circle?.invitations
  const invitationsList: CommunityInvitationRow[] =
    invitationsConnection?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
      .map((node) => ({
        id: node.id,
        email: node.email,
        firstname: node.firstname ?? null,
        lastname: node.lastname ?? null,
        permission: node.permission,
        reminder1SentAt: node.reminder1SentAt ?? null,
        reminder2SentAt: node.reminder2SentAt ?? null,
        inviteLink: node.inviteLink ?? null,
        user: node.user ? { id: node.user.id } : null,
      })) ?? []

  const currentUserId = auth.user?.id
  const canManageNetworkUsers = networkMemberships.some(
    (membership) =>
      membership.user.id === currentUserId &&
      (membership.permission === NetworkPermissionType.Owner ||
        membership.permission === NetworkPermissionType.Administrator)
  )
  const communityCurrentUserMembership = communityMemberships.find(
    (m) => m.user.id === currentUserId
  )
  const communityCurrentUserPermission =
    communityCurrentUserMembership?.permission

  const pageInfo =
    activeTab === CommunityMembersTabs.INVITATIONS
      ? invitationsConnection?.pageInfo
      : scope === 'network'
        ? networkMembershipsData?.networkMemberships?.pageInfo
        : communityMembershipsData?.circleMemberships?.pageInfo
  const totalCount =
    activeTab === CommunityMembersTabs.INVITATIONS
      ? (invitationsConnection?.totalCount ?? 0)
      : scope === 'network'
        ? (networkMembershipsData?.networkMemberships?.totalCount ?? 0)
        : (communityMembershipsData?.circleMemberships?.totalCount ?? 0)

  const fetchAllMemberships = async (): Promise<MembershipRecord[]> => {
    const items: MembershipRecord[] = []
    let cursor: string | undefined
    let hasNextPage = true

    while (hasNextPage) {
      const response = await client.query<
        NetworkMembersView_MembershipsQuery,
        NetworkMembersView_MembershipsQueryVariables
      >({
        query: NetworkMembersView_MembershipsDocument,
        variables: {
          networkSlug: slug,
          first: MEMBERS_FETCH_BATCH,
          after: cursor,
        },
        context: apolloRequestContext,
        fetchPolicy: 'network-only',
      })

      const connection = response.data?.networkMemberships
      const nodes = normalizeMemberships(connection)

      items.push(...nodes)
      hasNextPage = Boolean(connection?.pageInfo.hasNextPage)
      cursor = connection?.pageInfo.endCursor ?? undefined
    }

    return items
  }

  const persistMemberships = async (memberships: MembershipRecord[]) => {
    if (!network?.id) return
    const payload: UpdateNetworkInput = {
      id: network.id,
      networkMemberships: memberships.map((membership) => ({
        id: membership.id,
        user: membership.user.id,
        permission: membership.permission,
      })),
    }
    await updateNetwork({
      variables: { input: payload },
      context: apolloRequestContext,
    })
    await refetch()
  }

  const updatePermission = async (
    membershipId: string,
    permission: NetworkPermissionType
  ) => {
    if (scope !== 'network') return
    try {
      setIsSubmitting(true)
      const memberships = await fetchAllMemberships()
      const updated = memberships.map((membership) =>
        membership.id === membershipId
          ? { ...membership, permission }
          : membership
      )
      await persistMemberships(updated)
      toast.success(t('global:success'))
    } catch {
      toast.error(t('global:error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const removeMembership = async (membershipId: string) => {
    if (scope !== 'network') return
    try {
      setIsSubmitting(true)
      const memberships = await fetchAllMemberships()
      const updated = memberships.filter(
        (membership) => membership.id !== membershipId
      )
      await persistMemberships(updated)
      toast.success(t('global:success'))
      setRemoveDialogOpen(false)
      setMemberToRemove(null)
    } catch {
      toast.error(t('global:error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const requestRemoveMembership = (membershipId: string, fullname: string) => {
    setMemberToRemove({ id: membershipId, fullname })
    setRemoveDialogOpen(true)
  }

  const switchToNetworkContext = async () => {
    if (!network) return
    setScope('network')
    setActiveTab(CommunityMembersTabs.MEMBERS)
    setSelectedCircleId(null)
    setScopedContextIri(network.id)
  }

  const switchToCommunityContext = async (circle: {
    id: string
    slug: string
    name: string
  }) => {
    setScope('community')
    setActiveTab(CommunityMembersTabs.MEMBERS)
    setSelectedCircleId(circle.id)
    setScopedContextIri(circle.id)
  }

  const leftActions = [
    {
      key: 'context-switcher',
      component: network ? (
        <Box
          data-tour={DATA_TOUR_NETWORK_MEMBERS.contextSwitcher}
          w="fit-content"
          maxW="100%"
        >
          <NetworkMembersContextSwitcher
            network={network}
            circles={circles}
            activeScope={scope}
            activeCircleId={selectedCircleId}
            onSelectNetwork={switchToNetworkContext}
            onSelectCommunity={switchToCommunityContext}
          />
        </Box>
      ) : null,
    },
  ]

  const actions = [
    {
      key: 'search',
      component: (
        <InputGroup
          startElement={<LuSearch />}
          flex="1"
          minW="220px"
          maxW="320px"
        >
          <Input
            aria-label={t('communities.members.searchPlaceholder')}
            placeholder={t('communities.members.searchPlaceholder')}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </InputGroup>
      ),
    },
    {
      key: 'viewMode',
      component: (
        <ToggleViewTableAndCardMode
          viewMode={viewMode as ViewMode.Table | ViewMode.Card}
          onClick={setViewMode}
        />
      ),
    },
  ]

  useNetworkMembersWelcomeTour({
    enabled:
      Boolean(network && !loadingNetwork && canManageNetworkUsers) &&
      scope === 'network' &&
      activeTab === CommunityMembersTabs.MEMBERS,
    inviteModalIsOpen,
    setInviteModalOpen,
  })

  if (loadingNetwork || !network) {
    return <FullScreenLoader />
  }

  const loading =
    (activeTab === CommunityMembersTabs.INVITATIONS
      ? scope === 'network'
        ? loadingNetwork
        : loadingInvitations
      : scope === 'network'
        ? loadingNetworkMemberships
        : loadingCommunityMemberships) || isSubmitting

  return (
    <GraphqlContextIriOverrideProvider contextIri={scopedContextIri}>
      <>
        <MembersManagementShell
          metaTitle={t('networks.members.meta.title', { network })}
          title={t('networks.members.title')}
          description={t('networks.members.description')}
          tabs={
            scope === 'network'
              ? [
                  {
                    key: CommunityMembersTabs.MEMBERS,
                    name: t('communities.members.tabs.members'),
                    path: membersPath,
                  },
                  {
                    key: CommunityMembersTabs.INVITATIONS,
                    name: t('communities.members.tabs.invitations'),
                    path: membersPath,
                  },
                ]
              : [
                  {
                    key: CommunityMembersTabs.MEMBERS,
                    name: t('communities.members.tabs.members'),
                    path: membersPath,
                  },
                  {
                    key: CommunityMembersTabs.PENDING,
                    name: t('communities.members.tabs.pending'),
                    path: membersPath,
                  },
                  {
                    key: CommunityMembersTabs.INVITATIONS,
                    name: t('communities.members.tabs.invitations'),
                    path: membersPath,
                  },
                ]
          }
          activeTab={activeTab}
          onTabChange={(tabKey) => setActiveTab(tabKey as CommunityMembersTabs)}
          leftActions={leftActions}
          actions={actions}
          loading={loading}
          headerContent={
            scope === 'network' ? (
              <NetworkMembersStatsCards
                activeMembersCount={
                  network?.activeMembersCount?.totalCount ?? 0
                }
                pendingInvitationsCount={
                  network?.pendingInvitationsCount?.totalCount ?? 0
                }
                previewMembers={networkMemberships.slice(0, 5).map((m) => ({
                  id: m.user.id,
                  fullname: m.user.fullname,
                  avatarUrl: m.user.avatar?.contentUrl,
                }))}
              />
            ) : undefined
          }
          primaryAction={
            scope === 'network' && canManageNetworkUsers ? (
              <Button
                colorPalette="brand"
                data-tour={DATA_TOUR_NETWORK_MEMBERS.invite}
                onClick={() => setInviteModalOpen(true)}
              >
                <LuUserPlus />
                {t('communities.members.inviteButton')}
              </Button>
            ) : undefined
          }
        >
          <Box>
            {viewMode === ViewMode.Table && (
              <>
                {activeTab === CommunityMembersTabs.INVITATIONS ? (
                  invitationsList.length > 0 ? (
                    <CommunityInvitationsTable
                      invitations={invitationsList}
                      onResend={(invitation) => {
                        setInvitationToResend(invitation)
                        setResendDialogOpen(true)
                      }}
                    />
                  ) : (
                    <Text color="fg.muted" py={6}>
                      {t('communities.members.invitationsTable.empty')}
                    </Text>
                  )
                ) : scope === 'network' ? (
                  <Box
                    w="full"
                    data-tour={
                      activeTab === CommunityMembersTabs.MEMBERS
                        ? DATA_TOUR_NETWORK_MEMBERS.membersList
                        : undefined
                    }
                  >
                    {networkMemberships.length > 0 ? (
                      <CommunityMembersTable
                        mode="network"
                        memberships={networkMemberships.map((membership) => ({
                          id: membership.id,
                          permission: membership.permission,
                          status: membership.status,
                          user: {
                            id: membership.user.id,
                            slug: membership.user.slug,
                            firstname: membership.user.firstname,
                            lastname: membership.user.lastname,
                            fullname: membership.user.fullname,
                            avatar: membership.user.avatar,
                          },
                        }))}
                        currentUserId={currentUserId}
                        onNetworkPermissionChange={updatePermission}
                        onNetworkRemove={(membershipId) => {
                          const membership = networkMemberships.find(
                            (item) => item.id === membershipId
                          )
                          requestRemoveMembership(
                            membershipId,
                            membership?.user.fullname ?? ''
                          )
                        }}
                      />
                    ) : (
                      <Text color="fg.muted" py={6}>
                        {t('communities.show.users.empty')}
                      </Text>
                    )}
                  </Box>
                ) : communityMemberships.length > 0 ? (
                  <CommunityMembersTable
                    memberships={communityMemberships}
                    currentUserPermission={communityCurrentUserPermission}
                    currentUserId={currentUserId}
                    communityName={selectedCircle?.name}
                  />
                ) : (
                  <Text color="fg.muted" py={6}>
                    {t('communities.show.users.empty')}
                  </Text>
                )}
              </>
            )}

            {viewMode === ViewMode.Card && (
              <>
                {activeTab === CommunityMembersTabs.INVITATIONS ? (
                  invitationsList.length > 0 ? (
                    <CommunityInvitationsTable
                      invitations={invitationsList}
                      onResend={(invitation) => {
                        setInvitationToResend(invitation)
                        setResendDialogOpen(true)
                      }}
                    />
                  ) : (
                    <Text color="fg.muted" py={6}>
                      {t('communities.members.invitationsTable.empty')}
                    </Text>
                  )
                ) : scope === 'network' ? (
                  <Box
                    w="full"
                    data-tour={
                      activeTab === CommunityMembersTabs.MEMBERS
                        ? DATA_TOUR_NETWORK_MEMBERS.membersList
                        : undefined
                    }
                  >
                    {networkMemberships.length > 0 ? (
                      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={3}>
                        {networkMemberships.map((membership) => (
                          <CommunityMemberCard
                            key={membership.id}
                            rounded="lg"
                            member={{
                              id: membership.id,
                              permission: membership.permission,
                              status: membership.status,
                              statusTransitionAvailables: [],
                              user: {
                                id: membership.user.id,
                                slug: membership.user.slug,
                                firstname: membership.user.firstname,
                                lastname: membership.user.lastname,
                                fullname: membership.user.fullname,
                                roles: membership.user.roles ?? [],
                                avatar: membership.user.avatar,
                                userOwnerships: null,
                                circleMemberships: null,
                              },
                            }}
                            contextualMenu={null}
                            hideDefaultStatusActions
                            showStatsBadges={false}
                            actionButtons={
                              <HStack>
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() =>
                                    updatePermission(
                                      membership.id,
                                      membership.permission ===
                                        NetworkPermissionType.Owner
                                        ? NetworkPermissionType.Administrator
                                        : NetworkPermissionType.Owner
                                    )
                                  }
                                >
                                  {t(
                                    'networks.members.actions.togglePermission'
                                  )}
                                </Button>
                                <Button
                                  size="xs"
                                  colorPalette="red"
                                  variant="outline"
                                  disabled={
                                    membership.user.id === currentUserId
                                  }
                                  onClick={() =>
                                    requestRemoveMembership(
                                      membership.id,
                                      membership.user.fullname
                                    )
                                  }
                                >
                                  {t('networks.members.actions.remove')}
                                </Button>
                              </HStack>
                            }
                          />
                        ))}
                      </SimpleGrid>
                    ) : (
                      <Text color="fg.muted" py={6}>
                        {t('communities.show.users.empty')}
                      </Text>
                    )}
                  </Box>
                ) : communityMemberships.length > 0 ? (
                  <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={3}>
                    {communityMemberships.map((membership) => (
                      <CommunityMemberCard
                        key={membership.id}
                        rounded="lg"
                        member={membership}
                      />
                    ))}
                  </SimpleGrid>
                ) : (
                  <Text color="fg.muted" py={6}>
                    {t('communities.show.users.empty')}
                  </Text>
                )}
              </>
            )}
            {pageInfo ? (
              <Pagination
                pageInfo={pageInfo}
                totalCount={totalCount}
                pageSize={pageSize}
                onNextPage={pagination.goToNextPage}
                onPreviousPage={pagination.goToPreviousPage}
                onPageSizeChange={(newPageSize) => {
                  setPageSize(newPageSize)
                  pagination.resetPagination()
                }}
                pageSizeOptions={[10, 20, 50, 100]}
              />
            ) : null}
          </Box>
        </MembersManagementShell>

        {scope === 'network' && canManageNetworkUsers ? (
          <InvitationFormDialog
            inviteModalIsOpen={inviteModalIsOpen}
            setInviteModalOpen={setInviteModalOpen}
            network={network}
          />
        ) : null}

        {resendDialogIsOpen && (
          <ResendInvitationDialog
            isOpen={resendDialogIsOpen}
            onOpenChange={(open) => {
              setResendDialogOpen(open)
              if (!open) {
                setInvitationToResend(null)
              }
            }}
            invitation={invitationToResend}
            communityName={selectedCircle?.name ?? network.name}
          />
        )}
        <ConfirmDialog
          title={t('networks.members.removeDialog.title')}
          description={t('networks.members.removeDialog.description', {
            name: memberToRemove?.fullname ?? '',
          })}
          open={removeDialogOpen}
          setOpen={(open) => {
            setRemoveDialogOpen(open)
            if (!open) {
              setMemberToRemove(null)
            }
          }}
          onConfirm={() => {
            if (!memberToRemove?.id) return
            void removeMembership(memberToRemove.id)
          }}
          isActive={isSubmitting}
          progress={{ completed: 0, total: 0, percentage: 0 }}
          confirmLabelKey="global:delete"
          confirmColorPalette="red"
        />
      </>
    </GraphqlContextIriOverrideProvider>
  )
}

export const NetworkMembersPage = NetworkMembers

export const NetworkMembersView = inContextualUserSpace(
  (_props: WithUserProps) => <NetworkMembers />
)
