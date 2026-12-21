import { useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  HStack,
  Input,
  InputGroup,
  Text,
  useBreakpointValue,
} from '@chakra-ui/react'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch, LuUserPlus } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { MembershipList } from '@/components/molecules/Circles/members/MembershipList'
import { InvitationFormDialog } from '@/components/molecules/Form/AccountManagement/User/InvitationForm/InvitationFormDialog'
import type { CommunityInvitationRow } from '@/components/molecules/Table/Circles/CommunityInvitationsTable'
import { CommunityInvitationsTable } from '@/components/molecules/Table/Circles/CommunityInvitationsTable'
import { CommunityMembersTable } from '@/components/molecules/Table/Circles/CommunityMembersTable'
import {
  inContextualUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { withCommunityProvider } from '@/components/templates/Circles/withCommunityProvider'
import { Pagination } from '@/components/ui/pagination'
import { ResendInvitationDialog } from '@/components/views/circles/my/ResendInvitationDialog'
import { MembersManagementShell } from '@/components/views/members/MembersManagementShell'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import {
  CommunityMembersView_CommunityDocument,
  CommunityMembersView_CommunityQuery,
  CommunityMembersView_CommunityQueryVariables,
  CommunityMembersView_InvitationsDocument,
  CommunityMembersView_InvitationsQuery,
  CommunityMembersView_InvitationsQueryVariables,
  MembershipList__MembershipFragment,
  MembershipListDocument,
  MembershipListQuery,
  MembershipListQueryVariables,
} from '@/graphql/api/generated'
import { usePagination } from '@/hooks/usePagination'
import { useViewMode, ViewMode } from '@/hooks/useViewMode'
import { modeAffiche } from '@/nosCommuns/liste/affichage'
import { BasculeAffichage } from '@/nosCommuns/liste/BasculeAffichage'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import {
  CommunityMembersTabs,
  useCommunityMembersTabs,
} from './useCommunityMembersTabs'

const DEFAULT_PAGE_SIZE = 20
const DEFAULT_INVITATIONS_PAGE_SIZE = 20

const CommunityMembers = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const { slug } = useParams<{ slug: string }>()
  // Read-only: the `tab` query param seeds the local active tab (tab clicks stay
  // client-side, matching the prior behavior where the URL was never written).
  const [tabParam] = useQueryState(
    'tab',
    parseAsStringLiteral([
      CommunityMembersTabs.MEMBERS,
      CommunityMembersTabs.PENDING,
      CommunityMembersTabs.INVITATIONS,
    ])
  )
  const { community, setCommunity } = useCircle()
  const [inviteModalIsOpen, setInviteModalOpen] = useState(false)
  const [resendDialogIsOpen, setResendDialogOpen] = useState(false)
  const [invitationToResend, setInvitationToResend] =
    useState<CommunityInvitationRow | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activePageSize, setActivePageSize] = useState(DEFAULT_PAGE_SIZE)
  const [pendingPageSize, setPendingPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [invitationsPageSize, setInvitationsPageSize] = useState(
    DEFAULT_INVITATIONS_PAGE_SIZE
  )
  // Nos Communs (17 décembre 2026) : la liste par défaut (nouvelle clé : l'ancien réglage
  // « tableau » ne s'applique plus), et toujours la liste sur téléphone.
  const [viewMode, setViewMode] = useViewMode<
    ViewMode.List | ViewMode.Table | ViewMode.Card
  >(ViewMode.List, 'communityMembersViewModeListe')
  const surTelephone = useBreakpointValue({ base: true, md: false })
  const mode = modeAffiche(viewMode, surTelephone)

  const [activeTab, setActiveTab] = useState<CommunityMembersTabs>(() => {
    if (
      tabParam === CommunityMembersTabs.PENDING ||
      tabParam === CommunityMembersTabs.INVITATIONS
    ) {
      return tabParam
    }
    return CommunityMembersTabs.MEMBERS
  })

  const activePagination = usePagination({ pageSize: activePageSize })
  const pendingPagination = usePagination({ pageSize: pendingPageSize })
  const invitationsPagination = usePagination({
    pageSize: invitationsPageSize,
  })
  const allTabs = useCommunityMembersTabs()

  if (!slug) {
    throw new Error('slug is required')
  }

  const circleId = generatePath(CommunitiesRoutes.IRI, { slug })

  const { loading: loadingCommunity, data: communityData } = useQuery<
    CommunityMembersView_CommunityQuery,
    CommunityMembersView_CommunityQueryVariables
  >(CommunityMembersView_CommunityDocument, {
    variables: { id: circleId },
  })

  useEffect(() => {
    if (communityData?.circle) {
      setCommunity(communityData.circle as any)
    }
  }, [communityData?.circle, setCommunity])

  const canManageUsers =
    community?.activeUserActions?.includes('manageMembers') ?? false

  const visibleTabs = useMemo(
    () =>
      allTabs.filter(
        (tab) => tab.key === CommunityMembersTabs.MEMBERS || canManageUsers
      ),
    [allTabs, canManageUsers]
  )

  useEffect(() => {
    if (
      tabParam !== activeTab &&
      (tabParam === CommunityMembersTabs.MEMBERS ||
        tabParam === CommunityMembersTabs.PENDING ||
        tabParam === CommunityMembersTabs.INVITATIONS)
    ) {
      setActiveTab(tabParam)
    }
  }, [tabParam])

  useEffect(() => {
    activePagination.resetPagination()
    pendingPagination.resetPagination()
  }, [searchTerm])

  const { data: activeData, loading: loadingActive } = useQuery<
    MembershipListQuery,
    MembershipListQueryVariables
  >(MembershipListDocument, {
    variables: {
      slug,
      statuses: ['ok'],
      searchTerms: searchTerm.trim() || undefined,
      order: [
        { permission: 'ASC', user_firstname: 'ASC', user_lastname: 'ASC' },
      ],
      nbToFetch: activePageSize,
      afterCursor: activePagination.variables.afterCursor ?? undefined,
      beforeCursor: activePagination.variables.beforeCursor ?? undefined,
    },
    skip: activeTab !== CommunityMembersTabs.MEMBERS,
  })

  const { data: pendingData, loading: loadingPending } = useQuery<
    MembershipListQuery,
    MembershipListQueryVariables
  >(MembershipListDocument, {
    variables: {
      slug,
      statuses: ['pending', 'invited'],
      searchTerms: searchTerm.trim() || undefined,
      order: [{ createdAt: 'ASC' }],
      nbToFetch: pendingPageSize,
      afterCursor: pendingPagination.variables.afterCursor ?? undefined,
      beforeCursor: pendingPagination.variables.beforeCursor ?? undefined,
    },
    skip:
      activeTab !== CommunityMembersTabs.PENDING ||
      !community?.activeUserActions?.includes('manageMembers'),
  })

  const invitationsVariables =
    useMemo<CommunityMembersView_InvitationsQueryVariables>(
      () => ({
        id: circleId,
        userId: undefined,
        first: invitationsPagination.variables.beforeCursor
          ? undefined
          : invitationsPageSize,
        last: invitationsPagination.variables.beforeCursor
          ? invitationsPageSize
          : undefined,
        after: invitationsPagination.variables.afterCursor ?? undefined,
        before: invitationsPagination.variables.beforeCursor ?? undefined,
      }),
      [
        circleId,
        invitationsPageSize,
        invitationsPagination.variables.afterCursor,
        invitationsPagination.variables.beforeCursor,
      ]
    )

  const { data: invitationsData, loading: loadingInvitations } = useQuery<
    CommunityMembersView_InvitationsQuery,
    CommunityMembersView_InvitationsQueryVariables
  >(CommunityMembersView_InvitationsDocument, {
    variables: invitationsVariables,
    skip: activeTab !== CommunityMembersTabs.INVITATIONS,
  })

  if (loadingCommunity || !community) {
    return <FullScreenLoader />
  }

  const activeMemberships =
    activeData?.circleMemberships?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is MembershipList__MembershipFragment => !!node) ||
    []

  const currentUserMembership = activeMemberships.find(
    (m) => m.user.id === auth.user?.id
  )
  const currentUserPermission = currentUserMembership?.permission
  const currentUserId = auth.user?.id ?? undefined

  const pendingMemberships =
    pendingData?.circleMemberships?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is MembershipList__MembershipFragment => !!node) ||
    []

  const activePageInfo = activeData?.circleMemberships?.pageInfo
  const activeTotalCount = activeData?.circleMemberships?.totalCount || 0
  const pendingPageInfo = pendingData?.circleMemberships?.pageInfo
  const pendingTotalCount = pendingData?.circleMemberships?.totalCount || 0

  const invitationsConnection = invitationsData?.circle?.invitations
  const invitationsList: CommunityInvitationRow[] =
    invitationsConnection?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => !!node)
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
  const invitationsPageInfo = invitationsConnection?.pageInfo
  const invitationsTotalCount = invitationsConnection?.totalCount ?? 0

  const handleActivePageSizeChange = (newPageSize: number) => {
    setActivePageSize(newPageSize)
    activePagination.resetPagination()
  }

  const handlePendingPageSizeChange = (newPageSize: number) => {
    setPendingPageSize(newPageSize)
    pendingPagination.resetPagination()
  }

  const handleInvitationsPageSizeChange = (newPageSize: number) => {
    setInvitationsPageSize(newPageSize)
    invitationsPagination.resetPagination()
  }

  const handleTabChange = (tabKey: string) => {
    setActiveTab(tabKey as CommunityMembersTabs)
    activePagination.resetPagination()
    pendingPagination.resetPagination()
    invitationsPagination.resetPagination()
  }

  const showSearchAndViewToggle =
    activeTab === CommunityMembersTabs.MEMBERS ||
    activeTab === CommunityMembersTabs.PENDING

  const actions = showSearchAndViewToggle
    ? [
        {
          key: 'search',
          component: (
            <InputGroup
              startElement={<LuSearch />}
              flex="1"
              minW={{ base: '0', md: '200px' }}
              maxW={{ base: 'full', md: '300px' }}
            >
              <Input
                aria-label={t('communities.members.searchPlaceholder')}
                placeholder={t('communities.members.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </InputGroup>
          ),
        },
        {
          key: 'viewMode',
          component: (
            <BasculeAffichage viewMode={viewMode} onClick={setViewMode} />
          ),
        },
      ]
    : []

  const loading =
    (activeTab === CommunityMembersTabs.MEMBERS && loadingActive) ||
    (activeTab === CommunityMembersTabs.PENDING && loadingPending) ||
    (activeTab === CommunityMembersTabs.INVITATIONS && loadingInvitations)

  return (
    <>
      <MembersManagementShell
        metaTitle={t('communities.members.meta.title', { community })}
        title={t('communities.members.title')}
        description={t('communities.members.description')}
        tabs={visibleTabs}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        actions={actions}
        loading={loading}
        primaryAction={
          canManageUsers ? (
            <Button
              colorPalette="brand"
              onClick={() => setInviteModalOpen(true)}
            >
              <LuUserPlus />
              {t('communities.members.inviteButton')}
            </Button>
          ) : undefined
        }
      >
        <>
          {activeTab === CommunityMembersTabs.MEMBERS && (
            <Box>
              {mode !== ViewMode.Card ? (
                activeMemberships.length > 0 ? (
                  <CommunityMembersTable
                    enListe={mode === ViewMode.List}
                    memberships={activeMemberships}
                    currentUserPermission={currentUserPermission}
                    currentUserId={currentUserId}
                    communityName={community.name}
                  />
                ) : (
                  <Text color="fg.muted" py={6}>
                    {t('communities.show.users.empty')}
                  </Text>
                )
              ) : (
                <Box pt={{ base: 6, md: 8 }}>
                  <MembershipList
                    title="communities.show.users.ok.title"
                    circleSlug={slug}
                    statuses={['ok']}
                    order={[
                      {
                        permission: 'ASC',
                        user_firstname: 'ASC',
                        user_lastname: 'ASC',
                      },
                    ]}
                  />
                </Box>
              )}
              {activePageInfo && (
                <Pagination
                  pageInfo={activePageInfo}
                  totalCount={activeTotalCount}
                  pageSize={activePageSize}
                  onNextPage={activePagination.goToNextPage}
                  onPreviousPage={activePagination.goToPreviousPage}
                  onPageSizeChange={handleActivePageSizeChange}
                  pageSizeOptions={[10, 20, 50, 100]}
                />
              )}
            </Box>
          )}

          {activeTab === CommunityMembersTabs.PENDING && (
            <Box>
              {mode !== ViewMode.Card ? (
                pendingMemberships.length > 0 ? (
                  <CommunityMembersTable
                    enListe={mode === ViewMode.List}
                    memberships={pendingMemberships}
                    currentUserPermission={currentUserPermission}
                    currentUserId={currentUserId}
                    communityName={community.name}
                  />
                ) : (
                  <Text color="fg.muted" py={6}>
                    {t('communities.show.users.empty')}
                  </Text>
                )
              ) : (
                <Box pt={{ base: 6, md: 8 }}>
                  <MembershipList
                    title="communities.show.users.waiting.title"
                    circleSlug={slug}
                    statuses={['pending', 'invited']}
                    order={[{ createdAt: 'ASC' }]}
                  />
                </Box>
              )}
              {pendingPageInfo && (
                <Pagination
                  pageInfo={pendingPageInfo}
                  totalCount={pendingTotalCount}
                  pageSize={pendingPageSize}
                  onNextPage={pendingPagination.goToNextPage}
                  onPreviousPage={pendingPagination.goToPreviousPage}
                  onPageSizeChange={handlePendingPageSizeChange}
                  pageSizeOptions={[10, 20, 50, 100]}
                />
              )}
            </Box>
          )}

          {activeTab === CommunityMembersTabs.INVITATIONS && (
            <Box>
              {invitationsList.length > 0 ? (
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
              )}
              {invitationsPageInfo && (
                <Pagination
                  pageInfo={invitationsPageInfo}
                  totalCount={invitationsTotalCount}
                  pageSize={invitationsPageSize}
                  onNextPage={invitationsPagination.goToNextPage}
                  onPreviousPage={invitationsPagination.goToPreviousPage}
                  onPageSizeChange={handleInvitationsPageSizeChange}
                  pageSizeOptions={[10, 20, 50, 100]}
                />
              )}
            </Box>
          )}
        </>
      </MembersManagementShell>

      {inviteModalIsOpen && (
        <InvitationFormDialog
          inviteModalIsOpen={inviteModalIsOpen}
          setInviteModalOpen={setInviteModalOpen}
          community={community}
        />
      )}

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
          communityName={community.name}
        />
      )}
    </>
  )
}

export const CommunityMembersPage = withCommunityProvider(CommunityMembers)

export const CommunityMembersView = withCommunityProvider(
  // @ts-expect-error
  inContextualUserSpace((_props: WithUserProps) => <CommunityMembers />)
)
