import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  HStack,
  IconButton,
  Image,
  Input,
  Link,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { base64ToFile, fileToBase64 } from '@utils/image'
import Compressor from 'compressorjs'
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import DatePicker from 'react-datepicker'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FaCheckCircle,
  FaDownload,
  FaFilePdf,
  FaInfo,
  FaSave,
} from 'react-icons/fa'
import { LuArrowLeft, LuEye } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { AddressChangedEvent } from '@/components/atoms/Form/AddressSearch/types'
import { ImageForm } from '@/components/atoms/Form/ImageForm'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { UserPermissionSelect } from '@/components/molecules/Admin/UserPermissionSelect'
import { BulkEntitySelector } from '@/components/molecules/BulkEntitySelector'
import { DeleteCircleForm } from '@/components/molecules/Form/Circles/DeleteCircleForm'
import { withCommunityProvider } from '@/components/templates/Circles/withCommunityProvider'
import { Avatar } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { FormSection } from '@/components/ui/form-section'
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select'
import { Tooltip } from '@/components/ui/tooltip'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import {
  AdminCommunitiesDetailDocument,
  AdminCommunitiesEditView_AllCirclesDocument,
  AdminCommunitiesEditView_AllCirclesQuery,
  AdminCommunitiesEditView_AllCirclesQueryVariables,
  AdminCommunitiesEditView_SelectedMembershipsDocument,
  AdminCommunitiesEditView_SelectedMembershipsQuery,
  AdminCommunitiesEditView_SelectedMembershipsQueryVariables,
  AdminCommunitiesEditView_UpdateCircleDocument,
  AdminCommunitiesEditView_UpdateCircleMutation,
  AdminCommunitiesEditView_UpdateCircleMutationVariables,
  AdminCommunitiesEditView_UsersDocument,
  AdminCommunitiesEditView_UsersQuery,
  AdminCommunitiesEditView_UsersQueryVariables,
  CirclePermissionType,
} from '@/graphql/api/generated'
import { useBulkEntitySelector } from '@/hooks/useBulkEntitySelector'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import {
  generatePath,
  Link as RouterLink,
  useNavigate,
  useParams,
} from '@/routing'

// Types for the full community form
type CommunityFormData = {
  name: string
  description?: string
  website?: string
  indexable: boolean
  address: string
  postalCode?: string
  city?: string
  country?: string
  latitude: string
  longitude: string
  insuranceCertificateIsValid?: boolean
  insuranceExpiresAt?: string
}

type EditableCommunityMember = {
  id: string
  membershipId?: string
  fullname: string
  email?: string | null
  avatarUrl?: string | null
  permission: CirclePermissionType
  permissionTransitionAvailables: string[]
}

const ChakraDateInput = forwardRef<HTMLInputElement, any>((props, ref) => (
  <Input {...props} ref={ref} />
))

