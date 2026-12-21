'use client'
import {
  useApolloClient,
  useLazyQuery,
  useMutation,
} from '@apollo/client/react'
import {
  AlertIndicator,
  AlertRoot,
  AlertTitle,
  Box,
  FieldLabel,
  FieldRoot,
  Flex,
  Heading,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaPaperPlane } from 'react-icons/fa'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import { useAuth } from '@/auth/useAuth'
import { UserAvatar } from '@/components/atoms/Image/UserAvatar'
import { InvitationFormValues } from '@/components/molecules/Form/AccountManagement/User/InvitationForm/InvitationFormDialog.types'
import { Button } from '@/components/ui/button'
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import {
  DialogActionTrigger,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import {
  FindExistingUserForEmailDocument,
  InvitationFormDialog_ActiveMembershipCheckDocument,
  type InvitationFormDialog_ActiveMembershipCheckQuery,
  InvitationFormDialog_ActiveNetworkMembershipCheckDocument,
  type InvitationFormDialog_ActiveNetworkMembershipCheckQuery,
  InvitationFormDialog_CircleFragment,
  InvitationFormDialog_ExistingUserFragment,
  InvitationFormDialog_NetworkFragment,
  SendCommunityInvitationDocument,
} from '@/graphql/api/generated'
import { DATA_TOUR_NETWORK_MEMBERS } from '@/productTour/tourIds'
import {
  CommunitiesRoutes,
  NetworksRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'

type Props = {
  inviteModalIsOpen: boolean
  setInviteModalOpen: (open: boolean) => void
  community?: InvitationFormDialog_CircleFragment
  network?: InvitationFormDialog_NetworkFragment
}

export const InvitationFormDialog = ({
  inviteModalIsOpen,
  setInviteModalOpen,
  community,
  network,
}: Props) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const client = useApolloClient()
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { dirtyFields },
    reset,
  } = useForm<InvitationFormValues>({
    defaultValues: {
      permission: 'Member',
      communityRoleSelect: '',
      communityRoleCustom: '',
    },
  })
  const target = community
    ? { kind: 'community' as const, value: community }
    : network
      ? { kind: 'network' as const, value: network }
      : null
  const token = community?.invitationLinks?.[0]?._id
  const [existingUser, setExistingUser] =
    useState<InvitationFormDialog_ExistingUserFragment>()
  const inviteLink =
    target?.kind === 'community'
      ? existingUser
        ? `${globalThis.location.origin}${CommunitiesRoutes.MyCommunities}?invitation=${token}`
        : `${globalThis.location.origin}${UserRoutes.Register}?token=${token}`
      : existingUser
        ? `${globalThis.location.origin}${NetworksRoutes.MyNetworks}`
        : `${globalThis.location.origin}${UserRoutes.Register}`
  const firstname = useWatch({ control, name: 'firstname' })
  const email = useWatch({ control, name: 'email' })
  const communityRoleSelect = useWatch({ control, name: 'communityRoleSelect' })

  const getCommunityRoleOptions = (gender?: string | null) => {
    const isMale = gender === 'male'
    const isFemale = gender === 'female'
    const pick = (male: string, female: string, neutral: string) =>
      isMale ? male : isFemale ? female : neutral
    return [
      {
        value: '',
        label: t('accountManagement.invite.form.communityRole.empty'),
      },
      {
        value: pick('Président', 'Présidente', 'Président·e'),
        label: pick('Président', 'Présidente', 'Président·e'),
      },
      {
        value: pick('Vice-Président', 'Vice-Présidente', 'Vice-Président·e'),
        label: pick('Vice-Président', 'Vice-Présidente', 'Vice-Président·e'),
      },
      {
        value: pick('Directeur', 'Directrice', 'Directeur·ice'),
        label: pick('Directeur', 'Directrice', 'Directeur·ice'),
      },
      {
        value: "Membre du Conseil d'Administration",
        label: "Membre du Conseil d'Administration",
      },
      { value: 'Secrétaire', label: 'Secrétaire' },
      {
        value: pick('Trésorier', 'Trésorière', 'Trésorier·ère'),
        label: pick('Trésorier', 'Trésorière', 'Trésorier·ère'),
      },
      { value: 'Bénévole', label: 'Bénévole' },
      {
        value: '__other__',
        label: t('accountManagement.invite.form.communityRole.other'),
      },
    ]
  }

  const [sendCircleInvitation] = useMutation(SendCommunityInvitationDocument)
  const [findExistingUserForEmail] = useLazyQuery(
    FindExistingUserForEmailDocument
  )
  const [activeMembership, setActiveMembership] = useState<{
    loading: boolean
    totalCount: number | null
  }>({ loading: false, totalCount: null })

  const messageTranslationKey =
    target?.kind === 'community'
      ? existingUser
        ? 'accountManagement.invite.form.message.defaultText_community'
        : 'accountManagement.invite.form.message.defaultText_communityNewUser'
      : target?.kind === 'network'
        ? existingUser
          ? 'accountManagement.invite.form.message.defaultText_network'
          : 'accountManagement.invite.form.message.defaultText_networkNewUser'
        : 'accountManagement.invite.form.message.defaultText'

  useEffect(() => {
    if (!existingUser?.slug || !target?.value?.slug) {
      setActiveMembership({ loading: false, totalCount: null })
      return
    }
    const userSlug = existingUser.slug
    let cancelled = false
    setActiveMembership({ loading: true, totalCount: null })
    const request =
      target.kind === 'community'
        ? client.query<InvitationFormDialog_ActiveMembershipCheckQuery>({
            query: InvitationFormDialog_ActiveMembershipCheckDocument,
            variables: { circleSlug: target.value.slug, userSlug },
            fetchPolicy: 'network-only',
          })
        : client.query<InvitationFormDialog_ActiveNetworkMembershipCheckQuery>({
            query: InvitationFormDialog_ActiveNetworkMembershipCheckDocument,
            variables: { networkSlug: target.value.slug, userSlug },
            fetchPolicy: 'network-only',
          })
    void request
      .then((res) => {
        if (cancelled) {
          return
        }
        const totalCount =
          target.kind === 'community'
            ? ((res.data as InvitationFormDialog_ActiveMembershipCheckQuery)
                ?.circleMemberships?.totalCount ?? 0)
            : ((
                res.data as InvitationFormDialog_ActiveNetworkMembershipCheckQuery
              )?.networkMemberships?.totalCount ?? 0)
        setActiveMembership({
          loading: false,
          totalCount,
        })
      })
      .catch(() => {
        if (cancelled) {
          return
        }
        setActiveMembership({ loading: false, totalCount: 0 })
      })
    return () => {
      cancelled = true
    }
  }, [client, existingUser?.slug, target?.kind, target?.value?.slug])

  const membershipCheckLoading = Boolean(
    existingUser && target?.value?.slug && activeMembership.loading
  )
  const isAlreadyMember = Boolean(
    existingUser &&
    !activeMembership.loading &&
    activeMembership.totalCount !== null &&
    activeMembership.totalCount > 0
  )

  useEffect(() => {
    setValue(
      'permission',
      target?.kind === 'network' ? 'Administrator' : 'Member'
    )
  }, [setValue, target?.kind])

  useEffect(() => {
    if (!dirtyFields.message && target) {
      setValue(
        'message',
        t(messageTranslationKey, {
          community: { name: community?.name ?? '' },
          network: { name: network?.name ?? '' },
          inviteLink,
          userFirstname: existingUser?.firstname || firstname || '',
        })
      )
    }
  }, [
    firstname,
    community,
    network?.name,
    target,
    dirtyFields.message,
    setValue,
    t,
    inviteLink,
    existingUser,
    messageTranslationKey,
    auth.user,
  ])
  useDebounce(
    () => {
      if (!email) {
        setExistingUser(undefined)
      } else {
        void findExistingUserForEmail({
          variables: {
            email,
          },
        }).then((result) => {
          setExistingUser(result.data?.byExactEmailUsers?.[0] ?? undefined)
        })
      }
    },
    500,
    [email]
  )
  const onSubmit = ({
    communityRoleSelect: roleSelect,
    communityRoleCustom: roleCustom,
    ...data
  }: InvitationFormValues) => {
    if (membershipCheckLoading) {
      return
    }
    if (isAlreadyMember && target) {
      toast.error(t('toasts:accountManagement.invite.alreadyMember'))
      return
    }
    const communityRole =
      roleSelect === '__other__'
        ? roleCustom.trim() || undefined
        : roleSelect || undefined
    sendCircleInvitation({
      variables: {
        input: {
          ...data,
          communityRole,
          inviteLink,
          circle: community?.id || undefined,
          network: network?.id || undefined,
          permission:
            target?.kind === 'network' ? 'Administrator' : data.permission,
        },
      },
      onCompleted: () => {
        toast.success(t('toasts:accountManagement.invite.success'))
        reset()
      },
      onError: () => {
        toast.error(t('toasts:accountManagement.invite.error'))
      },
    })
  }

  return (
    <DialogRoot
      lazyMount
      open={inviteModalIsOpen}
      onOpenChange={(e: { open: boolean }) => setInviteModalOpen(e.open)}
      placement="center"
    >
      <DialogContent minWidth={{ base: 'auto', md: '3xl' }}>
        <Flex gap={5} align="stretch" w="full">
          <Box
            flex={target?.kind === 'community' ? '2' : '1'}
            minW={0}
            data-tour={DATA_TOUR_NETWORK_MEMBERS.invitationForm}
          >
            <Stack gap={3}>
              <form onSubmit={handleSubmit(onSubmit)}>
                <DialogHeader>
                  <DialogTitle>
                    {t('accountManagement.invite.title')}
                  </DialogTitle>
                </DialogHeader>
                <DialogBody
                  px="6"
                  display="flex"
                  flexDirection="column"
                  gap={3}
                >
                  <FieldRoot>
                    <FieldLabel>
                      {t('accountManagement.invite.form.email.label')}
                    </FieldLabel>
                    <Input {...register('email')} />
                  </FieldRoot>
                  {(existingUser === undefined && (
                    <Flex gap={3}>
                      <FieldRoot>
                        <FieldLabel>
                          {t('accountManagement.invite.form.firstname.label')}
                        </FieldLabel>
                        <Input {...register('firstname')} />
                      </FieldRoot>
                      <FieldRoot>
                        <FieldLabel>
                          {t('accountManagement.invite.form.lastname.label')}
                        </FieldLabel>
                        <Input {...register('lastname')} />
                      </FieldRoot>
                    </Flex>
                  )) ||
                    (existingUser &&
                      (membershipCheckLoading ? (
                        <AlertRoot status="info">
                          <AlertIndicator />
                          <AlertTitle
                            display="flex"
                            gap={3}
                            alignItems="center"
                          >
                            <Spinner size="sm" />
                            {t(
                              'accountManagement.invite.form.checkingMembership'
                            )}
                          </AlertTitle>
                        </AlertRoot>
                      ) : isAlreadyMember ? (
                        <AlertRoot status="warning">
                          <AlertIndicator />
                          <AlertTitle>
                            {t(
                              target?.kind === 'network'
                                ? 'accountManagement.invite.form.alreadyNetworkMember'
                                : 'accountManagement.invite.form.alreadyMember',
                              {
                                firstname: existingUser.firstname,
                                communityName: community?.name ?? '',
                                networkName: network?.name ?? '',
                              }
                            )}
                          </AlertTitle>
                        </AlertRoot>
                      ) : (
                        <AlertRoot status={'success'}>
                          <AlertIndicator />
                          <AlertTitle
                            display="flex"
                            gap={5}
                            alignItems="center"
                          >
                            <UserAvatar
                              userId={existingUser.id as UserRoutes.IRI}
                            />
                            {t('accountManagement.invite.form.existingUser', {
                              firstname: existingUser.firstname,
                            })}
                          </AlertTitle>
                        </AlertRoot>
                      )))}

                  {target?.kind !== 'network' && (
                    <Flex gap={3} align="flex-start">
                      <FieldRoot flex="1">
                        <FieldLabel>
                          {t('accountManagement.invite.form.permission.label')}
                        </FieldLabel>
                        <NativeSelectRoot size="sm">
                          <NativeSelectField
                            {...register('permission')}
                            items={[
                              {
                                value: 'Member',
                                label: t(
                                  'communities.members.permission.member'
                                ),
                              },
                              {
                                value: 'Administrator',
                                label: t(
                                  'communities.members.permission.admin'
                                ),
                              },
                              {
                                value: 'Owner',
                                label: t(
                                  'communities.members.permission.owner'
                                ),
                              },
                            ]}
                          />
                        </NativeSelectRoot>
                      </FieldRoot>
                      <FieldRoot flex="1">
                        <FieldLabel>
                          {t(
                            'accountManagement.invite.form.communityRole.label'
                          )}
                        </FieldLabel>
                        <NativeSelectRoot size="sm">
                          <NativeSelectField
                            {...register('communityRoleSelect')}
                            items={getCommunityRoleOptions(
                              existingUser?.gender
                            )}
                          />
                        </NativeSelectRoot>
                        {communityRoleSelect === '__other__' && (
                          <Input
                            mt={1}
                            size="sm"
                            placeholder={t(
                              'accountManagement.invite.form.communityRole.customPlaceholder'
                            )}
                            {...register('communityRoleCustom')}
                          />
                        )}
                      </FieldRoot>
                    </Flex>
                  )}

                  <FieldRoot>
                    <FieldLabel>
                      {t('accountManagement.invite.form.message.label')}
                    </FieldLabel>
                    <Textarea rows={12} {...register('message')} />
                  </FieldRoot>
                  <AlertRoot status="info" variant="surface">
                    <AlertIndicator />
                    <AlertTitle>
                      {t(
                        target?.kind === 'community' && existingUser
                          ? 'accountManagement.invite.form.help_existingUser'
                          : target?.kind === 'network'
                            ? 'accountManagement.invite.form.help_network'
                            : 'accountManagement.invite.form.help'
                      )}
                    </AlertTitle>
                  </AlertRoot>
                </DialogBody>
                <DialogFooter>
                  <DialogActionTrigger asChild>
                    <Button variant="outline" colorPalette="gray">
                      {t('accountManagement.invite.form.cancel')}
                    </Button>
                  </DialogActionTrigger>
                  <Button
                    type={'submit'}
                    disabled={isAlreadyMember || membershipCheckLoading}
                  >
                    <FaPaperPlane /> {t('global:send')}
                  </Button>
                </DialogFooter>
                <DialogCloseTrigger colorPalette="gray" />
              </form>
            </Stack>
          </Box>
          {target?.kind === 'community' && (
            <Box
              flex="1"
              minW={0}
              alignSelf="stretch"
              display="flex"
              flexDirection="column"
              data-tour={DATA_TOUR_NETWORK_MEMBERS.invitationShareLink}
            >
              <Box
                flex="1"
                display="flex"
                flexDirection="column"
                gap={2}
                bgGradient="to-tr"
                gradientFrom="purple.400"
                gradientTo="pink.400"
                roundedRight="4xl"
                pt="120px"
                px={5}
                pb={6}
              >
                <Heading size={'xl'}>
                  {t('accountManagement.invite.shareLink.title')}
                </Heading>
                <Text fontSize="sm" color="white">
                  {t('accountManagement.invite.shareLink.help')}
                </Text>
                <ClipboardRoot value={inviteLink} cursor={'copy'}>
                  <Flex gap="2">
                    <ClipboardButton
                      w={'full'}
                      variant={'solid'}
                      colorPalette="brand"
                    />
                  </Flex>
                </ClipboardRoot>
              </Box>
            </Box>
          )}
        </Flex>
      </DialogContent>
    </DialogRoot>
  )
}
