import 'react-phone-number-input/style.css'
import 'yup-phone'

import { Box, HStack, Stack } from '@chakra-ui/react'
import React, { FormEvent, useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { GenderForm } from '@/components/atoms/Form/GenderForm'
import { LanguageSwitcher } from '@/components/atoms/LanguageSwitcher'
import { ThemeModeForm } from '@/components/molecules/Form/AccountManagement/User/Preferences/Appearence/ThemeModeForm'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { UserAppearanceFormValues } from '@/components/views/accountManagement/preferences/MyPreferences.types'
import {
  ThemeMode,
  UserAppearenceForm__UserFragment,
  WeekStartDay,
} from '@/graphql/api/generated'

export const UserAppearenceForm = ({
  onSubmit,
  user,
}: {
  onSubmit: (values: UserAppearanceFormValues) => void
  user?: UserAppearenceForm__UserFragment
}) => {
  const { t, i18n } = useTranslation()
  const methods = useForm<UserAppearanceFormValues>({
    defaultValues: {
      settings: {
        themeMode: user?.settings?.themeMode ?? ThemeMode.System,
        weekStartDay: user?.settings?.weekStartDay ?? WeekStartDay.Monday,
      },
      gender: user?.gender,
    },
  })
  useEffect(() => {
    methods.setValue('gender', user?.gender ?? '')
  }, [i18n.language, methods, user?.gender])
  const {
    handleSubmit,
    register,
    formState: { isSubmitting },
  } = methods

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Box>
          <input
            type="hidden"
            {...register('settings.id')}
            value={user?.settings?.id}
          />
        </Box>
        <Stack gap={5} direction="column">
          <ThemeModeForm
            {...register('settings.themeMode', {
              value: user?.settings?.themeMode,
            })}
          />
          <LanguageSwitcher
            onChange={(language: string | FormEvent<HTMLDivElement>) => {
              i18n.changeLanguage(language as string)
              methods.setValue('settings.language', language as string)
            }}
            orientation="vertical"
          />
          <Field
            id="gender"
            label={t('accountManagement.my.profile.form.gender.label')}
            helperText={t('accountManagement.my.profile.form.gender.help')}
          >
            <GenderForm required={false} register={register('gender')} />
          </Field>
          <Field
            label={t(
              'register.wizard.preferences.dataPrivacy.weekStartDay.title'
            )}
            helperText={t(
              'register.wizard.preferences.dataPrivacy.weekStartDay.help'
            )}
          >
            <NativeSelectRoot size="sm">
              <NativeSelectField
                {...register('settings.weekStartDay', {
                  value: user?.settings?.weekStartDay ?? WeekStartDay.Monday,
                })}
                items={[
                  {
                    value: WeekStartDay.Monday,
                    label: t(
                      'register.wizard.preferences.dataPrivacy.weekStartDay.monday'
                    ),
                  },
                  {
                    value: WeekStartDay.Sunday,
                    label: t(
                      'register.wizard.preferences.dataPrivacy.weekStartDay.sunday'
                    ),
                  },
                ]}
              />
            </NativeSelectRoot>
          </Field>

          <HStack>
            <Button
              fontFamily="heading"
              mt={8}
              loading={isSubmitting}
              type="submit"
            >
              {user && t('global:save')}
            </Button>
          </HStack>
        </Stack>
      </form>
    </FormProvider>
  )
}
