import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  ButtonGroup,
  Container,
  Flex,
  Group,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FaBox,
  FaChartLine,
  FaEnvelope,
  FaFire,
  FaPlus,
  FaUserAstronaut,
  FaUserPlus,
} from 'react-icons/fa'
import { LuPowerOff } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { PrimaryButton } from '@/components/atoms/Button'
import { SplitButton } from '@/components/atoms/Button/SplitButton'
import { Heading } from '@/components/atoms/Heading'
import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { JoinCircleButton } from '@/components/molecules/Circles/JoinCircleButton/JoinCircleButton'
import { InvitationFormDialog } from '@/components/molecules/Form/AccountManagement/User/InvitationForm/InvitationFormDialog'
import { NewCommunityMaterialModal } from '@/components/molecules/Form/Circles/CircleForm/NewCommunityMaterialModal'
import { NewSubCommunityModal } from '@/components/molecules/Form/Circles/CircleForm/NewSubCommunityModal'
import { PageHeaderWithActions } from '@/components/molecules/PageHeader/PageHeaderWithActions'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogActionTrigger,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { CommunityCreatedNextSteps } from '@/components/views/circles/CommunityCreatedNextSteps'
import { CommunityList } from '@/components/views/circles/CommunityList'
import { CommunityMaterialsList } from '@/components/views/circles/CommunityMaterialsList'
import { CommunityNotFoundState } from '@/components/views/circles/CommunityNotFoundState'
import { isRefusedOrMissing } from '@/components/views/pooling/show/MaterialRestrictedState'
import {
  CommunitiesShowView_CancelMembershipDocument,
  CommunitiesShowView_JoinManagedCommunityDocument,
  CommunityMaterialsList_CommunityHierarchyDocument,
  CommunityMaterialsListDocument,
  CommunityShowView_CommunityDocument,
  CommunityShowView_CommunityFragment,
  LeaveCircleMembershipDocument,
  NetworkPermissionType,
} from '@/graphql/api/generated'
import { CommunitiesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate, useParams } from '@/routing'

