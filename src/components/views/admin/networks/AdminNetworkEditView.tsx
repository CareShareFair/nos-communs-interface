import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Alert,
  Box,
  Button,
  Card,
  Container,
  HStack,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react'
import React, { useCallback, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft, LuEye } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { UserPermissionSelect } from '@/components/molecules/Admin/UserPermissionSelect'
import { BulkEntitySelector } from '@/components/molecules/BulkEntitySelector'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import {
  AdminNetworkEditView_CirclesDocument,
  AdminNetworkEditView_CirclesQuery,
  AdminNetworkEditView_CirclesQueryVariables,
  AdminNetworkEditView_NetworkDocument,
  AdminNetworkEditView_NetworkQuery,
  AdminNetworkEditView_NetworkQueryVariables,
  AdminNetworkEditView_SelectedCirclesDocument,
  AdminNetworkEditView_SelectedCirclesQuery,
  AdminNetworkEditView_SelectedCirclesQueryVariables,
  AdminNetworkEditView_SelectedMembershipsDocument,
  AdminNetworkEditView_SelectedMembershipsQuery,
  AdminNetworkEditView_SelectedMembershipsQueryVariables,
  AdminNetworkEditView_UpdateDocument,
  AdminNetworkEditView_UsersDocument,
  AdminNetworkEditView_UsersQuery,
  AdminNetworkEditView_UsersQueryVariables,
  NetworkPermissionType,
} from '@/graphql/api/generated'
import { useBulkEntitySelector } from '@/hooks/useBulkEntitySelector'
import {
  AdminRoutes,
  CommunitiesRoutes,
  NetworksRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate, useParams } from '@/routing'
import { Base64File, base64ToFile, fileToBase64 } from '@/utils/image'

import { isForbiddenApolloError } from './networkAdmin.utils'

type NetworkFormValues = {
  name: string
  description?: string
  logo?: Base64File
}

type CircleConnectionEdge = NonNullable<
  NonNullable<AdminNetworkEditView_CirclesQuery['adminCircles']>['edges']
>[number]
type CircleItem = NonNullable<CircleConnectionEdge['node']>

type UserConnectionEdge = NonNullable<
  NonNullable<AdminNetworkEditView_UsersQuery['adminUsers']>['edges']
>[number]
type UserItem = NonNullable<UserConnectionEdge['node']>

type MembershipPermission = `${NetworkPermissionType}`

type SelectedMemberItem = UserItem & {
  permission: MembershipPermission
  membershipId?: string
}

