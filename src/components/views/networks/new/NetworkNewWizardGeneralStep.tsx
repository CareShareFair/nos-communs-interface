'use client'

import {
  Badge,
  Field,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useRef } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { NetworkCardPreview } from '@/components/molecules/Cards/NetworkCard/NetworkCardPreview'
import { NetworkColorPickerField } from '@/components/molecules/Form/Networks/NetworkColorPickerField'
import { StepperDiptychLayout } from '@/components/templates/StepperDiptychLayout'
import { Alert } from '@/components/ui/alert'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { ORGANIZATION_KIND_ICONS } from '@/components/views/networks/my/settings/organizationKind/networkOrganizationKindView'
import { NetworkTerritoryFields } from '@/components/views/networks/my/settings/territory/NetworkTerritoryFields'
import {
  ORGANIZATION_KINDS,
  OrganizationKind,
  organizationKindKey,
} from '@/domain/network/organizationKind'
import {
  type CollectivitySearchHit,
  fetchCollectivityLocationBySiret,
} from '@/domain/territory/collectivitySearch'

import { NetworkNewWizardStepNav } from './NetworkNewWizardStepNav'
import { useNetworkWizardNav } from './NetworkWizardNavContext'
import type { NetworkWizardFormValues } from './networkWizardTypes'

function NetworkNewWizardGeneralLivePreview() {
  const { control } = useFormContext<NetworkWizardFormValues>()
  const name = useWatch({ control, name: 'name' }) ?? ''
  const primaryColor = useWatch({ control, name: 'primaryColor' })

  return (
    <NetworkCardPreview
      name={name}
      description=""
      primaryColor={primaryColor || undefined}
    />
  )
}

