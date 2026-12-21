import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { Card } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { Heading } from '@/components/atoms/Heading'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { UserAppearenceForm } from '@/components/molecules/Form/AccountManagement/User/Preferences/Appearence/UserAppearenceForm'
import { UserPrivacyForm } from '@/components/molecules/Form/AccountManagement/User/Preferences/Privacy/UserPrivacyForm'
import {
  inContextualUserSpace,
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { useColorModeValue } from '@/components/ui/color-mode'
import { FormSection } from '@/components/ui/form-section'
import { UserPreferencesFormValues } from '@/components/views/accountManagement/preferences/MyPreferences.types'
import {
  UpdateUserDocument,
  UserPreferencesDocument,
} from '@/graphql/api/generated'
import { ExigencesDocuments } from '@/nosCommuns/documents/ExigencesDocuments'

const MyPreferences = ({ user: { id } }: WithUserProps) => {
  const { t } = useTranslation()
  const cardBgColor = useColorModeValue('white', 'gray.800')
  const client = useApolloClient()
  const { data, error } = useQuery(UserPreferencesDocument, {
    variables: {
      id,
    },
  })
  const auth = useAuth()
  const user = data?.user
  const [updateUser] = useMutation(UpdateUserDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const onUpdateSubmit = (input: UserPreferencesFormValues) => {
    if (user) {
      updateUser({
        variables: {
          input: {
            id: user.id,
            ...input,
          },
        },
      }).then((r) => {
        if (r.data?.updateUser?.user) {
          const returnedUser = r.data?.updateUser?.user
          toast.success(
            t('accountManagement.my.preferences.update.toast.success')
          )
          auth.signin(returnedUser)
          return
        }
        toast.error(
          t('accountManagement.my.preferences.updateStatus.toast.error')
        )
      })
    }
  }

  if (error) {
    return t('global:error')
  }

  if (!user) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('accountManagement.my.preferences.title')} />

      <Heading size="3xl" py="6">
        {t('accountManagement.my.preferences.title')}
      </Heading>
      <Card.Root mb="20" rounded="2xl" p={'10'} bgColor={cardBgColor}>
        <Card.Body gap={10}>
          <FormSection
            title={t('accountManagement.my.preferences.privacy.title')}
            description={t('accountManagement.my.preferences.privacy.subTitle')}
          >
            <UserPrivacyForm user={user} onSubmit={onUpdateSubmit} />
          </FormSection>
          {/* Nos Communs : contrat ou récapitulatif obligatoire pour mes objets. */}
          <ExigencesDocuments niveau="member" id={user.id} />
          <FormSection
            title={t('accountManagement.my.preferences.appearence.title')}
            description={
              <EmphasisText color="brand.fg">
                {t('accountManagement.my.preferences.appearence.subTitle')}
              </EmphasisText>
            }
          >
            <UserAppearenceForm user={user} onSubmit={onUpdateSubmit} />
          </FormSection>
        </Card.Body>
      </Card.Root>
    </>
  )
}

/** Account-hub page: injects `user` without a second sidebar (hub chrome only). */
export const MyPreferencesPage = inContextualUserSpace(MyPreferences)

export const MyPreferencesView = inUserSpace(MyPreferences)
