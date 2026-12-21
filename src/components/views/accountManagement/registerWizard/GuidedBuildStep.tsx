'use client'

import {
  Badge,
  Button,
  chakra,
  Flex,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowLeft,
  LuArrowRight,
  LuCheck,
  LuNetwork,
  LuPlus,
  LuUsers,
  LuWrench,
  LuX,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Field } from '@/components/ui/field'
import { STANDARD_COMMUNITY_TYPES } from '@/components/views/networks/builder/communityTypeOptions'
import { OrganizationKind } from '@/domain/network/organizationKind'
import {
  type ChildCollectivitiesResult,
  fetchChildCollectivities,
  MUTUALISED_SERVICE_PRESETS,
} from '@/domain/territory/childCollectivities'
import { ChildCollectivitiesTreeSelector } from '@/domain/territory/ChildCollectivitiesTreeSelector'
import type { CollectivitySearchHit } from '@/domain/territory/collectivitySearch'
import { CollectivitySearchField } from '@/domain/territory/CollectivitySearchField'
import type { TerritoryLookupState } from '@/domain/territory/territoryLookupState'

import { DraftCommunitiesListEditor } from './DraftCommunitiesListEditor'
import {
  isDraftReadyToFinalize,
  type OnboardingDraft,
  type OnboardingStructureMode,
} from './onboardingDraft'
import { parsePastedList } from './pasteListParser'

interface GuidedBuildStepProps {
  draft: OnboardingDraft
  onChange: (next: OnboardingDraft) => void
  onBack: () => void
  onNext: () => void
}

/**
 * Step 2: Value-first live builder.
 * Users search their collectivity or name their network/community and optionally add
 * attached communes, mutualised services, or initial communities while watching the
 * live graph grow on the right — before creating an account.
 */