function NetworkNewWizardGeneralFields() {
  const { t } = useTranslation()
  const { planIntent, territory } = useNetworkWizardNav()
  const {
    register,
    control,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = useFormContext<NetworkWizardFormValues>()
  const selectedOrgKind = useWatch({ control, name: 'organizationKind' })

  // Track the last auto-filled values so switching collectivity updates them
  // without clobbering a custom name or address typed by the user.
  const lastAutoFilledNameRef = useRef<string | null>(null)
  const lastAutoFilledAddressRef = useRef<string | null>(null)
  const lastLocationSiretRef = useRef<string | null>(null)

  const prefillNameIfUntouched = useCallback(
    (nextName: string) => {
      const currentName = getValues('name').trim()
      if (currentName === '' || currentName === lastAutoFilledNameRef.current) {
        setValue('name', nextName, { shouldValidate: true })
        lastAutoFilledNameRef.current = nextName
      }
    },
    [getValues, setValue]
  )

  const prefillLocationIfUntouched = useCallback(
    (loc: { address: string; latitude: string; longitude: string }) => {
      const currentAddress = getValues('address').trim()
      if (
        currentAddress === '' ||
        currentAddress === lastAutoFilledAddressRef.current
      ) {
        setValue('address', loc.address)
        setValue('latitude', loc.latitude)
        setValue('longitude', loc.longitude)
        setValue('explicitLocationLabel', loc.address)
        lastAutoFilledAddressRef.current = loc.address
      }
    },
    [getValues, setValue]
  )

  // Immediate prefill when the user picks a collectivity from the name/city search dropdown.
  const handleSelectCollectivity = useCallback(
    (hit: CollectivitySearchHit) => {
      prefillNameIfUntouched(hit.name)
      if (hit.address && hit.latitude && hit.longitude) {
        lastLocationSiretRef.current = hit.siret
        prefillLocationIfUntouched({
          address: hit.address,
          latitude: hit.latitude,
          longitude: hit.longitude,
        })
      }
    },
    [prefillLocationIfUntouched, prefillNameIfUntouched]
  )

  // Prefill official INSEE name & head-office location when a SIRET resolves via TerritoryLookup.
  useEffect(() => {
    if (
      selectedOrgKind !== OrganizationKind.LocalAuthority ||
      territory.lookup.status !== 'found'
    ) {
      return
    }
    const officialName = territory.lookup.territory.name
    if (officialName) {
      prefillNameIfUntouched(officialName)
    }

    const siret = territory.values.siret
    if (!siret || lastLocationSiretRef.current === siret) {
      return
    }
    lastLocationSiretRef.current = siret

    const controller = new AbortController()
    void fetchCollectivityLocationBySiret(siret, controller.signal)
      .then((loc) => {
        if (loc && !controller.signal.aborted) {
          prefillLocationIfUntouched(loc)
        }
      })
      .catch(() => {
        // Non-blocking: the user can still enter or adjust the address manually.
      })

    return () => controller.abort()
  }, [
    selectedOrgKind,
    territory.lookup,
    territory.values.siret,
    prefillLocationIfUntouched,
    prefillNameIfUntouched,
  ])

  const orgPrefix = 'networks.edit.organizationKind'

  return (
    <VStack gap={6} w="full" align="stretch">
      {planIntent === 'signature' ? (
        <Alert
          status="info"
          colorPalette="brand"
          icon={<Icon as={LuSparkles} />}
          title={t('networks.wizard.planBanner.signature.title')}
        >
          {t('networks.wizard.planBanner.signature.description')}
        </Alert>
      ) : (
        <HStack
          p="3"
          rounded="xl"
          bg="bg.subtle"
          borderWidth="1px"
          borderColor="border"
          justify="space-between"
          wrap="wrap"
          gap="2"
        >
          <Text textStyle="sm" fontWeight="medium">
            {t('networks.wizard.planBanner.network.title')}
          </Text>
          <Badge colorPalette="brand" variant="subtle" rounded="full">
            {t('networks.wizard.planBanner.network.badge')}
          </Badge>
        </HStack>
      )}

      <Field.Root>
        <Field.Label>{t(`${orgPrefix}.title`)}</Field.Label>
        <Field.HelperText>
          {t('networks.wizard.general.organizationKind.helper')}
        </Field.HelperText>
        <Controller
          control={control}
          name="organizationKind"
          render={({ field }) => (
            <RadioCardRoot
              size="sm"
              value={field.value ?? undefined}
              onValueChange={(event) =>
                field.onChange(event.value as OrganizationKind)
              }
              width="full"
              mt="2"
            >
              <SimpleGrid columns={{ base: 1, sm: 3 }} gap="2.5">
                {ORGANIZATION_KINDS.map((kind) => {
                  const key = organizationKindKey(kind)
                  return (
                    <RadioCardItem
                      key={kind}
                      value={kind}
                      indicatorPlacement="start"
                      icon={
                        <Icon
                          as={ORGANIZATION_KIND_ICONS[kind]}
                          boxSize="4"
                          color="fg.muted"
                        />
                      }
                      label={t(`${orgPrefix}.kinds.${key}.label`)}
                      description={t(`${orgPrefix}.kinds.${key}.description`)}
                    />
                  )
                })}
              </SimpleGrid>
            </RadioCardRoot>
          )}
        />
      </Field.Root>

      {selectedOrgKind === OrganizationKind.LocalAuthority && (
        <Stack
          gap="3"
          p={{ base: 4, md: 5 }}
          rounded="xl"
          borderWidth="1px"
          bg="bg.subtle"
        >
          <Text fontSize="sm" color="fg.muted">
            {t(`${orgPrefix}.localAuthority.intro`)}
          </Text>
          <NetworkTerritoryFields
            input={territory}
            onSelectCollectivity={handleSelectCollectivity}
            autoFocus
          />
        </Stack>
      )}

      <Field.Root required invalid={!!errors.name}>
        <Field.Label>{t('networks.wizard.general.name.label')}</Field.Label>
        <Input
          {...register('name', { required: true })}
          placeholder={t('networks.wizard.general.name.placeholder')}
        />
        {errors.name && (
          <Field.ErrorText>
            {t('networks.wizard.general.name.required')}
          </Field.ErrorText>
        )}
      </Field.Root>

      <Controller
        control={control}
        name="primaryColor"
        render={({ field }) => (
          <NetworkColorPickerField
            label={t('networks.wizard.general.color.label')}
            hint={t('networks.wizard.general.color.helper')}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Field.Root>
        <Field.Label>{t('networks.wizard.general.location.label')}</Field.Label>
        <Field.HelperText>
          {t('networks.wizard.general.location.helper')}
        </Field.HelperText>
        <MapProvider>
          <AddressSearch
            key="network-wizard-address"
            placeholder={t('communities.form.address.placeholder')}
            onAddressChanged={(event) => {
              const { coordinates, address, label } = event
              if (!coordinates?.lat || !coordinates?.lng) {
                return
              }
              // Nos Communs: a network keeps no town apart, so the whole address.
              setValue('address', label || address || '')
              setValue('latitude', `${coordinates.lat}`)
              setValue('longitude', `${coordinates.lng}`)
              setValue('explicitLocationLabel', label || address || '')
            }}
            defaultValue={{
              address: watch('address') || null,
              latitude: watch('latitude') || null,
              longitude: watch('longitude') || null,
            }}
            mode="light"
          />
        </MapProvider>
      </Field.Root>
    </VStack>
  )
}

export const NetworkNewWizardGeneralStep = () => {
  const { t } = useTranslation()

  return (
    <StepperDiptychLayout
      title={t('networks.wizard.steps.general.title')}
      description={t('networks.wizard.steps.general.description')}
      shellGradient
      rightContentAlignment="center"
      leftElement={
        <Stack gap={{ base: 6, md: 8 }} w="full" maxW="xl" alignSelf="stretch">
          <NetworkNewWizardGeneralFields />
          <NetworkNewWizardStepNav />
        </Stack>
      }
      rightElement={<NetworkNewWizardGeneralLivePreview />}
    />
  )
}