export const AdminNetworkEditView = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const initializedRef = useRef(false)
  const saveButtonContainerRef = useRef<HTMLDivElement | null>(null)
  const [showFloatingSaveBar, setShowFloatingSaveBar] = React.useState(false)
  const [logoPreview, setLogoPreview] = React.useState<string | false>(false)
  const [removeLogo, setRemoveLogo] = React.useState(false)
  const getCircleId = useCallback((item: CircleItem) => item.id, [])
  const getMemberId = useCallback((item: SelectedMemberItem) => item.id, [])

  const { data, loading, error } = useQuery<
    AdminNetworkEditView_NetworkQuery,
    AdminNetworkEditView_NetworkQueryVariables
  >(AdminNetworkEditView_NetworkDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug: slug || '' }),
      disabled: true,
    },
    skip: !slug,
  })
  const network = data?.admin_itemNetwork
  useAssistantPageContext({
    kind: 'network',
    id: network?._Id,
    label: network?.name,
  })

  const circlesSelector = useBulkEntitySelector<CircleItem>({
    getItemId: getCircleId,
    canSelectItem: (item, context) => {
      const seatsLimit = data?.admin_itemNetwork?.subscription?.seats
      if (seatsLimit == null) return { allowed: true }
      const alreadySelected = context.selectedItems.some(
        (selectedItem) => selectedItem.id === item.id
      )
      if (alreadySelected) return { allowed: true }
      if (context.selectedItems.length >= seatsLimit) {
        return {
          allowed: false,
          reason: t('toasts:networks.communities.seats.error', {
            count: seatsLimit,
          }),
        }
      }
      return { allowed: true }
    },
  })

  const membersSelector = useBulkEntitySelector<SelectedMemberItem>({
    getItemId: getMemberId,
    canSelectItem: (item, context) => {
      const seatsLimit = data?.admin_itemNetwork?.subscription?.seats
      if (!seatsLimit) return { allowed: true }
      const alreadySelected = context.selectedItems.some(
        (selectedItem) => selectedItem.id === item.id
      )
      if (alreadySelected) return { allowed: true }
      if (context.selectedItems.length >= seatsLimit) {
        return {
          allowed: false,
          reason: t('admin:networks.edit.members.limitError', {
            count: seatsLimit,
          }),
        }
      }
      return { allowed: true }
    },
  })

  const { data: circlesData, loading: circlesLoading } = useQuery<
    AdminNetworkEditView_CirclesQuery,
    AdminNetworkEditView_CirclesQueryVariables
  >(AdminNetworkEditView_CirclesDocument, {
    variables: {
      first: circlesSelector.pageSize,
      after: circlesSelector.afterCursor,
      before: circlesSelector.beforeCursor,
      searchTerms: circlesSelector.debouncedSearch || undefined,
      excludeIds: circlesSelector.selectedItems.map((item) => item.id),
    },
    skip: !network?.id,
  })

  const { data: usersData, loading: usersLoading } = useQuery<
    AdminNetworkEditView_UsersQuery,
    AdminNetworkEditView_UsersQueryVariables
  >(AdminNetworkEditView_UsersDocument, {
    variables: {
      first: membersSelector.pageSize,
      after: membersSelector.afterCursor,
      before: membersSelector.beforeCursor,
      searchTerms: membersSelector.debouncedSearch || undefined,
      excludeIds: membersSelector.selectedItems.map((item) => item.id),
    },
    skip: !network?.id,
  })

  const apolloClient = useApolloClient()

  const [updateNetwork, { loading: updateLoading }] = useMutation(
    AdminNetworkEditView_UpdateDocument
  )

  const availableCircles = useMemo(
    () =>
      circlesData?.adminCircles?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is CircleItem => Boolean(node)) || [],
    [circlesData?.adminCircles?.edges]
  )
  const availableUsers = useMemo(
    () =>
      usersData?.adminUsers?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is UserItem => Boolean(node))
        .map((user): SelectedMemberItem => ({
          ...user,
          permission: 'Administrator',
        })) || [],
    [usersData?.adminUsers?.edges]
  )
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<NetworkFormValues>({
    defaultValues: {
      name: network?.name || '',
      description: network?.description || '',
      logo: undefined,
    },
  })
  const logo = watch('logo')
  const networkId = network?.id
  const communitiesSeatsLimit = network?.subscription?.seats
  const isCommunitiesLimitReached =
    communitiesSeatsLimit != null &&
    circlesSelector.selectedItems.length >= communitiesSeatsLimit

  React.useEffect(() => {
    if (!networkId) return
    reset({
      name: network?.name || '',
      description: network?.description || '',
      logo: undefined,
    })
  }, [networkId, network?.name, network?.description, reset])

  React.useEffect(() => {
    if (!networkId) return
    if (initializedRef.current) return

    let isCancelled = false

    const loadSelectedData = async () => {
      const allSelectedCircles: CircleItem[] = []
      let circlesAfterCursor: string | undefined
      let hasNextCirclesPage = true

      while (hasNextCirclesPage) {
        const response = await apolloClient.query<
          AdminNetworkEditView_SelectedCirclesQuery,
          AdminNetworkEditView_SelectedCirclesQueryVariables
        >({
          query: AdminNetworkEditView_SelectedCirclesDocument,
          variables: {
            networkId,
            first: circlesSelector.pageSize,
            afterCursor: circlesAfterCursor,
          },
          fetchPolicy: 'network-only',
        })

        const connection = response.data?.adminCircles
        const pageItems =
          connection?.edges
            ?.map((edge) => edge?.node)
            .filter((node): node is CircleItem => Boolean(node)) || []
        allSelectedCircles.push(...pageItems)

        hasNextCirclesPage = Boolean(connection?.pageInfo.hasNextPage)
        circlesAfterCursor = connection?.pageInfo.endCursor || undefined
      }

      const allSelectedMembers: SelectedMemberItem[] = []
      let membersAfterCursor: string | undefined
      let hasNextMembersPage = true

      while (hasNextMembersPage) {
        const response = await apolloClient.query<
          AdminNetworkEditView_SelectedMembershipsQuery,
          AdminNetworkEditView_SelectedMembershipsQueryVariables
        >({
          query: AdminNetworkEditView_SelectedMembershipsDocument,
          variables: {
            networkId,
            first: membersSelector.pageSize,
            afterCursor: membersAfterCursor,
          },
          fetchPolicy: 'network-only',
        })

        const connection = response.data?.adminNetworkMemberships
        const pageItems =
          connection?.edges
            ?.map((edge) => edge?.node)
            .filter((node): node is NonNullable<typeof node> => Boolean(node))
            .map((membership): SelectedMemberItem => ({
              ...membership.user,
              membershipId: membership.id,
              permission: membership.permission as MembershipPermission,
            })) || []

        allSelectedMembers.push(...pageItems)
        hasNextMembersPage = Boolean(connection?.pageInfo.hasNextPage)
        membersAfterCursor = connection?.pageInfo.endCursor || undefined
      }

      if (isCancelled) return
      circlesSelector.setSelectedItems(allSelectedCircles)
      membersSelector.setSelectedItems(allSelectedMembers)
      initializedRef.current = true
    }

    void loadSelectedData()

    return () => {
      isCancelled = true
    }
  }, [
    apolloClient,
    circlesSelector.pageSize,
    circlesSelector.setSelectedItems,
    membersSelector.pageSize,
    membersSelector.setSelectedItems,
    networkId,
  ])

  React.useEffect(() => {
    if (network?.squareIcon?.contentUrl && !logoPreview) {
      setLogoPreview(network.squareIcon.contentUrl)
    }
  }, [network?.squareIcon?.contentUrl, logoPreview])

  React.useEffect(() => {
    if (!circlesSelector.error) return
    toast.error(circlesSelector.error)
  }, [circlesSelector.error])

  const handleLogoChange = useCallback(
    (file: File, closeModal: () => void) => {
      fileToBase64(file).then((base64File) => {
        setValue('logo', base64File)
        setLogoPreview(base64File.base64)
        setRemoveLogo(false)
        closeModal()
      })
    },
    [setValue]
  )

  const handleLogoDelete = useCallback(() => {
    setValue('logo', undefined)
    setLogoPreview(false)
    setRemoveLogo(true)
  }, [setValue])

  const onSubmit = useCallback(
    async (values: NetworkFormValues) => {
      if (!network) return

      const circlesIris = circlesSelector.selectedItems.map((circle) =>
        generatePath(CommunitiesRoutes.IRI, { slug: circle.slug })
      )
      const networkMemberships = membersSelector.selectedItems.map(
        (membership) => {
          // MembershipPermission is `${NetworkPermissionType}` (the enum's string
          // values), so each value is a valid enum member — narrow it to the enum
          // the nested input expects.
          const payload = {
            user: membership.id,
            permission: membership.permission as NetworkPermissionType,
          } as {
            user: string
            permission: NetworkPermissionType
            id?: string
          }

          if (membership.membershipId) {
            payload.id = membership.membershipId
          }

          return payload
        }
      )

      try {
        const result = await updateNetwork({
          variables: {
            input: {
              id: network.id,
              name: values.name,
              description: values.description || undefined,
              // The square mark, not the composed lockup that now lives in `logo`. See
              // InformationFormBlock for why the two must not be confused.
              squareIcon: logo ? base64ToFile(logo) : undefined,
              removeSquareIcon: removeLogo || undefined,
              circles: circlesIris,
              networkMemberships,
            },
          },
        })

        const nextSlug =
          result.data?.updateNetwork?.network?.slug || network.slug
        toast.success(t('admin:networks.edit.success'))
        if (nextSlug !== slug) {
          navigate(generatePath(AdminRoutes.NetworkEdit, { slug: nextSlug }))
        }
      } catch (submitError) {
        if (isForbiddenApolloError(submitError as any)) {
          toast.error(t('admin:networks.forbidden'))
        } else {
          toast.error(t('admin:networks.edit.error'))
        }
      }
    },
    [
      circlesSelector.selectedItems,
      logo,
      membersSelector.selectedItems,
      navigate,
      network,
      removeLogo,
      slug,
      t,
      updateNetwork,
    ]
  )

  const updateMemberPermission = useCallback(
    (memberId: string, permission: MembershipPermission) => {
      membersSelector.setSelectedItems(
        membersSelector.selectedItems.map((item) =>
          item.id === memberId ? { ...item, permission } : item
        )
      )
    },
    [membersSelector]
  )

  React.useEffect(() => {
    const observedElement = saveButtonContainerRef.current
    if (!observedElement) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowFloatingSaveBar(!entry.isIntersecting)
      },
      {
        root: null,
        threshold: 0.1,
      }
    )

    observer.observe(observedElement)
    return () => observer.disconnect()
  }, [loading, network?.id])

  if (loading) return <FullScreenLoader />

  if (error || !network) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="red.500">
          {isForbiddenApolloError(error)
            ? t('admin:networks.forbidden')
            : t('admin:networks.loadError')}
        </Text>
      </Container>
    )
  }

  return (
    <>
      <Meta title={`${t('admin:networks.edit.title')} - ${network.name}`} />
      <AdminPageHeader
        title={`${t('admin:actions.edit')} ${network.name}`}
        subtitle={t('admin:networks.edit.subtitle')}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={AdminRoutes.Networks}>
                <LuArrowLeft />
                {t('admin:actions.back')}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link
                to={generatePath(AdminRoutes.NetworkDetail, {
                  slug: network.slug,
                })}
              >
                <LuEye />
                {t('admin:networks.actions.viewDetail')}
              </Link>
            </Button>
          </>
        }
      />

      <Container maxW="full" py="8">
        <form id="admin-network-edit-form" onSubmit={handleSubmit(onSubmit)}>
          <Stack gap="6">
            <Card.Root>
              <Card.Body>
                <Stack gap="4">
                  <Field
                    label={t('admin:networks.fields.name')}
                    invalid={!!errors.name}
                    errorText={errors.name?.message}
                  >
                    <Input
                      {...register('name', {
                        required: t('admin:networks.validation.nameRequired'),
                      })}
                    />
                  </Field>
                  <Field label={t('admin:networks.fields.description')}>
                    <Textarea {...register('description')} rows={6} />
                  </Field>
                  <Field label={t('admin:networks.fields.logo')}>
                    <ImageDropzoneForm
                      onFileChange={handleLogoChange}
                      onDelete={handleLogoDelete}
                      preview={logoPreview}
                      aspectRatio={1}
                      maxFiles={1}
                    />
                  </Field>
                </Stack>
              </Card.Body>
            </Card.Root>

            <Card.Root>
              <Card.Body>
                <Stack gap="4">
                  {isCommunitiesLimitReached && (
                    <Alert.Root status="warning">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Title>
                          {t(
                            'admin:networks.edit.communities.seatsLimitReachedTitle'
                          )}
                        </Alert.Title>
                        <Alert.Description>
                          {t(
                            'admin:networks.edit.communities.seatsLimitReachedDescription',
                            {
                              count: communitiesSeatsLimit,
                            }
                          )}
                        </Alert.Description>
                      </Alert.Content>
                      <Button variant="outline" size="xs" asChild>
                        <Link
                          to={
                            network?.subscription?.id
                              ? generatePath(
                                  AdminRoutes.NetworkSubscriptionDetail,
                                  {
                                    id: network.subscription.id,
                                  }
                                )
                              : AdminRoutes.NetworkSubscriptions
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t(
                            'admin:networks.edit.communities.manageSubscription'
                          )}
                        </Link>
                      </Button>
                    </Alert.Root>
                  )}

                  <BulkEntitySelector<CircleItem>
                    availableItems={availableCircles}
                    selectedItems={circlesSelector.selectedItems}
                    getItemId={(item) => item.id}
                    isItemSelected={(item) => circlesSelector.isSelected(item)}
                    onToggleItem={circlesSelector.toggleItem}
                    onAddAllVisible={() =>
                      circlesSelector.addAllVisible(availableCircles)
                    }
                    onRemoveItem={circlesSelector.removeItem}
                    onClearSelected={circlesSelector.clearSelected}
                    searchValue={circlesSelector.search}
                    onSearchChange={circlesSelector.setSearch}
                    isLoading={circlesLoading}
                    availablePageInfo={circlesData?.adminCircles?.pageInfo}
                    availableTotalCount={
                      circlesData?.adminCircles?.totalCount || 0
                    }
                    pageSize={circlesSelector.pageSize}
                    onNextPage={circlesSelector.goToNextPage}
                    onPreviousPage={circlesSelector.goToPreviousPage}
                    onPageSizeChange={circlesSelector.setPageSize}
                    pageSizeOptions={[10, 20, 50, 100]}
                    error={undefined}
                    availableTitle={t(
                      'admin:networks.edit.communities.availableTitle'
                    )}
                    selectedTitle={t(
                      'admin:networks.edit.communities.selectedTitle',
                      {
                        count: circlesSelector.selectedItems.length,
                      }
                    )}
                    searchPlaceholder={t(
                      'admin:networks.edit.communities.searchPlaceholder'
                    )}
                    addAllVisibleLabel={t(
                      'admin:networks.bulkSelector.addAllVisible'
                    )}
                    clearSelectedLabel={t(
                      'admin:networks.bulkSelector.clearSelected'
                    )}
                    emptyAvailableLabel={t(
                      'admin:networks.edit.communities.emptyAvailable'
                    )}
                    emptySelectedLabel={t(
                      'admin:networks.edit.communities.emptySelected'
                    )}
                    renderAvailableItem={(item, props) => (
                      <HStack justify="space-between">
                        <HStack>
                          <CircleLogo circle={item} size="2xs" />
                          <Box>
                            <Text fontWeight="medium">{item.name}</Text>
                            <Text fontSize="sm" color="fg.muted">
                              {item.slug}
                            </Text>
                          </Box>
                        </HStack>
                        <Text fontSize="xs" color="fg.muted">
                          {props.isSelected
                            ? t('admin:networks.bulkSelector.selectedBadge')
                            : t('admin:networks.bulkSelector.clickToSelect')}
                        </Text>
                      </HStack>
                    )}
                    renderSelectedItem={(item, props) => (
                      <HStack justify="space-between">
                        <HStack>
                          <CircleLogo circle={item} size="2xs" />
                          <Box>
                            <Text fontWeight="medium">{item.name}</Text>
                            <Text fontSize="sm" color="fg.muted">
                              {item.slug}
                            </Text>
                          </Box>
                        </HStack>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={props.onRemove}
                        >
                          {t('admin:networks.bulkSelector.remove')}
                        </Button>
                      </HStack>
                    )}
                  />
                </Stack>
              </Card.Body>
            </Card.Root>

            <Card.Root>
              <Card.Body>
                <Stack gap="4">
                  <BulkEntitySelector<SelectedMemberItem>
                    availableItems={availableUsers}
                    selectedItems={membersSelector.selectedItems}
                    getItemId={(item) => item.id}
                    isItemSelected={(item) => membersSelector.isSelected(item)}
                    onToggleItem={membersSelector.toggleItem}
                    onAddAllVisible={() =>
                      membersSelector.addAllVisible(availableUsers)
                    }
                    onRemoveItem={membersSelector.removeItem}
                    onClearSelected={membersSelector.clearSelected}
                    searchValue={membersSelector.search}
                    onSearchChange={membersSelector.setSearch}
                    isLoading={usersLoading}
                    availablePageInfo={usersData?.adminUsers?.pageInfo}
                    availableTotalCount={usersData?.adminUsers?.totalCount || 0}
                    pageSize={membersSelector.pageSize}
                    onNextPage={membersSelector.goToNextPage}
                    onPreviousPage={membersSelector.goToPreviousPage}
                    onPageSizeChange={membersSelector.setPageSize}
                    pageSizeOptions={[10, 20, 50, 100]}
                    error={membersSelector.error}
                    availableTitle={t(
                      'admin:networks.edit.members.availableTitle'
                    )}
                    selectedTitle={t(
                      'admin:networks.edit.members.selectedTitle',
                      {
                        count: membersSelector.selectedItems.length,
                      }
                    )}
                    searchPlaceholder={t(
                      'admin:networks.edit.members.searchPlaceholder'
                    )}
                    addAllVisibleLabel={t(
                      'admin:networks.bulkSelector.addAllVisible'
                    )}
                    clearSelectedLabel={t(
                      'admin:networks.bulkSelector.clearSelected'
                    )}
                    emptyAvailableLabel={t(
                      'admin:networks.edit.members.emptyAvailable'
                    )}
                    emptySelectedLabel={t(
                      'admin:networks.edit.members.emptySelected'
                    )}
                    renderAvailableItem={(item, props) => (
                      <HStack justify="space-between">
                        <HStack>
                          <Avatar
                            size="2xs"
                            src={item.avatar?.contentUrl || undefined}
                            name={item.fullname}
                          />
                          <Box>
                            <Text fontWeight="medium">{item.fullname}</Text>
                            <Text fontSize="sm" color="fg.muted">
                              {item.email}
                            </Text>
                          </Box>
                        </HStack>
                        <Text fontSize="xs" color="fg.muted">
                          {props.isSelected
                            ? t('admin:networks.bulkSelector.selectedBadge')
                            : t('admin:networks.bulkSelector.clickToSelect')}
                        </Text>
                      </HStack>
                    )}
                    renderSelectedItem={(item, props) => (
                      <HStack justify="space-between">
                        <HStack>
                          <Avatar
                            size="2xs"
                            src={item.avatar?.contentUrl || undefined}
                            name={item.fullname}
                          />
                          <Box>
                            <Text fontWeight="medium">{item.fullname}</Text>
                            <Text fontSize="sm" color="fg.muted">
                              {item.email}
                            </Text>
                          </Box>
                        </HStack>
                        <HStack>
                          <UserPermissionSelect<MembershipPermission>
                            label={t(
                              'admin:networks.edit.members.permissionLabel'
                            )}
                            value={item.permission}
                            onChange={(permission) =>
                              updateMemberPermission(item.id, permission)
                            }
                            options={[
                              {
                                value: 'Administrator',
                                label: t(
                                  'admin:networks.edit.members.permissions.administrator'
                                ),
                              },
                              {
                                value: 'Owner',
                                label: t(
                                  'admin:networks.edit.members.permissions.owner'
                                ),
                              },
                            ]}
                          />
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={props.onRemove}
                          >
                            {t('admin:networks.bulkSelector.remove')}
                          </Button>
                        </HStack>
                      </HStack>
                    )}
                  />
                </Stack>
              </Card.Body>
            </Card.Root>

            <HStack ref={saveButtonContainerRef} justify="flex-end">
              <Button
                type="submit"
                colorPalette="brand"
                loading={updateLoading}
              >
                {t('global:save')}
              </Button>
            </HStack>
          </Stack>
        </form>

        {showFloatingSaveBar && (
          <Box
            position="fixed"
            bottom="0"
            left="0"
            right="0"
            zIndex={20}
            pointerEvents="none"
          >
            <Container maxW="full" py="3" pointerEvents="auto">
              <Box
                bg="bg.panel"
                borderWidth="1px"
                borderRadius="md"
                boxShadow="sm"
                p="3"
              >
                <HStack justify="flex-end">
                  <Button
                    type="submit"
                    form="admin-network-edit-form"
                    colorPalette="brand"
                    loading={updateLoading}
                  >
                    {t('global:save')}
                  </Button>
                </HStack>
              </Box>
            </Container>
          </Box>
        )}
      </Container>
    </>
  )
}