export const GuidedBuildStep = ({
  draft,
  onChange,
  onBack,
  onNext,
}: GuidedBuildStepProps) => {
  const { t } = useTranslation()
  const [childrenResult, setChildrenResult] =
    useState<ChildCollectivitiesResult | null>(null)
  const [loadingChildren, setLoadingChildren] = useState(false)
  const [customServiceName, setCustomServiceName] = useState('')

  const isLocalAuthority = draft.audience === 'local_authority'

  // Anonymous-safe lookup state derived directly from the selected search hit (no GraphQL auth needed).
  const anonymousLookup = useMemo<TerritoryLookupState>(() => {
    if (!draft.siret || draft.siret.length !== 14) {
      return { status: 'empty' }
    }
    return {
      status: 'found',
      territory: {
        siret: draft.siret,
        siren: draft.siren ?? draft.siret.slice(0, 9),
        name: draft.name,
        type: draft.territoryLevelLabel ?? '',
        population: null,
        departmentCode: null,
        regionCode: null,
      } as TerritoryLookupState extends { territory: infer T } ? T : never,
    }
  }, [draft.name, draft.siren, draft.siret, draft.territoryLevelLabel])

  useEffect(() => {
    if (!isLocalAuthority || !draft.siren || draft.siren.length !== 9) {
      setChildrenResult(null)
      return
    }

    const controller = new AbortController()
    setLoadingChildren(true)
    void fetchChildCollectivities(
      {
        siren: draft.siren,
        territoryType: draft.territoryLevelLabel ?? null,
      },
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
  }, [isLocalAuthority, draft.siren, draft.territoryLevelLabel])

  const selectedServiceKeys = useMemo(
    () => new Set(draft.mutualisedServices.map((s) => s.key)),
    [draft.mutualisedServices]
  )

  const handleSelectCollectivity = (hit: CollectivitySearchHit) => {
    onChange({
      ...draft,
      name: hit.name,
      siret: hit.siret,
      siren: hit.siren,
      address: hit.address ?? undefined,
      city: hit.city ?? undefined,
      latitude: hit.latitude ?? undefined,
      longitude: hit.longitude ?? undefined,
      territoryLevelLabel: hit.levelLabel,
      childCollectivities: [],
    })
  }

  const handleModeSwitch = (mode: OnboardingStructureMode) => {
    onChange({
      ...draft,
      mode,
      organizationKind:
        mode === 'network'
          ? draft.audience === 'association'
            ? OrganizationKind.Association
            : OrganizationKind.Company
          : undefined,
    })
  }

  const allPresetServicesSelected = MUTUALISED_SERVICE_PRESETS.every((preset) =>
    selectedServiceKeys.has(preset.key)
  )

  const toggleAllPresetServices = () => {
    const customOnly = draft.mutualisedServices.filter((s) =>
      s.key.startsWith('custom:')
    )
    if (allPresetServicesSelected) {
      onChange({
        ...draft,
        mutualisedServices: customOnly,
      })
    } else {
      const presetItems = MUTUALISED_SERVICE_PRESETS.map((preset) => ({
        key: preset.key,
        name: t(
          `networks.wizard.composition.services.presets.${preset.i18nKey}`
        ),
      }))
      onChange({
        ...draft,
        mutualisedServices: [...presetItems, ...customOnly],
      })
    }
  }

  const togglePresetService = (presetKey: string, label: string) => {
    const exists = selectedServiceKeys.has(presetKey)
    onChange({
      ...draft,
      mutualisedServices: exists
        ? draft.mutualisedServices.filter((s) => s.key !== presetKey)
        : [...draft.mutualisedServices, { key: presetKey, name: label }],
    })
  }

  const addCustomServicesFromText = (rawText: string) => {
    const parsed = parsePastedList(rawText)
    if (parsed.items.length === 0) return

    const existingKeys = new Set(draft.mutualisedServices.map((s) => s.key))
    const added: Array<{ key: string; name: string }> = []
    for (const item of parsed.items) {
      const key = `custom:${item.toLowerCase()}`
      if (!existingKeys.has(key)) {
        existingKeys.add(key)
        added.push({ key, name: item })
      }
    }

    if (added.length > 0) {
      const prevServices = draft.mutualisedServices
      onChange({
        ...draft,
        mutualisedServices: [...prevServices, ...added],
      })

      if (parsed.splitReason === 'comma') {
        const toastId = toast.info(
          <HStack justify="space-between" gap="3" align="center">
            <Text fontSize="sm">
              {t('register.guidedFlow.build.commaSplitNotice', {
                count: added.length,
              })}
            </Text>
            <Button
              size="xs"
              variant="outline"
              flexShrink={0}
              onClick={() => {
                const singleKey = `custom:${parsed.raw.toLowerCase()}`
                const restored = prevServices.some((s) => s.key === singleKey)
                  ? prevServices
                  : [...prevServices, { key: singleKey, name: parsed.raw }]
                onChange({ ...draft, mutualisedServices: restored })
                toast.dismiss(toastId)
              }}
            >
              {t('register.guidedFlow.build.commaSplitUndo')}
            </Button>
          </HStack>,
          { autoClose: 8000 }
        )
      }
    }
    setCustomServiceName('')
  }

  const removeService = (key: string) => {
    onChange({
      ...draft,
      mutualisedServices: draft.mutualisedServices.filter((s) => s.key !== key),
    })
  }

  const customServices = draft.mutualisedServices.filter((s) =>
    s.key.startsWith('custom:')
  )
  const canContinue = isDraftReadyToFinalize(draft)
  const colorPalette = 'brand'

  return (
    <Stack gap="6" w="full">
      {/* Scale question for Association / Other */}
      {!isLocalAuthority && (
        <Stack gap="2">
          <Text textStyle="sm" fontWeight="medium" color="fg.muted">
            {t('register.guidedFlow.build.scaleQuestion')}
          </Text>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="2.5">
            {(
              [
                { mode: 'community' as const, icon: LuUsers },
                { mode: 'network' as const, icon: LuNetwork },
              ] as const
            ).map(({ mode, icon }) => {
              const active = draft.mode === mode
              const palette = 'brand'
              return (
                <chakra.button
                  key={mode}
                  type="button"
                  textAlign="left"
                  p="3.5"
                  rounded="xl"
                  borderWidth={active ? '2px' : '1px'}
                  borderColor={active ? `${palette}.500` : 'border'}
                  bg={active ? 'bg.subtle' : 'bg.panel'}
                  cursor="pointer"
                  onClick={() => handleModeSwitch(mode)}
                >
                  <HStack gap="2.5">
                    <Icon
                      as={icon}
                      boxSize="4"
                      color={active ? `${palette}.fg` : 'fg.muted'}
                    />
                    <Stack gap="0">
                      <Text textStyle="sm" fontWeight="semibold">
                        {t(`register.guidedFlow.build.modes.${mode}.title`)}
                      </Text>
                      <Text textStyle="xs" color="fg.muted">
                        {t(`register.guidedFlow.build.modes.${mode}.subtitle`)}
                      </Text>
                    </Stack>
                  </HStack>
                </chakra.button>
              )
            })}
          </SimpleGrid>
        </Stack>
      )}

      {/* Local authority search (public open data, works anonymously) */}
      {isLocalAuthority && (
        <CollectivitySearchField
          value={draft.siret ?? ''}
          onChange={(digits) => {
            if (!digits) {
              onChange({
                ...draft,
                siret: undefined,
                siren: undefined,
                territoryLevelLabel: null,
                childCollectivities: [],
              })
            } else {
              onChange({
                ...draft,
                siret: digits,
                siren: digits.length >= 9 ? digits.slice(0, 9) : undefined,
              })
            }
          }}
          onSelectCollectivity={handleSelectCollectivity}
          lookup={anonymousLookup}
          autoFocus
        />
      )}

      {/* Name field (always editable, prefilled for collectivities) */}
      <Field
        label={
          draft.mode === 'network'
            ? t('register.guidedFlow.build.networkNameLabel')
            : t('register.guidedFlow.build.communityNameLabel')
        }
        required
      >
        <Input
          size="lg"
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
          placeholder={
            isLocalAuthority
              ? t('register.guidedFlow.build.localAuthorityNamePlaceholder')
              : draft.mode === 'network'
                ? t('register.guidedFlow.build.networkNamePlaceholder')
                : t('register.guidedFlow.build.communityNamePlaceholder')
          }
          autoFocus={!isLocalAuthority}
        />
      </Field>

      {/* Community optional city & type */}
      {draft.mode === 'community' && (
        <Stack gap="4">
          <Stack gap="2">
            <Text textStyle="sm" fontWeight="medium" color="fg.muted">
              {t('register.guidedFlow.build.communityTypeLabel')}
            </Text>
            <Flex wrap="wrap" gap="2">
              {STANDARD_COMMUNITY_TYPES.map((option) => {
                const active = draft.communityType === option.value
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    rounded="full"
                    colorPalette="brand"
                    variant={active ? 'solid' : 'outline'}
                    onClick={() =>
                      onChange({ ...draft, communityType: option.value })
                    }
                  >
                    {active && <LuCheck />}
                    {t(`communities.new.type.${option.i18nKey}`)}
                  </Button>
                )
              })}
            </Flex>
          </Stack>

          <Field label={t('register.guidedFlow.build.cityLabel')}>
            <Input
              size="md"
              value={draft.city ?? ''}
              onChange={(e) =>
                onChange({
                  ...draft,
                  city: e.target.value,
                  address: e.target.value,
                })
              }
              placeholder={t('register.guidedFlow.build.cityPlaceholder')}
            />
          </Field>
        </Stack>
      )}

      {/* Local authority multi-level child collectivities tree */}
      {isLocalAuthority && (
        <ChildCollectivitiesTreeSelector
          result={childrenResult}
          loading={loadingChildren}
          selected={draft.childCollectivities}
          onSelectedChange={(next) =>
            onChange({ ...draft, childCollectivities: next })
          }
          compact
        />
      )}

      {/* Local authority 1-click mutualised services (shown once a name is entered) */}
      {isLocalAuthority && draft.name.trim().length >= 2 && (
        <Stack
          gap="3"
          p="4"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border"
          bg="bg.subtle"
        >
          <Flex justify="space-between" align="center" wrap="wrap" gap="2">
            <HStack gap="2">
              <Icon as={LuWrench} color="brand.fg" boxSize="4" />
              <Text fontWeight="bold" textStyle="sm">
                {t('networks.wizard.composition.services.title')}
              </Text>
              {draft.mutualisedServices.length > 0 && (
                <Badge colorPalette="brand" variant="subtle" rounded="full">
                  {draft.mutualisedServices.length}
                </Badge>
              )}
            </HStack>
            <Button
              type="button"
              size="xs"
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

          <Flex wrap="wrap" gap="1.5">
            {MUTUALISED_SERVICE_PRESETS.map((preset) => {
              const label = t(
                `networks.wizard.composition.services.presets.${preset.i18nKey}`
              )
              const active = selectedServiceKeys.has(preset.key)
              return (
                <Button
                  key={preset.key}
                  type="button"
                  size="xs"
                  rounded="full"
                  colorPalette="brand"
                  variant={active ? 'solid' : 'outline'}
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
                size="xs"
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

          <HStack gap="2">
            <Input
              size="sm"
              bg="bg.panel"
              value={customServiceName}
              onChange={(e) => setCustomServiceName(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text')
                const parsed = parsePastedList(text)
                if (parsed.splitReason !== null) {
                  e.preventDefault()
                  addCustomServicesFromText(text)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustomServicesFromText(customServiceName)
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
              onClick={() => addCustomServicesFromText(customServiceName)}
              disabled={!customServiceName.trim()}
              flexShrink={0}
            >
              <LuPlus />
              {t('global:add')}
            </Button>
          </HStack>
        </Stack>
      )}

      {/* Unified editable communities tree (available for ALL networks, including collectivities) */}
      {draft.mode === 'network' && draft.name.trim().length >= 2 && (
        <DraftCommunitiesListEditor
          communities={draft.customCommunities}
          onChange={(next) => onChange({ ...draft, customCommunities: next })}
          defaultType={
            draft.audience === 'association' ? 'association' : 'other'
          }
          isLocalAuthority={isLocalAuthority}
        />
      )}

      {/* Navigation */}
      <Flex justify="space-between" align="center" pt="2" gap="3">
        <Button type="button" variant="ghost" onClick={onBack}>
          <LuArrowLeft />
          {t('global:back')}
        </Button>
        <Button
          type="button"
          size="lg"
          rounded="full"
          colorPalette={colorPalette}
          disabled={!canContinue}
          onClick={onNext}
        >
          {t('register.guidedFlow.build.continueCta')}
          <LuArrowRight />
        </Button>
      </Flex>
    </Stack>
  )
}