export const CommunitiesShowView = () => {
  const { t } = useTranslation()
  const params = useParams()
  if (!params.slug) {
    throw new Error('circle slug is required')
  }

  const [inviteModalIsOpen, setInviteModalOpen] = useState(false)
  const [newMaterialModalIsOpen, setNewMaterialModalIsOpen] = useState(false)
  const [newSubCommunityModalIsOpen, setNewSubCommunityModalIsOpen] =
    useState(false)
  const [quitConfirmOpen, setQuitConfirmOpen] = useState(false)
  const auth = useAuth()
  const { error, data, loading } = useQuery(
    CommunityShowView_CommunityDocument,
    {
      variables: {
        id: generatePath(CommunitiesRoutes.IRI, { slug: params.slug }),
        statuses: ['ok'],
        currentUserStatuses: ['ok', 'pending', 'invited'],
        currentUserSlug: auth.user?.slug ?? undefined,
        withCurrentUserMemberships: !!auth.user?.slug,
      },
    }
  )
  const navigate = useNavigate()
  const client = useApolloClient()
  const circle = data?.circle
  const currentUserMembershipFromActive = circle?.memberships?.edges?.find(
    (edge: { node?: { user: { id: string } } | null } | null) =>
      edge?.node?.user.id === auth.user?.id
  )
  const currentUserMembershipFromAllStatuses =
    circle?.currentUserMemberships?.edges?.find(
      (edge: { node?: { user: { id: string } } | null } | null) =>
        edge?.node?.user.id === auth.user?.id
    )
  const currentUserMembership =
    currentUserMembershipFromActive ?? currentUserMembershipFromAllStatuses
  const isCommunityMember = currentUserMembership?.node?.status === 'ok'
  const isNetworkAdminOrOwner = Boolean(
    circle?.networks?.edges?.some((networkEdge) =>
      networkEdge?.node?.networkMemberships?.edges?.some((membershipEdge) => {
        const membership = membershipEdge?.node
        if (!membership || membership.user.id !== auth.user?.id) {
          return false
        }
        return (
          membership.permission === NetworkPermissionType.Owner ||
          membership.permission === NetworkPermissionType.Administrator
        )
      })
    )
  )
  // Nos Communs patch (10 December 2026): the API lists a community's material to its
  // members and to its networks' managers only (seeing = being able to borrow).
  const canViewCommunityMaterials = isCommunityMember || isNetworkAdminOrOwner
  const [leaveCircleMembership] = useMutation(LeaveCircleMembershipDocument)
  const [cancelMembershipRequest, { loading: cancelMembershipLoading }] =
    useMutation(CommunitiesShowView_CancelMembershipDocument, {
      update() {
        refetchActiveApolloQueries(client)
      },
    })
  const [joinManagedCommunity, { loading: joinManagedCommunityLoading }] =
    useMutation(CommunitiesShowView_JoinManagedCommunityDocument, {
      update() {
        refetchActiveApolloQueries(client)
      },
    })
  const quitDialogBg = useColorModeValue('white', 'gray.800')
  const canCancelMembershipRequest =
    circle?.activeUserActions.includes('cancel') &&
    (currentUserMembership?.node?.statusTransitionAvailables?.includes(
      'cancel'
    ) ||
      currentUserMembership?.node?.status === 'pending')

  // Get hierarchy for materials query
  const { data: hierarchyData } = useQuery(
    CommunityMaterialsList_CommunityHierarchyDocument,
    {
      variables: {
        slug: circle?.slug || '',
      },
      skip: !circle?.slug,
    }
  )

  // Get total count of materials from the query
  const { data: materialsData } = useQuery(CommunityMaterialsListDocument, {
    variables: {
      circleSlugs: [
        ...(hierarchyData?.parentsCircles?.map((_circle) => _circle.slug!) ||
          []),
        circle?.slug || '',
      ],
      searchTerms: '',
      nbToFetch: 1,
    },
    skip:
      !canViewCommunityMaterials || !circle || !hierarchyData?.parentsCircles,
    fetchPolicy: 'cache-first',
  })

  const materialsCount = materialsData?.searchMaterials?.totalCount || 0

  return (
    (circle && (
      <>
        <Meta
          title={t('communities.show.meta.title', {
            community: circle,
          })}
        />

        <PageHeaderWithActions
          {...{
            tagLine: circle.networks?.edges?.[0]?.node?.subscription?.plan && (
              <>
                <FaFire />{' '}
                {circle.networks.edges[0].node.subscription.plan.name}
              </>
            ),
            title: (
              <Flex gap={3} alignItems="center" mb={5}>
                <CircleLogo circle={circle} size="xl" />

                <Stack gap={1}>
                  <HStack gap={2} alignItems="center">
                    {circle.name}
                    {circle.isDemo ? (
                      <Badge colorPalette="orange" variant="subtle" size="sm">
                        {t('networks.demo.communityBadge')}
                      </Badge>
                    ) : null}
                    <InsuranceCertificateBadge
                      insuranceCertificate={
                        (circle as any).insuranceCertificateDocument
                      }
                    />
                  </HStack>
                  {circle.parents?.edges && (
                    <Text textStyle={'sm'}>
                      {circle.parents?.edges &&
                        circle.parents.edges.length > 0 && (
                          <CommunityList
                            communities={(circle.parents.edges ?? [])
                              .map((edge) => edge?.node)
                              .filter(
                                (
                                  node
                                ): node is CommunityShowView_CommunityFragment =>
                                  node != null
                              )}
                          />
                        )}
                    </Text>
                  )}
                </Stack>
              </Flex>
            ),
            badges: (
              <HStack gap={2}>
                {circle.indexable ? (
                  <Badge size="md" colorPalette="gray" fontWeight="medium">
                    {t('communities.card.indexable')}
                  </Badge>
                ) : (
                  <Badge size="md" colorPalette="brand" fontWeight="medium">
                    {t('communities.form.hidden.label')}
                  </Badge>
                )}
              </HStack>
            ),
            metrics: (
              <>
                <HStack>
                  <FaUserAstronaut />
                  {t('communities.card.members.numberOfMembers', {
                    count: circle.memberships?.edges?.length,
                  })}
                </HStack>
                {canViewCommunityMaterials && (
                  <HStack>
                    <FaBox />
                    {t('communities.card.members.numberOfMaterials', {
                      count: materialsCount,
                    })}
                  </HStack>
                )}
              </>
            ),
            description: circle.description,
            link: circle.website,

            actions: (
              <HStack gap="4">
                {circle.activeUserActions.length > 0 &&
                  circle.activeUserActions.map(
                    (action: string) =>
                      (action === 'edit' && circle && (
                        <SplitButton
                          colorPalette="brand"
                          size="sm"
                          variant="solid"
                          buttonLabel={t(
                            'communities.my_communities.index.table.manage'
                          )}
                          primaryTo={generatePath(CommunitiesRoutes.Edit, {
                            slug: circle.slug,
                          })}
                          menuItems={[
                            {
                              value: 'new-material',
                              label: (
                                <Flex gap={2} alignItems="center">
                                  <FaPlus />
                                  {t(
                                    'communities.my_communities.show.actions.newMaterial'
                                  )}
                                </Flex>
                              ),
                              onClick: () => setNewMaterialModalIsOpen(true),
                            },
                            {
                              value: 'invite-user',
                              label: (
                                <Flex gap={2} alignItems="center">
                                  <FaEnvelope />
                                  {t(
                                    'communities.my_communities.show.actions.inviteUser'
                                  )}
                                </Flex>
                              ),
                              onClick: () => setInviteModalOpen(true),
                            },
                            {
                              value: 'create-sub-community',
                              label: (
                                <Flex gap={2} alignItems="center">
                                  <FaPlus />
                                  {t(
                                    'communities.my_communities.show.actions.createSubCommunity'
                                  )}
                                </Flex>
                              ),
                              onClick: () =>
                                setNewSubCommunityModalIsOpen(true),
                            },
                            ...(circle.activeUserActions.includes(
                              'accessDashboard'
                            )
                              ? [
                                  {
                                    value: 'access-dashboard',
                                    label: (
                                      <Flex gap={2} alignItems="center">
                                        <FaChartLine />
                                        {t(
                                          'communities.my_communities.show.actions.accessDashboard'
                                        )}
                                      </Flex>
                                    ),
                                    onClick: () =>
                                      navigate(
                                        generatePath(
                                          CommunitiesRoutes.Dashboard,
                                          {
                                            slug: circle.slug,
                                          }
                                        )
                                      ),
                                  },
                                ]
                              : []),
                            ...(circle.activeUserActions.includes('leave') &&
                            currentUserMembership?.node &&
                            currentUserMembership.node.user.id ===
                              auth.user?.id &&
                            !['pending', 'invited'].includes(
                              currentUserMembership.node.status
                            )
                              ? [
                                  {
                                    value: 'quit',
                                    label: (
                                      <Flex gap={2} alignItems="center">
                                        <LuPowerOff />
                                        {t(
                                          'communities.show.actions.quit.button'
                                        )}
                                      </Flex>
                                    ),
                                    onClick: () => setQuitConfirmOpen(true),
                                    destructive: true,
                                  },
                                ]
                              : []),
                          ]}
                        />
                      )) ||
                      (action === 'join' && (
                        <PrimaryButton
                          key={`join-managed-button-${circle.id}`}
                          loading={joinManagedCommunityLoading}
                          onClick={async () => {
                            try {
                              await joinManagedCommunity({
                                variables: {
                                  input: { circle: circle.id },
                                },
                              })
                              toast.success(
                                t(
                                  'toasts:communities.show.actions.joinManaged.success'
                                )
                              )
                            } catch {
                              toast.error(
                                t(
                                  'toasts:communities.show.actions.joinManaged.error'
                                )
                              )
                            }
                          }}
                        >
                          <FaUserPlus />
                          {t('communities.show.actions.joinManaged.button')}
                        </PrimaryButton>
                      )) ||
                      (action === 'cancel' && (
                        <Button
                          key={`cancel-request-button-${circle.id}`}
                          colorPalette="red"
                          variant="outline"
                          onClick={async () => {
                            if (!currentUserMembership?.node?.id) return
                            try {
                              await cancelMembershipRequest({
                                variables: {
                                  id: currentUserMembership.node.id,
                                },
                              })
                              toast.success(
                                t(
                                  'toasts:communities.show.actions.cancel.success'
                                )
                              )
                            } catch (cancelError) {
                              toast.error(
                                t(
                                  'toasts:communities.show.actions.cancel.error'
                                )
                              )
                            }
                          }}
                          disabled={
                            !canCancelMembershipRequest ||
                            cancelMembershipLoading
                          }
                        >
                          {t('communities.show.actions.cancel.button')}
                        </Button>
                      )) ||
                      (action === 'leave' &&
                        !circle.activeUserActions.includes('edit') &&
                        currentUserMembership?.node &&
                        currentUserMembership.node.user.id === auth.user?.id &&
                        !['pending', 'invited'].includes(
                          currentUserMembership.node.status
                        ) && (
                          <Button
                            key={`leave-button-${circle.id}`}
                            colorPalette="red"
                            variant="outline"
                            onClick={() => setQuitConfirmOpen(true)}
                          >
                            <LuPowerOff />
                            {t('communities.show.actions.quit.button')}
                          </Button>
                        ))
                  )}

                {!circle.activeUserActions.length && !auth.user && (
                  <Button
                    onClick={() => {
                      toast.info(t('global:please.login'))
                      navigate(UserRoutes.Login, {
                        state: {
                          from: generatePath(CommunitiesRoutes.Show, {
                            slug: circle.slug,
                          }),
                        },
                      })
                    }}
                  >
                    {t('communities.show.actions.askToJoin.button')}
                  </Button>
                )}
                {!circle.activeUserActions.length &&
                  auth.user &&
                  (circle.indexable ? (
                    <JoinCircleButton circle={circle} />
                  ) : (
                    // Nos Communs (chantier 4) : on n'entre que par invitation.
                    <Text fontSize="sm" color="fg.muted">
                      {t('communities.show.invitationOnly')}
                    </Text>
                  ))}
              </HStack>
            ),
          }}
        />
        <CommunityCreatedNextSteps
          slug={circle.slug}
          canManage={circle.activeUserActions.includes('edit')}
          onInvite={() => setInviteModalOpen(true)}
          onAddMaterial={() => setNewMaterialModalIsOpen(true)}
        />
        <Container maxW="6xl" mb={{ base: '16', md: '24' }}>
          {circle.children?.edges && circle.children?.edges?.length > 0 && (
            <CommunityList
              communities={(circle.children.edges ?? [])
                .map((edge) => edge?.node)
                .filter(
                  (node): node is CommunityShowView_CommunityFragment =>
                    node != null
                )}
            />
          )}
        </Container>
        <CommunityMaterialsList
          circle={circle}
          previewOnly={!canViewCommunityMaterials}
          canShowEmptyCreateMessage={canViewCommunityMaterials}
        />
        {inviteModalIsOpen && (
          <InvitationFormDialog
            {...{
              inviteModalIsOpen,
              setInviteModalOpen,
              community: circle,
            }}
          />
        )}
        {newMaterialModalIsOpen && (
          <NewCommunityMaterialModal
            {...{
              newMaterialModalIsOpen,
              setNewMaterialModalIsOpen,
              community: circle,
            }}
          />
        )}
        {newSubCommunityModalIsOpen && (
          <NewSubCommunityModal
            {...{
              newSubCommunityModalIsOpen,
              setNewSubCommunityModalIsOpen,
              community: circle,
            }}
          />
        )}
        <DialogRoot
          lazyMount
          open={quitConfirmOpen}
          onOpenChange={(e: { open: boolean }) => setQuitConfirmOpen(e.open)}
          placement="center"
          closeOnEscape={true}
        >
          <DialogContent bg={quitDialogBg} zIndex={1600}>
            <DialogHeader>
              <Heading size="lg" fontWeight="bold">
                {t('communities.show.actions.quit.confirmTitle')}
              </Heading>
            </DialogHeader>
            <DialogCloseTrigger />
            <DialogBody>
              {t('communities.show.actions.quit.confirm', {
                name: circle.name,
              })}
            </DialogBody>
            <DialogFooter>
              <Group>
                <DialogActionTrigger asChild>
                  <Button variant="outline">{t('global:cancel')}</Button>
                </DialogActionTrigger>
                <Button
                  colorPalette="red"
                  onClick={async () => {
                    if (!currentUserMembership?.node?.id) return
                    try {
                      await leaveCircleMembership({
                        variables: {
                          id: currentUserMembership.node.id,
                        },
                      })
                      setQuitConfirmOpen(false)
                      toast.success(
                        t('communities.show.actions.quit.success', {
                          name: circle.name,
                        })
                      )
                      // Defer navigation until the modal close transition/cleanup
                      // has run, otherwise the router.push is silently cancelled
                      // (see ForkButton).
                      setTimeout(() => {
                        navigate(CommunitiesRoutes.MyCommunities)
                      }, 150)
                    } catch {
                      toast.error(t('communities.show.actions.quit.error'))
                    }
                  }}
                >
                  {t('communities.show.actions.quit.button')}
                </Button>
              </Group>
            </DialogFooter>
          </DialogContent>
        </DialogRoot>
      </>
    )) ||
    (error && isRefusedOrMissing(error) && <CommunityNotFoundState />) ||
    (!loading && !error && !circle && <CommunityNotFoundState />) ||
    (error && <p>{t('global:error')}</p>) || <FullScreenLoader />
  )
}
