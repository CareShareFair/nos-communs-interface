import { Flex, Stack, Text, VStack } from '@chakra-ui/react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { ToggleForm } from '@/components/atoms/Form/ToggleForm'
import { Heading } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { ThemeModeForm } from '@/components/molecules/Form/AccountManagement/User/Preferences/Appearence/ThemeModeForm'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { useStepWizard } from '@/components/wizard/StepWizardContext'
import { CommunicationMode, WeekStartDay } from '@/graphql/api/generated'

export const PreferencesForm = ({
  onSubmit,
}: {
  onSubmit: (data: RegisterWizardPreferencesFormData) => void
}) => {
  const {
    handleSubmit,
    register,
    control,
    watch,
    formState: { errors },
  } = useFormContext<RegisterWizardPreferencesFormData>()
  const { prev, currentStep, minStep } = useStepWizard()

  const watchedData = watch()
  const { t } = useTranslation()

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack
        gap={{ base: '6', md: '8' }}
        bg={useColorModeValue('white', 'gray.800')}
        // Nos Communs : marges réduites sur téléphone (tout tient en largeur).
        p={{ base: '4', md: '8' }}
        rounded="2xl"
        shadow="lg"
      >
        <Flex mt={{ base: '2', md: '8' }} gap={5} direction="column">
          <VStack gap="3" textAlign="center">
            <Heading fontWeight="medium">
              {t('register.wizard.preferences.themeMode.title')}
            </Heading>
            <EmphasisText color="brand.fg">
              {t('register.wizard.preferences.themeMode.description')}
            </EmphasisText>
            <ThemeModeForm />
          </VStack>
          <Stack gap="6">
            <Stack gap="1">
              <Text fontWeight="semibold" textStyle="lg">
                {t('register.wizard.preferences.dataPrivacy.title')}
              </Text>
              <EmphasisText color="brand.fg">
                {t('register.wizard.preferences.dataPrivacy.description')}
              </EmphasisText>
            </Stack>
            <Stack gap="6">
              <Controller
                name="abbreviatedName"
                control={control}
                render={({ field }) => (
                  <ToggleForm
                    title={t(
                      'register.wizard.preferences.dataPrivacy.abbreviatedName.title'
                    )}
                    description={t(
                      'register.wizard.preferences.dataPrivacy.abbreviatedName.description'
                    )}
                    checked={watchedData.abbreviatedName}
                    onCheckedChange={(checked: boolean) =>
                      field.onChange(checked)
                    }
                  />
                )}
              />
            </Stack>
            <Flex>
              <Field
                label={t(
                  'register.wizard.preferences.dataPrivacy.preferedCommunicationMode.title'
                )}
                helperText={t(
                  'register.wizard.preferences.dataPrivacy.preferedCommunicationMode.help'
                )}
                errorText={errors.preferedCommunicationMode?.message}
              >
                <NativeSelectRoot size="sm">
                  <NativeSelectField
                    {...register('preferedCommunicationMode')}
                    items={[
                      {
                        value: CommunicationMode.Email,
                        label: t(
                          'register.wizard.preferences.dataPrivacy.preferedCommunicationMode.email'
                        ),
                      },
                      {
                        value: CommunicationMode.Phone,
                        label: t(
                          'register.wizard.preferences.dataPrivacy.preferedCommunicationMode.phone'
                        ),
                      },
                    ]}
                  />
                </NativeSelectRoot>
              </Field>
            </Flex>
            <Flex>
              <Field
                label={t(
                  'register.wizard.preferences.dataPrivacy.weekStartDay.title'
                )}
                helperText={t(
                  'register.wizard.preferences.dataPrivacy.weekStartDay.help'
                )}
                errorText={errors.weekStartDay?.message}
              >
                <NativeSelectRoot size="sm">
                  <NativeSelectField
                    {...register('weekStartDay')}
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
            </Flex>
          </Stack>

          <Flex justify={'center'}>
            <PrevNextNav
              empilerSurTelephone
              prev={{
                onClick: prev,
                // Locked at the floor: an authenticated user (SSO onboarding)
                // starts at `minStep` and must never navigate back to
                // Welcome/Credentials.
                disabled: currentStep <= minStep,
              }}
              next={{
                type: 'submit',
                // Nos Communs (lot A) : ce bouton termine l'inscription.
                title: t('nosCommuns.navigation.terminerInscription'),
              }}
            />
          </Flex>
        </Flex>
      </Stack>
    </form>
  )
}
