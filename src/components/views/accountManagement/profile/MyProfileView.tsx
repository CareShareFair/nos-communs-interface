import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { Card, Flex } from '@chakra-ui/react'
import { base64ToFile } from '@utils/image'
import React from 'react'
import { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuShieldCheck } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { Heading } from '@/components/atoms/Heading'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { ChangePasswordForm } from '@/components/molecules/Form/AccountManagement/User/ChangePasswordForm'
import { DeleteUserForm } from '@/components/molecules/Form/AccountManagement/User/DeleteUserForm'
import { InsuranceCertificateFormBlock } from '@/components/molecules/Form/AccountManagement/User/InsuranceCertificateFormBlock'
import { LocationForm } from '@/components/molecules/Form/AccountManagement/User/LocationForm/LocationForm'
import { ProfileTotpSection } from '@/components/molecules/Form/AccountManagement/User/ProfileTotpSection'
import { UserForm } from '@/components/molecules/Form/AccountManagement/User/UserForm'
import { UserProfileFormValues } from '@/components/molecules/Form/AccountManagement/User/UserForm.types'
import {
  inContextualUserSpace,
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { FormSection } from '@/components/ui/form-section'
import {
  ChangePasswordUserDocument,
  DeleteUserDocument,
  UpdateUserDocument,
  UserProfile__UserFragment as User,
  UserProfileDocument,
} from '@/graphql/api/generated'
import { StaticPagesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate } from '@/routing'

const MyProfile = ({ user: { id } }: WithUserProps) => {
  const { t } = useTranslation()
  const cardBgColor = useColorModeValue('white', 'gray.800')
  const client = useApolloClient()
  const navigate = useNavigate()
  const { data, error } = useQuery(UserProfileDocument, {
    variables: {
      id,
    },
  })
  const auth = useAuth()
  const user = data?.user
  const [changePassword] = useMutation(ChangePasswordUserDocument)
  const onChangePasswordSubmit = async (values: FieldValues) => {
    if (!user) {
      return
    }
    await changePassword({
      variables: {
        id,
        currentPassword: values.currentPass,
        newPassword: values.newPass,
      },
    }).then((r) => {
      if (r.data?.changePasswordUser?.user) {
        toast.success(t('toasts:global.ok'))
        return
      }
      toast.error(t('toasts:global.error'))
    })
  }
  const [updateUser] = useMutation(UpdateUserDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [deleteUser] = useMutation(DeleteUserDocument)
  const onUpdateSubmit = ({ avatar, ...values }: UserProfileFormValues) => {
    if (user) {
      updateUser({
        variables: {
          input: {
            id: user.id,
            avatar: avatar ? base64ToFile(avatar) : null,
            ...values,
          },
        },
      }).then((r) => {
        if (r.data?.updateUser?.user) {
          const returnedUser = r.data?.updateUser?.user
          toast.success(t('toasts:accountManagement.my.profile.update.success'))
          auth.signin(returnedUser)
          return
        }
        toast.error(t('toasts:accountManagement.my.profile.update.error'))
      })
    }
  }
  const onDelete = async (u: User) => {
    await deleteUser({
      variables: {
        id: u.id,
      },
    }).then((r) => {
      if (r.data?.deleteUser === null) {
        toast.error('Oups')
        return
      }
      toast.success(t('toasts:accountManagement.deleteAccount.success'), {
        // @ts-expect-error
        icon: '😿',
      })
      document.body.scrollTop = 0
      document.documentElement.scrollTop = 0
      auth.signout(() => {
        navigate(StaticPagesRoutes.Home, { replace: true })
      })
    })
  }

  return (
    (error && <p>{t('global:error')}</p>) ||
    (user && (
      <>
        <Meta title={t(`accountManagement.my.profile.title`)} />

        <Flex
          justifyContent="space-between"
          align={'end'}
          py="6"
          gap={3}
          flexWrap="wrap"
        >
          <Heading size="3xl" as={'h1'}>
            {t('accountManagement.my.profile.title')}
          </Heading>
          <Button colorPalette={'brand'} asChild>
            <Link
              to={generatePath(UserRoutes.Profile, {
                slug: user.slug,
              })}
            >
              {t('accountManagement.my.profile.showPublicPage')}
            </Link>
          </Button>
        </Flex>
        {/* Nos Communs : marge intérieure réduite sur téléphone (les champs faisaient 220 px). */}
        <Card.Root
          mb="20"
          rounded="2xl"
          p={{ base: 0, md: 4, lg: 6 }}
          bgColor={cardBgColor}
        >
          <Card.Body gap={10}>
            <FormSection
              title={t('accountManagement.my.profile.userInformations.title')}
              description={t(
                'accountManagement.my.profile.userInformations.subTitle'
              )}
            >
              <UserForm user={user} onSubmit={onUpdateSubmit} />
            </FormSection>
            <FormSection
              title={t('accountManagement.my.profile.location.title')}
              description={t('accountManagement.my.profile.location.subTitle')}
            >
              <LocationForm user={user} />
            </FormSection>
            <FormSection
              title={t(
                'accountManagement.my.profile.insuranceCertificate.title'
              )}
              description={t(
                'accountManagement.my.profile.insuranceCertificate.description'
              )}
              emphasisColor="brand.fg"
            >
              <InsuranceCertificateFormBlock user={user} />
            </FormSection>
            <FormSection
              title={t('accountManagement.my.profile.changePassword.title')}
              description={t(
                'accountManagement.my.profile.changePassword.subTitle'
              )}
              emphasisColor="brand.fg"
            >
              <ChangePasswordForm
                onSubmit={(values: FieldValues) =>
                  onChangePasswordSubmit(values)
                }
              />
            </FormSection>
            <FormSection
              title={t('accountManagement.my.profile.twoFactor.title')}
              description={t(
                'accountManagement.my.profile.twoFactor.description'
              )}
              legendIcon={LuShieldCheck}
              legendIconColor="teal.400"
              emphasisColor="brand.fg"
            >
              <ProfileTotpSection token={auth.token} />
            </FormSection>
            <FormSection
              title={t('accountManagement.my.profile.dangerZone.title')}
              description={t(
                'accountManagement.my.profile.dangerZone.subTitle'
              )}
            >
              <DeleteUserForm onSubmit={() => onDelete(user as User)} />
            </FormSection>
          </Card.Body>
        </Card.Root>
      </>
    )) || <FullScreenLoader />
  )
}

/** Account-hub page: injects `user` without a second sidebar (hub chrome only). */
export const MyProfilePage = inContextualUserSpace(MyProfile)

export const MyProfileView = inUserSpace(MyProfile)
