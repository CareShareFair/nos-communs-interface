'use client'

import {
  Badge,
  Button,
  Flex,
  HStack,
  Icon,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPlus, LuWrench, LuX } from 'react-icons/lu'

import { OrganizationKind } from '@/domain/network/organizationKind'
import {
  type ChildCollectivitiesResult,
  fetchChildCollectivities,
  MUTUALISED_SERVICE_PRESETS,
} from '@/domain/territory/childCollectivities'
import { ChildCollectivitiesTreeSelector } from '@/domain/territory/ChildCollectivitiesTreeSelector'

import { useNetworkWizardNav } from './NetworkWizardNavContext'
import type {
  NetworkWizardFormValues,
  PendingMutualisedService,
} from './networkWizardTypes'

/**
 * Shown in Step 2 of NetworkNewWizard when the network is a local authority:
 * 1. Multi-level tree selector for attached child collectivities (1..3 levels with per-tier & per-branch 1-click actions).
 * 2. One-click selection of mutualised services / shared competencies (+ select all + custom service input).
 */
export const LocalAuthorityCompositionSection = () => {
  const { t } = useTranslation()
  const { territory } = useNetworkWizardNav()
  const { control, setValue, getValues } =
    useFormContext<NetworkWizardFormValues>()

  const organizationKind = useWatch({ control, name: 'organizationKind' })
  const networkName = useWatch({ control, name: 'name' }) ?? ''
  const selectedChildren =
    useWatch({ control, name: 'pendingChildCollectivities' }) ?? []
  const selectedServices =
    useWatch({ control, name: 'pendingMutualisedServices' }) ?? []

  const [childrenResult, setChildrenResult] =
    useState<ChildCollectivitiesResult | null>(null)
  const [loadingChildren, setLoadingChildren] = useState(false)
  const [customServiceName, setCustomServiceName] = useState('')

  const parentSiren =
    territory.lookup.status === 'found'
      ? territory.lookup.territory.siren
      : territory.values.siret.slice(0, 9)
  const parentType =
    territory.lookup.status === 'found' ? territory.lookup.territory.type : null

  useEffect(() => {
    if (
      organizationKind !== OrganizationKind.LocalAuthority ||
      !parentSiren ||
      parentSiren.length !== 9
    ) {
      setChildrenResult(null)
      return
    }

    const controller = new AbortController()
    setLoadingChildren(true)
    void fetchChildCollectivities(
      { siren: parentSiren, territoryType: parentType },
      controller.signal
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setChildrenResult(res)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setChildrenResult(null)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingChildren(false)
        }
      })

    return () => controller.abort()
  }, [organizationKind, parentSiren, parentType])

  const selectedServiceKeys = useMemo(
    () => new Set(selectedServices.map((s) => s.key)),
    [selectedServices]
  )

  if (organizationKind !== OrganizationKind.LocalAuthority) {
    return null
  }

  const allPresetServicesSelected = MUTUALISED_SERVICE_PRESETS.every((preset) =>
    selectedServiceKeys.has(preset.key)
  )

  const toggleAllPresetServices = () => {
    const current = getValues('pendingMutualisedServices') ?? []
    const customOnly = current.filter((s) => s.key.startsWith('custom:'))
    if (allPresetServicesSelected) {
      setValue('pendingMutualisedServices', customOnly)
    } else {
      const presetItems = MUTUALISED_SERVICE_PRESETS.map((preset) => ({
        key: preset.key,
        name: t(
          `networks.wizard.composition.services.presets.${preset.i18nKey}`
        ),
      }))
      setValue('pendingMutualisedServices', [...presetItems, ...customOnly])
    }
  }

  const togglePresetService = (presetKey: string, label: string) => {
    const current = getValues('pendingMutualisedServices') ?? []
    if (current.some((s) => s.key === presetKey)) {
      setValue(
        'pendingMutualisedServices',
        current.filter((s) => s.key !== presetKey)
      )
    } else {
      setValue('pendingMutualisedServices', [
        ...current,
        { key: presetKey, name: label },
      ])
    }
  }

  const addCustomService = () => {
    const trimmed = customServiceName.trim()
    if (!trimmed) return
    const key = `custom:${trimmed.toLowerCase()}`
    const current = getValues('pendingMutualisedServices') ?? []
    if (!current.some((s) => s.key === key)) {
      const next: PendingMutualisedService = { key, name: trimmed }
      setValue('pendingMutualisedServices', [...current, next])
    }
    setCustomServiceName('')
  }

  const removeService = (key: string) => {
    const current = getValues('pendingMutualisedServices') ?? []
    setValue(
      'pendingMutualisedServices',
      current.filter((s) => s.key !== key)
    )
  }

  const customServices = selectedServices.filter((s) =>
    s.key.startsWith('custom:')
  )

  const helperText =
    childrenResult && childrenResult.items.length > 0
      ? t('networks.wizard.composition.childCollectivities.helper', {
          parent:
            networkName.trim() ||
            (territory.lookup.status === 'found'
              ? territory.lookup.territory.name
              : ''),
          count: childrenResult.items.length,
        })
      : undefined

  return (
    <Stack gap={6} w="full">
      {/* 1. Multi-level attached child collectivities tree */}
      <ChildCollectivitiesTreeSelector
        result={childrenResult}
        loading={loadingChildren}
        selected={selectedChildren}
        onSelectedChange={(next) =>
          setValue('pendingChildCollectivities', next)
        }
        helperText={helperText}
      />

      {/* 2. Mutualised services / shared competencies */}
      <Stack
        gap={3}
        p={{ base: 4, md: 5 }}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border"
        bg="bg.subtle"
      >
        <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
          <HStack gap={2}>
            <Icon as={LuWrench} color="brand.fg" boxSize="5" />
            <Text fontWeight="bold" textStyle="md">
              {t('networks.wizard.composition.services.title')}
            </Text>
            {selectedServices.length > 0 && (
              <Badge colorPalette="brand" variant="subtle" rounded="full">
                {selectedServices.length}
              </Badge>
            )}
          </HStack>
          <Button
            type="button"
            size="sm"
            rounded="full"
            colorPalette="brand"
            variant={allPresetServicesSelected ? 'outline' : 'solid'}
            onClick={toggleAllPresetServices}
          >
            {allPresetServicesSelected
              ? t('networks.wizard.composition.services.deselectAll')
              : t('networks.wizard.composition.services.selectAll', {
                  count: MUTUALISED_SERVICE_PRESETS.length,
                })}
          </Button>
        </Flex>

        <Text fontSize="sm" color="fg.muted">
          {t('networks.wizard.composition.services.helper')}
        </Text>

        <Flex wrap="wrap" gap={2}>
          {MUTUALISED_SERVICE_PRESETS.map((preset) => {
            const label = t(
              `networks.wizard.composition.services.presets.${preset.i18nKey}`
            )
            const active = selectedServiceKeys.has(preset.key)
            return (
              <Button
                key={preset.key}
                type="button"
                size="sm"
                rounded="full"
                colorPalette="brand"
                variant={active ? 'solid' : 'outline'}
                aria-pressed={active}
                onClick={() => togglePresetService(preset.key, label)}
              >
                {active && <LuCheck />}
                {label}
              </Button>
            )
          })}

          {customServices.map((service) => (
            <Button
              key={service.key}
              type="button"
              size="sm"
              rounded="full"
              colorPalette="brand"
              variant="solid"
              onClick={() => removeService(service.key)}
            >
              {service.name}
              <LuX />
            </Button>
          ))}
        </Flex>

        <HStack gap={2} pt={1}>
          <Input
            size="sm"
            bg="bg.panel"
            value={customServiceName}
            onChange={(e) => setCustomServiceName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addCustomService()
              }
            }}
            placeholder={t(
              'networks.wizard.composition.services.customPlaceholder'
            )}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={addCustomService}
            disabled={!customServiceName.trim()}
            flexShrink={0}
          >
            <LuPlus />
            {t('global:add')}
          </Button>
        </HStack>
      </Stack>
    </Stack>
  )
}