export const AdminCommunitiesEdit = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const { community, setCommunity } = useCircle()
  const navigate = useNavigate()
  const indexableHydratedForCircleIdRef = useRef<string | null>(null)

  const { data, loading, error } = useQuery(AdminCommunitiesDetailDocument, {
    variables: {
      slug,
      first: 1,
    },
    skip: !slug,
  })

  const circle = data?.circles?.edges?.[0]?.node
  useAssistantPageContext({
    kind: 'community',
    id: circle?._Id,
    label: circle?.name,
  })
  const [updateCircle, { loading: updateLoading }] = useMutation<
    AdminCommunitiesEditView_UpdateCircleMutation,
    AdminCommunitiesEditView_UpdateCircleMutationVariables
  >(AdminCommunitiesEditView_UpdateCircleDocument)
  const apolloClient = useApolloClient()

  const { data: allCirclesData } = useQuery<
    AdminCommunitiesEditView_AllCirclesQuery,
    AdminCommunitiesEditView_AllCirclesQueryVariables
  >(AdminCommunitiesEditView_AllCirclesDocument, {
    variables: {
      first: 1000,
    },
  })

  // Image upload state
  const [logoPreview, setLogoPreview] = useState<string | undefined>(
    circle?.logo?.contentUrl
  )
  const [coverPreview, setCoverPreview] = useState<string | undefined>(
    circle?.cover?.contentUrl
  )
  const [logoFile, setLogoFile] = useState<any>(null)
  const [coverFile, setCoverFile] = useState<any>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const [removeCover, setRemoveCover] = useState(false)
  const [selectedParentIds, setSelectedParentIds] = useState<string[]>([])
  const [parentsSearchTerms, setParentsSearchTerms] = useState('')
  const getMemberItemId = useCallback(
    (item: EditableCommunityMember) => item.id,
    []
  )

  const membersSelector = useBulkEntitySelector<EditableCommunityMember>({
    getItemId: getMemberItemId,
  })

  // Insurance fields
  const [insuranceCertificateIsValid, setInsuranceCertificateIsValid] =
    useState<boolean>(false)
  const [insuranceExpiresAt, setInsuranceExpiresAt] = useState<Date | null>(
    null
  )

  // Form with default values
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CommunityFormData>({
    defaultValues: {
      name: circle?.name || '',
      description: circle?.description || '',
      website: circle?.website || '',
      indexable: circle?.indexable ?? true,
      address: circle?.address || '',
      postalCode: circle?.postalCode || '',
      city: circle?.city || '',
      country: circle?.country || '',
      latitude: circle?.latitude?.toString() || '',
      longitude: circle?.longitude?.toString() || '',
    },
  })

  const watchedData = watch()

  const availableParentCircles = useMemo(() => {
    const edges = allCirclesData?.circles?.edges || []
    return edges
      .map((edge) => edge?.node)
      .filter((node): node is { id: string; name: string; slug: string } => {
        if (!node?.id || !node.name || !node.slug) {
          return false
        }
        return node.id !== circle?.id
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [allCirclesData?.circles?.edges, circle?.id])

  const parentOptions: MultiSelectOption[] = useMemo(() => {
    const normalizedSearch = parentsSearchTerms.trim().toLowerCase()

    return availableParentCircles
      .filter((parentCircle) => {
        if (!normalizedSearch) {
          return true
        }
        if (selectedParentIds.includes(parentCircle.id)) {
          return true
        }
        return parentCircle.name.toLowerCase().includes(normalizedSearch)
      })
      .map((parentCircle) => ({
        value: parentCircle.id,
        label: parentCircle.name,
      }))
  }, [availableParentCircles, parentsSearchTerms, selectedParentIds])

  const { data: usersData, loading: usersLoading } = useQuery<
    AdminCommunitiesEditView_UsersQuery,
    AdminCommunitiesEditView_UsersQueryVariables
  >(AdminCommunitiesEditView_UsersDocument, {
    variables: {
      first: membersSelector.pageSize,
      after: membersSelector.afterCursor,
      before: membersSelector.beforeCursor,
      searchTerms: membersSelector.debouncedSearch || undefined,
    },
    skip: !circle?.id,
  })

  const selectedMembersByUserId = useMemo(() => {
    const map = new Map<string, EditableCommunityMember>()
    membersSelector.selectedItems.forEach((member) => {
      map.set(member.id, member)
    })
    return map
  }, [membersSelector.selectedItems])

  const availableUsers = useMemo(
    () =>
      usersData?.adminUsers?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node?.id))
        .map((user) => {
          const existing = selectedMembersByUserId.get(user.id)
          return {
            id: user.id,
            membershipId: existing?.membershipId,
            fullname: user.fullname ?? '',
            email: user.email,
            avatarUrl: user.avatar?.contentUrl,
            permission: existing?.permission ?? CirclePermissionType.Member,
            permissionTransitionAvailables:
              existing?.permissionTransitionAvailables ?? [],
          } satisfies EditableCommunityMember
        }) || [],
    [selectedMembersByUserId, usersData?.adminUsers?.edges]
  )

  const getPermissionLabel = useCallback(
    (permission: CirclePermissionType) =>
      t(`communities.members.permission.${permission}`, {
        defaultValue: permission,
      }),
    [t]
  )

  const getAvailablePermissions = useCallback(
    (member: EditableCommunityMember): CirclePermissionType[] => {
      if (!member.membershipId) {
        return [
          CirclePermissionType.Member,
          CirclePermissionType.Administrator,
          CirclePermissionType.Owner,
        ]
      }

      const transitions = member.permissionTransitionAvailables
      const possible = new Set<CirclePermissionType>([member.permission])

      if (transitions.includes('demoteToMember')) {
        possible.add(CirclePermissionType.Member)
      }
      if (transitions.includes('promoteToAdmin')) {
        possible.add(CirclePermissionType.Administrator)
      }
      if (transitions.includes('promoteToOwner')) {
        possible.add(CirclePermissionType.Owner)
      }

      const ordered: CirclePermissionType[] = [
        CirclePermissionType.Member,
        CirclePermissionType.Administrator,
        CirclePermissionType.Owner,
      ]
      return ordered.filter((permission) => possible.has(permission))
    },
    []
  )

  // Set the community in context for the form components
  React.useEffect(() => {
    if (circle) {
      setCommunity(circle)
      // Hydrate form when circle data loads
      setValue('name', circle.name || '')
      setValue('description', circle.description || '')
      setValue('website', circle.website || '')
      // Only sync indexable when switching communities. Re-syncing on every Apollo
      // cache update would overwrite the checkbox while the user edits it.
      if (indexableHydratedForCircleIdRef.current !== circle.id) {
        indexableHydratedForCircleIdRef.current = circle.id
        setValue('indexable', circle.indexable ?? true)
      }
      setValue('address', circle.address || '')
      setValue('postalCode', circle.postalCode || '')
      setValue('city', circle.city || '')
      setValue('country', circle.country || '')
      setValue('latitude', circle.latitude?.toString() || '')
      setValue('longitude', circle.longitude?.toString() || '')
      setLogoPreview(circle.logo?.contentUrl)
      setCoverPreview(circle.cover?.contentUrl)

      // Sync insurance dates
      const insuranceCert = (circle as any)?.insuranceCertificateDocument
      if (insuranceCert?.validatedAt) {
        setInsuranceCertificateIsValid(true)
        setValue('insuranceCertificateIsValid', true)
      } else {
        setInsuranceCertificateIsValid(false)
        setValue('insuranceCertificateIsValid', false)
      }
      if (insuranceCert?.expiresAt) {
        const expiresDate = new Date(insuranceCert.expiresAt)
        setInsuranceExpiresAt(expiresDate)
        setValue('insuranceExpiresAt', insuranceCert.expiresAt)
      } else {
        setInsuranceExpiresAt(null)
      }

      const initialParents =
        circle.parents?.edges
          ?.map((edge: any) => edge?.node?.id)
          .filter((id: any): id is string => Boolean(id)) || []
      setSelectedParentIds(initialParents)
    }
  }, [circle, setCommunity, setValue])

  React.useEffect(() => {
    if (!circle?.id || !circle.slug) return

    const circleSlug = circle.slug

    let isCancelled = false
    const loadSelectedMembers = async () => {
      const allSelectedMembers: EditableCommunityMember[] = []
      let afterCursor: string | undefined
      let hasNextPage = true

      while (hasNextPage) {
        const response = await apolloClient.query<
          AdminCommunitiesEditView_SelectedMembershipsQuery,
          AdminCommunitiesEditView_SelectedMembershipsQueryVariables
        >({
          query: AdminCommunitiesEditView_SelectedMembershipsDocument,
          variables: {
            circleSlug,
            first: membersSelector.pageSize,
            afterCursor,
          },
          fetchPolicy: 'network-only',
        })

        const connection = response.data?.circleMemberships
        const pageItems =
          connection?.edges
            ?.map((edge) => edge?.node)
            .filter(
              (membership): membership is NonNullable<typeof membership> =>
                Boolean(membership?.id && membership.user?.id)
            )
            .map((membership) => ({
              id: membership.user.id,
              membershipId: membership.id,
              fullname: membership.user.fullname ?? '',
              email: membership.user.email,
              avatarUrl: membership.user.avatar?.contentUrl,
              permission: membership.permission,
              permissionTransitionAvailables:
                (membership.permissionTransitionAvailables as
                  string[] | null) ?? [],
            })) || []

        allSelectedMembers.push(...pageItems)
        hasNextPage = Boolean(connection?.pageInfo.hasNextPage)
        afterCursor = connection?.pageInfo.endCursor || undefined
      }

      if (isCancelled) return
      membersSelector.setSelectedItems(allSelectedMembers)
    }

    void loadSelectedMembers()
    return () => {
      isCancelled = true
    }
  }, [
    apolloClient,
    circle?.id,
    circle?.slug,
    membersSelector.pageSize,
    membersSelector.setSelectedItems,
  ])

  const handleAddressChanged = useCallback(
    (event: AddressChangedEvent) => {
      const { coordinates, address, countryCode, city, postalCode } = event
      if (!coordinates?.lat || !coordinates?.lng) {
        throw new Error('coordinates are required')
      }
      setValue('address', address || '')
      setValue('postalCode', postalCode || '')
      setValue('city', city || '')
      setValue('country', countryCode || '')
      setValue('latitude', `${coordinates?.lat}`)
      setValue('longitude', `${coordinates?.lng}`)
    },
    [setValue]
  )

  // Gestion des images
  const handleLogoChange = (file: File, closeModal: () => void) => {
    new Compressor(file, {
      quality: 0.8,
      maxWidth: 500,
      maxHeight: 500,
      success(compressedFile: File) {
        fileToBase64(compressedFile)
          .then((logoFileData) => {
            setLogoFile(logoFileData)
            setRemoveLogo(false)
            setLogoPreview(logoFileData.base64)
          })
          .finally(() => closeModal())
      },
      error() {
        closeModal()
      },
    })
  }

  const handleLogoDelete = () => {
    setLogoFile(null)
    setRemoveLogo(true)
    setLogoPreview(undefined)
  }

  const handleCoverChange = (file: File, closeModal: () => void) => {
    new Compressor(file, {
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 768,
      success(compressedFile: File) {
        fileToBase64(compressedFile)
          .then((coverFileData) => {
            setCoverFile(coverFileData)
            setRemoveCover(false)
            setCoverPreview(coverFileData.base64)
          })
          .finally(() => closeModal())
      },
      error() {
        closeModal()
      },
    })
  }

  const handleCoverDelete = () => {
    setCoverFile(null)
    setRemoveCover(true)
    setCoverPreview(undefined)
  }

  // Format date to ISO string
  const formatDateToISO = (date: Date | null): string | undefined => {
    if (!date) return undefined
    return date.toISOString().split('T')[0]
  }

  // Soumission du formulaire
  const onSubmit = async (formData: CommunityFormData) => {
    if (!circle) return

    try {
      const result = await updateCircle({
        variables: {
          input: {
            id: circle.id,
            name: formData.name,
            description: formData.description,
            website: formData.website,
            indexable: formData.indexable,
            address: formData.address,
            postalCode: formData.postalCode,
            city: formData.city,
            country: formData.country,
            latitude: formData.latitude || undefined,
            longitude: formData.longitude || undefined,
            logo: logoFile ? base64ToFile(logoFile) : undefined,
            cover: coverFile ? base64ToFile(coverFile) : undefined,
            removeLogo,
            removeCover,
            parents: selectedParentIds,
            memberships: membersSelector.selectedItems.map((member) => {
              return {
                circle: circle.id,
                user: member.id,
                permission: member.permission,
                permissionMarking: member.permission,
                status: 'ok',
              } as {
                circle: string
                user: string
                permission: CirclePermissionType
                permissionMarking: CirclePermissionType
                status: string
              }
            }),
            insuranceCertificateIsValid: formData.insuranceCertificateIsValid,
            insuranceExpiresAt:
              formatDateToISO(insuranceExpiresAt) || undefined,
          } as any,
        },
      })

      if (result.data?.updateCircle?.circle) {
        toast.success(t('toasts:admin.communities.edit.success'))
        setCommunity(result.data.updateCircle.circle)

        // Redirect if slug changed
        if (result.data.updateCircle.circle.slug !== circle.slug) {
          navigate(
            generatePath(AdminRoutes.CommunityEdit, {
              slug: result.data.updateCircle.circle.slug,
            })
          )
        }
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error)
      toast.error(t('toasts:admin.communities.edit.error'))
    }
  }

  if (loading) {
    return <FullScreenLoader />
  }

  if (error || !circle) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="fg.muted" py="8">
          {t('global:error')}
        </Text>
      </Container>
    )
  }

  return (
    <>
      <Meta
        title={`${t('admin:actions.edit')} ${circle.name} - ${t('admin:communities.title')}`}
      />

      <AdminPageHeader
        title={`${t('admin:actions.edit')} ${circle.name}`}
        subtitle={
          circle.description || t('admin:communities.detail.basicInfoDesc')
        }
        badge={{
          text: circle.indexable
            ? t('admin:communities.table.public')
            : t('admin:communities.table.private'),
          colorPalette: circle.indexable ? 'green' : 'gray',
        }}
        actions={
          <>
            <Button variant="outline" asChild>
              <RouterLink to={AdminRoutes.Communities}>
                <LuArrowLeft />
                {t('admin:actions.back')}
              </RouterLink>
            </Button>
            <Button variant="outline" asChild>
              <RouterLink
                to={generatePath(AdminRoutes.CommunityDetail, {
                  slug: circle.slug,
                })}
              >
                <LuEye />
                {t('admin:actions.view')}
              </RouterLink>
            </Button>
          </>
        }
      />

      <Container maxW="full" py="8">
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card.Root>
            <Card.Body>
              <Stack gap="8">
                {/* Section Informations */}
                <FormSection
                  title={t('communities.form.informations.title')}
                  description={t('communities.form.informations.subTitle')}
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    <Field
                      invalid={!!errors.name}
                      label={
                        <>
                          {t('communities.form.name.label')}{' '}
                          <RequiredAsterisk />
                        </>
                      }
                      errorText={errors.name?.message}
                    >
                      <Input
                        type="text"
                        {...register('name', {
                          required: t('form.required').toString(),
                        })}
                      />
                    </Field>

                    <Field
                      label={t('communities.form.description.label')}
                      invalid={!!errors.description}
                      errorText={errors.description?.message}
                    >
                      <Textarea {...register('description')} rows={10} />
                    </Field>

                    <Field
                      label={t('admin:communities.form.parents.label')}
                      helperText={t(
                        'admin:communities.form.parents.helperText'
                      )}
                    >
                      <MultiSelect
                        options={parentOptions}
                        value={selectedParentIds}
                        onChange={setSelectedParentIds}
                        searchValue={parentsSearchTerms}
                        onSearchChange={setParentsSearchTerms}
                        searchPlaceholder={t(
                          'admin:communities.form.parents.searchPlaceholder'
                        )}
                        placeholder={t(
                          'admin:communities.form.parents.placeholder'
                        )}
                        noOptionsMessage={t(
                          'admin:communities.form.parents.noOptions'
                        )}
                        colorPalette="yellow"
                        size="md"
                      />
                    </Field>

                    <Field
                      invalid={!!errors.website}
                      errorText={errors.website?.message}
                      label={t('communities.form.website.label')}
                    >
                      <Input type="text" {...register('website')} />
                    </Field>

                    <Field
                      label={t(
                        'admin:communities.form.members.permissions.label',
                        {
                          defaultValue: 'Members permissions',
                        }
                      )}
                      helperText={t(
                        'admin:communities.form.members.permissions.helperText',
                        {
                          defaultValue:
                            'Define role for each existing community member.',
                        }
                      )}
                    >
                      <BulkEntitySelector<EditableCommunityMember>
                        availableItems={availableUsers}
                        selectedItems={membersSelector.selectedItems}
                        getItemId={(item) => item.id}
                        isItemSelected={(item) =>
                          membersSelector.isSelected(item)
                        }
                        onToggleItem={membersSelector.toggleItem}
                        onAddAllVisible={() =>
                          membersSelector.addAllVisible(availableUsers)
                        }
                        onRemoveItem={() => {}}
                        onClearSelected={() => {}}
                        searchValue={membersSelector.search}
                        onSearchChange={membersSelector.setSearch}
                        isLoading={usersLoading}
                        availablePageInfo={usersData?.adminUsers?.pageInfo}
                        availableTotalCount={
                          usersData?.adminUsers?.totalCount || 0
                        }
                        pageSize={membersSelector.pageSize}
                        onNextPage={membersSelector.goToNextPage}
                        onPreviousPage={membersSelector.goToPreviousPage}
                        onPageSizeChange={membersSelector.setPageSize}
                        pageSizeOptions={[10, 20, 50, 100]}
                        error={membersSelector.error}
                        availableTitle={t(
                          'admin:communities.edit.members.availableTitle',
                          { defaultValue: 'All users' }
                        )}
                        selectedTitle={t(
                          'admin:communities.edit.members.selectedTitle',
                          {
                            count: membersSelector.selectedItems.length,
                            defaultValue: 'Community members ({{count}})',
                          }
                        )}
                        searchPlaceholder={t(
                          'admin:communities.edit.members.searchPlaceholder',
                          { defaultValue: 'Search users...' }
                        )}
                        addAllVisibleLabel={t(
                          'admin:communities.edit.members.addAllVisible',
                          { defaultValue: 'Select all visible members' }
                        )}
                        clearSelectedLabel={t(
                          'admin:communities.edit.members.clearSelectedDisabled',
                          { defaultValue: 'Members cannot be cleared here' }
                        )}
                        emptyAvailableLabel={t(
                          'admin:communities.edit.members.emptyAvailable',
                          { defaultValue: 'No user found.' }
                        )}
                        emptySelectedLabel={t(
                          'admin:communities.edit.members.emptySelected',
                          { defaultValue: 'No community members.' }
                        )}
                        renderAvailableItem={(item, props) => (
                          <HStack justify="space-between">
                            <HStack>
                              <Avatar
                                size="2xs"
                                src={item.avatarUrl || undefined}
                                name={item.fullname}
                              />
                              <Box>
                                <Text fontWeight="medium">{item.fullname}</Text>
                                {item.email && (
                                  <Text fontSize="sm" color="fg.muted">
                                    {item.email}
                                  </Text>
                                )}
                              </Box>
                            </HStack>
                            <Text fontSize="xs" color="fg.muted">
                              {props.isSelected
                                ? t('admin:networks.bulkSelector.selectedBadge')
                                : t(
                                    'admin:communities.edit.members.availableAddMember',
                                    {
                                      defaultValue: 'Click to add to community',
                                    }
                                  )}
                            </Text>
                          </HStack>
                        )}
                        renderSelectedItem={(item) => (
                          <HStack justify="space-between">
                            <HStack>
                              <Avatar
                                size="2xs"
                                src={item.avatarUrl || undefined}
                                name={item.fullname}
                              />
                              <Box>
                                <Text fontWeight="medium">{item.fullname}</Text>
                                {item.email && (
                                  <Text fontSize="sm" color="fg.muted">
                                    {item.email}
                                  </Text>
                                )}
                              </Box>
                            </HStack>
                            <HStack>
                              <UserPermissionSelect<CirclePermissionType>
                                label={t(
                                  'admin:communities.form.members.permissions.permissionLabel',
                                  { defaultValue: 'Permission' }
                                )}
                                value={item.permission}
                                width="190px"
                                options={getAvailablePermissions(item).map(
                                  (permission) => ({
                                    value: permission,
                                    label: getPermissionLabel(permission),
                                  })
                                )}
                                onChange={(permission) =>
                                  membersSelector.setSelectedItems(
                                    membersSelector.selectedItems.map(
                                      (selected) =>
                                        selected.id === item.id
                                          ? { ...selected, permission }
                                          : selected
                                    )
                                  )
                                }
                              />
                              <Text fontSize="xs" color="fg.muted">
                                {t(
                                  'admin:communities.edit.members.permissionsOnly',
                                  {
                                    defaultValue:
                                      'Permission update only on this screen',
                                  }
                                )}
                              </Text>
                            </HStack>
                          </HStack>
                        )}
                      />
                    </Field>

                    <Field>
                      <Flex gap={5} alignItems="center">
                        <Checkbox
                          onCheckedChange={(details) =>
                            // Nos Communs : la case dit « invisible », l'API garde `indexable`.
                            setValue('indexable', details.checked !== true)
                          }
                          checked={watchedData.indexable === false}
                        >
                          {t('communities.form.hidden.label')}
                        </Checkbox>
                        <Tooltip
                          content={t('communities.form.hidden.help')}
                          showArrow={true}
                          openDelay={50}
                          closeDelay={100}
                        >
                          <IconButton
                            size="sm"
                            rounded="full"
                            variant="ghost"
                            color="gray.500"
                            aria-label={t('communities.form.hidden.help')}
                          >
                            <FaInfo />
                          </IconButton>
                        </Tooltip>
                      </Flex>
                    </Field>
                  </VStack>
                </FormSection>

                {/* Section Media */}
                <FormSection
                  title={t('communities.form.media.title')}
                  description={t('communities.form.media.subTitle')}
                  emphasisColor="pink.400"
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    <Field label={t('communities.form.logo.label')}>
                      <ImageForm
                        preview={logoPreview}
                        avatarProps={{}}
                        onFileChange={handleLogoChange}
                        onDelete={handleLogoDelete}
                        aspectRatio={1}
                      />
                    </Field>

                    <Field label={t('communities.form.cover.label')}>
                      <ImageForm
                        preview={coverPreview}
                        avatarProps={{}}
                        onFileChange={handleCoverChange}
                        onDelete={handleCoverDelete}
                      />
                    </Field>
                  </VStack>
                </FormSection>

                {/* Section Assurance */}
                <FormSection
                  title={t('communities.form.insuranceCertificate.title')}
                  description={t(
                    'admin:communities.form.insuranceCertificate.description'
                  )}
                  emphasisColor="blue.400"
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    {(() => {
                      const insuranceCertificate = (circle as any)
                        ?.insuranceCertificateDocument
                      const hasFile = !!insuranceCertificate?.contentUrl

                      return (
                        <>
                          {hasFile && (
                            <Field
                              label={t(
                                'communities.form.insuranceCertificate.label'
                              )}
                            >
                              <Box w="full">
                                {(insuranceCertificate?.contentUrl || '')
                                  .toLowerCase()
                                  .endsWith('.pdf') ||
                                (insuranceCertificate?.contentUrl || '')
                                  .toLowerCase()
                                  .includes('application/pdf') ? (
                                  <Box
                                    p={4}
                                    border="1px solid"
                                    borderColor="gray.300"
                                    borderRadius="md"
                                    bg="gray.50"
                                    _dark={{
                                      bg: 'gray.800',
                                      borderColor: 'gray.600',
                                    }}
                                    w="full"
                                  >
                                    <HStack
                                      gap={2}
                                      alignItems="center"
                                      justify="space-between"
                                    >
                                      <HStack gap={2} alignItems="center">
                                        <FaFilePdf size={24} color="red" />
                                        <Text fontSize="sm">
                                          {t(
                                            'communities.form.insuranceCertificate.fileUploaded'
                                          )}
                                        </Text>
                                      </HStack>
                                      <Link
                                        href={insuranceCertificate?.contentUrl}
                                        download
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        display="flex"
                                        alignItems="center"
                                        gap={2}
                                        color="blue.500"
                                        _hover={{ color: 'blue.600' }}
                                      >
                                        <FaDownload />
                                        {t(
                                          'communities.form.insuranceCertificate.download'
                                        )}
                                      </Link>
                                    </HStack>
                                  </Box>
                                ) : (
                                  <Box>
                                    <Image
                                      src={insuranceCertificate?.contentUrl}
                                      alt="Insurance certificate"
                                      maxH="200px"
                                      borderRadius="md"
                                      w="auto"
                                    />
                                    <Box mt={2}>
                                      <Link
                                        href={insuranceCertificate?.contentUrl}
                                        download
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        display="inline-flex"
                                        alignItems="center"
                                        gap={2}
                                        color="blue.500"
                                        _hover={{ color: 'blue.600' }}
                                      >
                                        <FaDownload />
                                        {t(
                                          'communities.form.insuranceCertificate.download'
                                        )}
                                      </Link>
                                    </Box>
                                  </Box>
                                )}
                              </Box>
                            </Field>
                          )}
                          <SimpleGrid
                            columns={{ base: 1, md: 2 }}
                            gap={4}
                            w="full"
                          >
                            <Field
                              label={t(
                                'admin:communities.form.insuranceCertificate.validation.label'
                              )}
                              helperText={t(
                                'admin:communities.form.insuranceCertificate.validation.hint'
                              )}
                            >
                              <VStack gap={2} alignItems="flex-start" w="full">
                                {insuranceCertificateIsValid ? (
                                  <Box w="full">
                                    <Text fontSize="sm" color="fg.muted" mb={2}>
                                      {t(
                                        'admin:communities.form.insuranceCertificate.validation.validated'
                                      )}
                                    </Text>
                                    <Button
                                      variant="outline"
                                      colorPalette="gray"
                                      size="sm"
                                      onClick={() => {
                                        setInsuranceCertificateIsValid(false)
                                        setValue(
                                          'insuranceCertificateIsValid',
                                          false
                                        )
                                      }}
                                    >
                                      {t(
                                        'admin:communities.form.insuranceCertificate.validation.unvalidate'
                                      )}
                                    </Button>
                                  </Box>
                                ) : (
                                  <Button
                                    colorPalette="green"
                                    onClick={() => {
                                      setInsuranceCertificateIsValid(true)
                                      setValue(
                                        'insuranceCertificateIsValid',
                                        true
                                      )
                                    }}
                                    disabled={!hasFile}
                                  >
                                    <FaCheckCircle />
                                    {t(
                                      'admin:communities.form.insuranceCertificate.validation.validate'
                                    )}
                                  </Button>
                                )}
                              </VStack>
                            </Field>
                            <Field
                              label={t(
                                'communities.form.insuranceCertificate.expiresAt.label'
                              )}
                              helperText={t(
                                'communities.form.insuranceCertificate.expiresAt.hint'
                              )}
                            >
                              <DatePicker
                                selected={insuranceExpiresAt}
                                onChange={(date) => {
                                  setInsuranceExpiresAt(date)
                                  setValue(
                                    'insuranceExpiresAt',
                                    formatDateToISO(date) || undefined
                                  )
                                }}
                                customInput={<ChakraDateInput />}
                                placeholderText={t(
                                  'communities.form.insuranceCertificate.expiresAt.placeholder'
                                )}
                                dateFormat="dd/MM/yyyy"
                                isClearable
                                minDate={new Date()}
                              />
                            </Field>
                          </SimpleGrid>
                        </>
                      )
                    })()}
                  </VStack>
                </FormSection>

                {/* Section Localisation */}
                <FormSection
                  title={t('communities.form.location.title')}
                  description={t('communities.form.location.help')}
                  emphasisColor="pink.400"
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    <Field
                      invalid={!!errors.address}
                      errorText={errors.address?.message}
                    >
                      <MapProvider>
                        <AddressSearch
                          placeholder={t(
                            'communities.form.address.placeholder'
                          )}
                          onAddressChanged={handleAddressChanged}
                          defaultValue={{
                            address: circle.address,
                            latitude: circle.latitude?.toString(),
                            longitude: circle.longitude?.toString(),
                          }}
                        />
                      </MapProvider>
                    </Field>

                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full">
                      <Field
                        label={t('communities.form.city.label')}
                        invalid={!!errors.city}
                        errorText={errors.city?.message}
                      >
                        <Input type="text" {...register('city')} readOnly />
                      </Field>

                      <Field
                        label={t('communities.form.postalCode.label')}
                        invalid={!!errors.postalCode}
                        errorText={errors.postalCode?.message}
                      >
                        <Input
                          type="text"
                          {...register('postalCode')}
                          readOnly
                        />
                      </Field>
                    </SimpleGrid>

                    <Field
                      label={t('communities.form.country.label')}
                      invalid={!!errors.country}
                      errorText={errors.country?.message}
                    >
                      <Input type="text" {...register('country')} readOnly />
                    </Field>
                  </VStack>
                </FormSection>

                {/* Section Zone de danger */}
                <FormSection
                  title={t('communities.form.dangerZone.title')}
                  description={t('communities.form.dangerZone.subTitle')}
                >
                  <DeleteCircleForm id={circle.id} name={circle.name} />
                </FormSection>

                {/* Bouton de sauvegarde */}
                <Box pt={4}>
                  <Button
                    type="submit"
                    colorPalette="brand"
                    size="lg"
                    loading={isSubmitting || updateLoading}
                    loadingText={t('global:saving')}
                  >
                    <FaSave />
                    {t('global:save')}
                  </Button>
                </Box>
              </Stack>
            </Card.Body>
          </Card.Root>
        </form>
      </Container>
    </>
  )
}

export const AdminCommunitiesEditView =
  withCommunityProvider(AdminCommunitiesEdit)
