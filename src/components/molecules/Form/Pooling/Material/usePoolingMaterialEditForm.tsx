import { useMutation } from '@apollo/client/react'
import { useCallback, useEffect, useRef } from 'react'
import { useForm, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  getMainOwnershipCircleBookingDocumentMode,
  ownerMayOverrideBookingDocumentKind,
} from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/bookingDocumentNetworkPolicy'
import {
  ChecklistItemType,
  ChecklistType,
  EditMaterialFormFormValues,
  IRI,
  MATERIAL_INSTANCE_STATUSES,
  UpdateMaterialFormProps,
} from '@/components/molecules/Form/Pooling/Material/types'
import {
  BookingDocumentKind,
  UpdateMaterialDocument,
  type UpdateMaterialInput,
} from '@/graphql/api/generated'
import { effacerBrouillon } from '@/nosCommuns/brouillonEtapes'
import { asListingType } from '@/nosCommuns/listingType'
import { useMaterialIsPaused } from '@/nosCommuns/materialStatus'
import { estPartageAvecPersonne } from '@/nosCommuns/partage'
import { TOAST_DUREE_AVEC_LIEN } from '@/nosCommuns/toastDurees'
import { marquerPrixEnregistres } from '@/nosCommuns/usePrixModifies'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { TrackingService } from '@/services/tracking'
import { usePeriodConfigStore } from '@/stores/pooling/periodConfigStore'
import { collectOwnerCircleIris } from '@/utils/materialOwnerCircleIris'

import { parseCustomFields } from './CustomFieldsMaterialForm/customFieldsUtils'
import {
  draftsToVariantAxesInput,
  unitTagsToInput,
} from './InstancesMaterialForm/variants/variantsFormUtils'
import {
  isVariantError,
  restoreVariantsDraft,
  stockableAxes,
  stockToInput,
  variantErrorToastKey,
  variantSaveBlockKey,
  type VariantsDraft,
  variantsDraftToPersist,
} from './InstancesMaterialForm/variants/variantStockUtils'
import {
  bookableUnitCount,
  instanceDraftsFromMaterial,
  savedMaterialFormDrafts,
  variantsFromMaterial,
} from './materialFormDrafts'
import { flushPendingWrites } from './pendingFormWrites'
import {
  isUnconfirmedUnitReductionError,
  type SaveImpactDialogProps,
  type SaveImpactFlags,
  useMaterialSaveImpactConfirm,
} from './useMaterialSaveImpactConfirm'

export type PoolingMaterialEditSource = UpdateMaterialFormProps['material'] & {
  featuredTemplate?: boolean | null
  template?: boolean | null
  /** Present on admin detail query (header badge). */
  published?: boolean | null
  bookingDocumentKindOverride?: BookingDocumentKind | null
  securityDepositInCents?: number | null
}

export type PoolingMaterialEditSuccessContext = {
  updatedSlug: string
  previousSlug: string
  clearSessionDraftKeys: () => void
}

function normalizeInstanceStatus(status?: string): string {
  const normalized = (status || '').trim().toLowerCase()
  if (
    MATERIAL_INSTANCE_STATUSES.includes(
      normalized as (typeof MATERIAL_INSTANCE_STATUSES)[number]
    )
  ) {
    return normalized
  }

  if (normalized === 'available') return 'active'
  if (normalized === 'disabled' || normalized === 'unavailable')
    return 'inactive'

  return 'active'
}

/**
 * Form euros to API cents: undefined leaves the value untouched (drafts saved
 * before the field existed), '' clears it.
 */
function eurosToCents(euros?: string): number | null | undefined {
  if (euros === undefined) return undefined
  const value = Number.parseFloat(euros.replace(',', '.'))
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null
}

function normalizePointZ(location?: string): string | undefined {
  if (!location) {
    return undefined
  }

  const trimmed = location.trim()
  const pointMatch = trimmed.match(
    /^SRID=4326;POINT\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+?))(?: (-?\d+(?:\.\d+)?))?\)$/i
  )

  if (!pointMatch) {
    return trimmed
  }

  const [, lng, lat, z] = pointMatch
  return `SRID=4326;POINT(${lng} ${lat} ${z ?? '0'})`
}

export type UsePoolingMaterialEditFormOptions = {
  /**
   * When true, form includes featuredTemplate (template catalog only; e.g. admin).
   */
  includeFeaturedTemplateField?: boolean
  /**
   * Override default success UX (pooling toast + optional slug redirect).
   * When omitted, uses standard "my material" success messages.
   */
  onUpdateSuccess?: (ctx: PoolingMaterialEditSuccessContext) => void
}

export type UsePoolingMaterialEditFormResult = Pick<
  UseFormReturn<EditMaterialFormFormValues>,
  | 'handleSubmit'
  | 'register'
  | 'setValue'
  | 'watch'
  | 'getValues'
  | 'formState'
  | 'control'
> & {
  methods: UseFormReturn<EditMaterialFormFormValues>
  onSubmit: (input: EditMaterialFormFormValues) => Promise<void>
  persistInstancesDraftNow: () => void
  instanceManagementDraftStorageKey: string
  instancesDraftStorageKey: string
  registerMaterialOptionsActivesFlush: (fn: () => Promise<void>) => () => void
  registerMaterialOptionsDeactivatedOptionIdsGetter: (
    fn: () => string[]
  ) => () => void
  saveImpactDialog: SaveImpactDialogProps
}

/**
 * Selected category IRIs of a material, collection first with a fallback on
 * the legacy single category (materials saved before the multi-category
 * rollout have an empty collection but a populated `category`).
 */
function categoryIdsFromMaterial(
  material: PoolingMaterialEditSource
): string[] {
  const fromCollection =
    material.categories?.edges
      ?.map((edge) => edge?.node?.id)
      .filter((id): id is string => Boolean(id)) ?? []
  if (fromCollection.length > 0) {
    return fromCollection
  }

  return material.category?.id ? [material.category.id] : []
}

export function usePoolingMaterialEditForm(
  material: PoolingMaterialEditSource,
  options: UsePoolingMaterialEditFormOptions = {}
): UsePoolingMaterialEditFormResult {
  const { t } = useTranslation()
  const { includeFeaturedTemplateField = false, onUpdateSuccess } = options

  // Nos Communs (lot A) : pour l'avertissement « partagé avec personne ».
  const objetEnPause = useMaterialIsPaused(material.id)
  const instanceManagementDraftStorageKey = `material:${material.id}:instance-management-enabled:draft`
  const instancesDraftStorageKey = `material:${material.id}:instances-draft`
  const variantsDraftStorageKey = `material:${material.id}:variants-draft`

  const getInitialInstanceManagementEnabled = () => {
    if (typeof window === 'undefined') {
      return material.instanceManagementEnabled || false
    }
    const stored = window.sessionStorage.getItem(
      instanceManagementDraftStorageKey
    )
    if (stored === null) {
      return material.instanceManagementEnabled || false
    }
    return stored === '1'
  }

  const getInitialInstancesDraft = () => {
    const fallback = instanceDraftsFromMaterial(material)

    if (typeof window === 'undefined') {
      return fallback
    }

    const stored = window.sessionStorage.getItem(instancesDraftStorageKey)
    if (!stored) {
      return fallback
    }

    try {
      const parsed = JSON.parse(stored)
      return Array.isArray(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  }

  // Server state of the variants, the baseline of the session draft.
  const serverVariants: VariantsDraft = variantsFromMaterial(material)

  const getInitialVariants = (): VariantsDraft =>
    typeof window === 'undefined'
      ? serverVariants
      : restoreVariantsDraft(
          window.sessionStorage.getItem(variantsDraftStorageKey),
          serverVariants
        )

  const periodConfigStore = usePeriodConfigStore()

  useEffect(() => {
    if (material) {
      periodConfigStore.initializeFromMaterial({
        userPricingPeriods: material.userPricingPeriods,
        pricings: material.pricings,
      })
    }
  }, [material?.id])

  const getGlobalPrice = () => {
    if (
      periodConfigStore.initialized &&
      periodConfigStore.globalPricingMode === 'simple'
    ) {
      return periodConfigStore.globalSimplePrice
    }
    return material.price || 0
  }

  const getMinDuration = () => {
    if (periodConfigStore.initialized) {
      if (periodConfigStore.globalPricingMode === 'simple') {
        return periodConfigStore.globalSimpleMinDuration
      }
      return periodConfigStore.globalConfig.minDuration
    }
    return null
  }

  const getMaxDuration = () => {
    if (periodConfigStore.initialized) {
      if (periodConfigStore.globalPricingMode === 'simple') {
        return periodConfigStore.globalSimpleMaxDuration
      }
      return periodConfigStore.globalConfig.maxDuration
    }
    return null
  }

  const getMinDurationUnit = () => {
    if (
      periodConfigStore.initialized &&
      periodConfigStore.globalConfig.minDurationUnit
    ) {
      return periodConfigStore.globalConfig.minDurationUnit
    }
    return 'DAY' as const
  }

  const getMaxDurationUnit = () => {
    if (
      periodConfigStore.initialized &&
      periodConfigStore.globalConfig.maxDurationUnit
    ) {
      return periodConfigStore.globalConfig.maxDurationUnit
    }
    return 'DAY' as const
  }

  const defaultValues: EditMaterialFormFormValues = {
    id: material.id,
    name: material.name ?? '',
    description: material.description || '',
    brand: material.brand || '',
    model: material.model || '',
    reference: material.reference || '',
    customFields: parseCustomFields(material.customFields),
    ...getInitialVariants(),
    instanceManagementEnabled: getInitialInstanceManagementEnabled(),
    stockOnlyMode: material.stockOnlyMode ?? true,
    stockQuantity: bookableUnitCount(material),
    ownerships: material.ownerships?.map((e) => e?.ownerIRI || '') || [],
    mainOwnership: material.mainOwnership?.ownerIRI || '',
    categories: categoryIdsFromMaterial(material),
    userLists:
      material.userLists?.edges?.map((edge) => {
        const node = edge?.node
        return node?.id as IRI<'user_lists', string>
      }) || [],
    requireValidInsurance: material.requireValidInsurance ?? false,
    showcase: material.showcase ?? false,
    listingType: asListingType(material.listingType),
    indicativePriceInCents: material.indicativePriceInCents ?? null,
    bookingDocumentKindOverride: material.bookingDocumentKindOverride ?? null,
    securityDepositInCents: material.securityDepositInCents ?? null,
    price: getGlobalPrice(),
    defaultPeriodType: null,
    minDuration: getMinDuration(),
    minDurationUnit: getMinDurationUnit(),
    maxDuration: getMaxDuration(),
    maxDurationUnit: getMaxDurationUnit(),
    circleRentalPeriods: [],
    rentalPeriods: [],
    instancesDraft: getInitialInstancesDraft(),
    checklistRequirements:
      material.returnRequirements?.edges
        ?.map((edge) => edge?.node)
        .filter(Boolean)
        .map((node) => ({
          id: node!.id,
          label: node!.label,
          description: node!.description ?? undefined,
          position: node!.position,
          checklistType:
            ((node as { checklistType?: string })
              .checklistType as ChecklistType) ?? ChecklistType.Return,
          itemType:
            ((node as { itemType?: string }).itemType as ChecklistItemType) ??
            ChecklistItemType.Checkbox,
          required: node!.required ?? true,
        })) ?? [],
    ...(includeFeaturedTemplateField
      ? {
          featuredTemplate: material.featuredTemplate ?? false,
        }
      : {}),
  }

  const methods = useForm<EditMaterialFormFormValues>({
    defaultValues,
  })

  const persistInstancesDraftNow = () => {
    if (typeof window === 'undefined') {
      return
    }
    flushPendingWrites(methods.control)
    const currentDraft = methods.getValues('instancesDraft') || []
    window.sessionStorage.setItem(
      instancesDraftStorageKey,
      JSON.stringify(currentDraft)
    )
    // The wizard remounts the form on every step: keep unsaved variants, but
    // only when they differ from the server so fresh data is not overridden.
    const variants = variantsDraftToPersist(
      {
        variantAxes: methods.getValues('variantAxes') ?? [],
        variantStock: methods.getValues('variantStock') ?? {},
      },
      serverVariants
    )
    if (variants) {
      window.sessionStorage.setItem(
        variantsDraftStorageKey,
        JSON.stringify(variants)
      )
    } else {
      window.sessionStorage.removeItem(variantsDraftStorageKey)
    }
  }

  const watchedInstanceManagementEnabled = methods.watch(
    'instanceManagementEnabled'
  )
  const serverInstanceManagementEnabled = !!material.instanceManagementEnabled
  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }
    // Only an unsaved change is a draft: storing the server value too would
    // outlive a save and override the next server value on reload.
    if (
      !!watchedInstanceManagementEnabled === serverInstanceManagementEnabled
    ) {
      window.sessionStorage.removeItem(instanceManagementDraftStorageKey)
      return
    }
    window.sessionStorage.setItem(
      instanceManagementDraftStorageKey,
      watchedInstanceManagementEnabled ? '1' : '0'
    )
  }, [
    instanceManagementDraftStorageKey,
    watchedInstanceManagementEnabled,
    serverInstanceManagementEnabled,
  ])

  const { register, setValue, watch, getValues, formState, control } = methods

  /** Like `methods.handleSubmit`, the debounced fields written first. */
  const handleSubmit: typeof methods.handleSubmit =
    (onValid, onInvalid) => (event) => {
      flushPendingWrites(control)
      return methods.handleSubmit(onValid, onInvalid)(event)
    }

  useEffect(() => {
    if (periodConfigStore.initialized) {
      if (periodConfigStore.globalPricingMode === 'simple') {
        setValue('price', periodConfigStore.globalSimplePrice)
        setValue('minDuration', periodConfigStore.globalSimpleMinDuration)
        setValue('maxDuration', periodConfigStore.globalSimpleMaxDuration)
      } else {
        setValue('minDuration', periodConfigStore.globalConfig.minDuration)
        setValue('maxDuration', periodConfigStore.globalConfig.maxDuration)
      }
      if (periodConfigStore.globalConfig.minDurationUnit) {
        setValue(
          'minDurationUnit',
          periodConfigStore.globalConfig.minDurationUnit
        )
      }
      if (periodConfigStore.globalConfig.maxDurationUnit) {
        setValue(
          'maxDurationUnit',
          periodConfigStore.globalConfig.maxDurationUnit
        )
      }
    }
  }, [
    periodConfigStore.initialized,
    periodConfigStore.globalSimplePrice,
    periodConfigStore.globalPricingMode,
    periodConfigStore.globalSimpleMinDuration,
    periodConfigStore.globalSimpleMaxDuration,
    periodConfigStore.globalConfig.minDuration,
    periodConfigStore.globalConfig.maxDuration,
    periodConfigStore.globalConfig.minDurationUnit,
    periodConfigStore.globalConfig.maxDurationUnit,
  ])

  const [updateMaterial] = useMutation(UpdateMaterialDocument)

  const materialOptionsActivesFlushRef = useRef<(() => Promise<void>) | null>(
    null
  )
  const materialOptionsDeactivatedOptionIdsGetterRef = useRef<
    (() => string[]) | null
  >(null)
  const { confirmSaveImpacts, dialog: saveImpactDialog } =
    useMaterialSaveImpactConfirm(
      material,
      () => materialOptionsDeactivatedOptionIdsGetterRef.current?.() ?? []
    )
  /** Guards against a second submit while a confirmation dialog is open. */
  const isConfirmingSaveRef = useRef(false)

  const registerMaterialOptionsActivesFlush = useCallback(
    (fn: () => Promise<void>) => {
      materialOptionsActivesFlushRef.current = fn
      return () => {
        materialOptionsActivesFlushRef.current = null
      }
    },
    []
  )

  const registerMaterialOptionsDeactivatedOptionIdsGetter = useCallback(
    (fn: () => string[]) => {
      materialOptionsDeactivatedOptionIdsGetterRef.current = fn
      return () => {
        materialOptionsDeactivatedOptionIdsGetterRef.current = null
      }
    },
    []
  )

  const clearSessionDraftKeys = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(instanceManagementDraftStorageKey)
      window.sessionStorage.removeItem(instancesDraftStorageKey)
      window.sessionStorage.removeItem(variantsDraftStorageKey)
    }
  }

  const defaultPoolingSuccess = (updatedSlug: string, previousSlug: string) => {
    clearSessionDraftKeys()
    const showUrl = generatePath(PoolingRoutes.Show, {
      slug: updatedSlug,
    })

    if (updatedSlug !== previousSlug) {
      const editUrl = generatePath(PoolingRoutes.EditMyMaterial, {
        slug: updatedSlug,
      })
      toast.success(
        <span>
          {t('toasts:pooling.edit.success')}{' '}
          <Link to={showUrl} style={{ textDecoration: 'underline' }}>
            {t('toasts:pooling.edit.viewMaterial')}
          </Link>
        </span>,
        // Nos Communs : bandeau avec lien, un peu plus long que les autres confirmations
        { autoClose: TOAST_DUREE_AVEC_LIEN }
      )
      setTimeout(() => {
        globalThis.location.href = editUrl
      }, 3000)
      return
    }

    toast.success(
      <span>
        {t('toasts:pooling.edit.success')}{' '}
        <Link to={showUrl} style={{ textDecoration: 'underline' }}>
          {t('toasts:pooling.edit.viewMaterial')}
        </Link>
      </span>
    )
  }

  const performSave = async (
    input: EditMaterialFormFormValues,
    { confirmBookingCancellations }: SaveImpactFlags
  ) => {
    const inputWithoutImages = { ...input }
    if ('images' in inputWithoutImages) {
      delete (inputWithoutImages as { images?: unknown }).images
    }

    const ownerIris = collectOwnerCircleIris(
      input.mainOwnership,
      input.ownerships
    )
    const periodStateSnapshot = usePeriodConfigStore.getState()
    let repairedPeriodStoreOwnerCircles = false
    for (const iri of ownerIris) {
      if (!periodStateSnapshot.isCommunitySelected(iri)) {
        const slug = iri.replace(/^\/circles\//, '')
        let name = slug
        if (material.mainOwnership?.ownerIRI === iri) {
          name = material.mainOwnership.ownerLabel ?? slug
        } else {
          const co = material.ownerships?.find((o) => o?.ownerIRI === iri)
          name = co?.ownerLabel ?? slug
        }
        periodStateSnapshot.setSelectedCommunity(iri, slug, name, true)
        repairedPeriodStoreOwnerCircles = true
      }
    }
    if (repairedPeriodStoreOwnerCircles) {
      TrackingService.captureWarning(
        'material_edit_repaired_period_store_missing_owner_circles',
        { materialId: material.id, ownerIris }
      )
    }

    const periodApiInput = periodConfigStore.toApiInput()

    const {
      minDurationUnit,
      maxDurationUnit,
      defaultPeriodType,
      minDuration,
      maxDuration,
      price,
      circleRentalPeriods,
      rentalPeriods,
      instancesDraft = [],
      stockOnlyMode = true,
      stockQuantity,
      featuredTemplate,
      bookingDocumentKindOverride: _bookingDocumentKindOverride,
      securityDepositInCents: _securityDepositInCentsForm,
      checklistRequirements: _checklistRequirements,
      variantAxes: variantAxesDrafts = [],
      variantStock = {},
      ...restInput
    } = inputWithoutImages

    const existingMaterialInstanceIds = new Set(
      material.instances?.edges
        ?.map((edge) => edge?.node?.id)
        .filter((id): id is string => Boolean(id)) || []
    )

    const isStockOnly = input.instanceManagementEnabled && stockOnlyMode

    const primaryBookingDocMode = getMainOwnershipCircleBookingDocumentMode(
      material.mainOwnershipCircle
    )
    const mayOverrideKind = ownerMayOverrideBookingDocumentKind(
      primaryBookingDocMode
    )

    const normalizedInstances: Record<string, unknown>[] | undefined =
      input.instanceManagementEnabled && !stockOnlyMode
        ? (instancesDraft || []).reduce<Record<string, unknown>[]>(
            (acc, draft) => {
              const hasSomeData = Boolean(
                draft?.id ||
                draft?.serialNumber ||
                draft?.address ||
                draft?.city ||
                draft?.country ||
                draft?.location ||
                draft?.preciseLocation ||
                draft?.purchasePrice ||
                draft?.acquiredAt
              )

              if (!hasSomeData) {
                return acc
              }

              const canUpdateExisting =
                !!draft?.id && existingMaterialInstanceIds.has(draft.id)

              if (draft?.id && !canUpdateExisting) {
                console.warn(
                  '[usePoolingMaterialEditForm] unknown instance id in draft, fallback to create',
                  {
                    draftId: draft.id,
                    knownIds: Array.from(existingMaterialInstanceIds),
                  }
                )
              }

              acc.push({
                ...(canUpdateExisting && draft?.id ? { id: draft.id } : {}),
                serialNumber: draft?.serialNumber || undefined,
                status: normalizeInstanceStatus(draft?.status),
                address: draft?.address || undefined,
                city: draft?.city || undefined,
                postalCode: draft?.postalCode || undefined,
                country: draft?.country || undefined,
                countryCode: draft?.countryCode || undefined,
                location: normalizePointZ(draft?.location),
                preciseLocation: draft?.preciseLocation || undefined,
                purchasePriceInCents: eurosToCents(draft?.purchasePrice),
                acquiredAt:
                  draft?.acquiredAt === undefined
                    ? undefined
                    : draft.acquiredAt || null,
                // Sent as names and labels so units can be tagged with values
                // created in this same save.
                variantValues: draft?.variantTags
                  ? unitTagsToInput(draft.variantTags)
                  : undefined,
              })

              return acc
            },
            []
          )
        : undefined

    try {
      await materialOptionsActivesFlushRef.current?.()

      const securityDepositInCents =
        typeof input.securityDepositInCents === 'number' &&
        Number.isFinite(input.securityDepositInCents) &&
        input.securityDepositInCents >= 0
          ? Math.round(input.securityDepositInCents)
          : undefined

      const updateResult = await updateMaterial({
        // The save can change which units are bookable (stock, unit
        // management): every cached list of units is stale, including the
        // filtered ones the material page counts.
        update: (cache) => {
          cache.evict({
            id: cache.identify({ __typename: 'Material', id: material.id }),
            fieldName: 'instances',
          })
          cache.gc()
        },
        variables: {
          input: {
            ...restInput,
            variantAxes: draftsToVariantAxesInput(variantAxesDrafts),
            ...(mayOverrideKind
              ? {
                  bookingDocumentKindOverride:
                    input.bookingDocumentKindOverride ?? undefined,
                }
              : {}),
            securityDepositInCents,
            ...(confirmBookingCancellations
              ? { confirmBookingCancellations: true }
              : {}),
            ...(includeFeaturedTemplateField && material.template
              ? { featuredTemplate: featuredTemplate ?? false }
              : {}),

            pricings: periodApiInput.pricings as any,
            returnRequirements: (input.checklistRequirements ?? []).map(
              (req, index) => ({
                ...(req.id ? { id: req.id } : {}),
                label: req.label,
                description: req.description ?? null,
                position: index,
                checklistType: req.checklistType,
                itemType: req.itemType,
                required: req.required ?? true,
              })
            ) as any,
            stockOnlyMode: input.instanceManagementEnabled
              ? stockOnlyMode
              : false,
            ...(isStockOnly
              ? stockableAxes(variantAxesDrafts).length > 0
                ? {
                    // Stock per combination replaces the single quantity.
                    variantStock: stockToInput(variantStock, variantAxesDrafts),
                    instances: [],
                  }
                : {
                    stockQuantity: Math.max(1, Number(stockQuantity) || 0),
                    instances: [],
                  }
              : { instances: normalizedInstances }),
          } as UpdateMaterialInput,
        },
      })

      const savedMaterial = updateResult.data?.updateMaterial?.material
      if (savedMaterial) {
        // Axes, values and units created by this save only have ids in the
        // response: without them a second save would recreate them.
        methods.reset({
          ...methods.getValues(),
          ...savedMaterialFormDrafts(savedMaterial),
        })
        // Nos Communs (lot B) : tout est enregistré, plus rien à garder ni à signaler.
        effacerBrouillon(material.id)
        marquerPrixEnregistres()
        const updatedSlug = savedMaterial.slug || material.slug
        const previousSlug = material.slug || ''

        // Nos Communs (lot A) : un objet publié que personne ne voit est signalé,
        // sans bloquer l'enregistrement (choix du propriétaire du site).
        // Un objet en pause le reste à l'enregistrement : pas d'avertissement.
        if (
          !objetEnPause &&
          !material.template &&
          estPartageAvecPersonne(savedMaterial)
        ) {
          toast.warning(t('nosCommuns.partage.enregistrement'), {
            // Reste affiché jusqu'à ce qu'on le ferme : message important, lu lentement.
            autoClose: false,
            toastId: 'nos-communs-partage-personne',
          })
        }

        if (onUpdateSuccess) {
          onUpdateSuccess({
            updatedSlug,
            previousSlug,
            clearSessionDraftKeys,
          })
        } else {
          defaultPoolingSuccess(updatedSlug, previousSlug)
        }
      }
    } catch (error) {
      console.error('[usePoolingMaterialEditForm] submit error', error)
      if (isVariantError(error)) {
        const { key, count } = variantErrorToastKey(error)
        toast.error(t(key, count === undefined ? {} : { count }))
      } else if (isUnconfirmedUnitReductionError(error)) {
        // Bookings changed since the warning: a new save shows the dialog again.
        toast.error(t('toasts:pooling.form.unitReduction.bookingsChanged'))
      } else if (
        // Nos Communs (chantier 6) : Partage / Don / Vente figé tant qu'une demande est en cours.
        error instanceof Error &&
        error.message.includes('pooling.material.listing_type.open_bookings')
      ) {
        toast.error(t('pooling.form.listingType.openBookings'))
      }
      throw error
    }
  }

  const onSubmit = async (input: EditMaterialFormFormValues) => {
    if (isConfirmingSaveRef.current) {
      return
    }

    const variantBlockKey = variantSaveBlockKey(
      input.variantAxes ?? [],
      input.variantStock ?? {},
      {
        stockOnly:
          !!input.instanceManagementEnabled && (input.stockOnlyMode ?? true),
      }
    )
    if (variantBlockKey) {
      toast.error(t(variantBlockKey))
      return
    }

    isConfirmingSaveRef.current = true
    let flags: SaveImpactFlags | null
    try {
      flags = await confirmSaveImpacts(input)
    } finally {
      isConfirmingSaveRef.current = false
    }
    if (!flags) {
      return
    }

    await performSave(input, flags)
  }

  return {
    methods,
    handleSubmit,
    register,
    setValue,
    watch,
    getValues,
    formState,
    control,
    onSubmit,
    persistInstancesDraftNow,
    instanceManagementDraftStorageKey,
    instancesDraftStorageKey,
    registerMaterialOptionsActivesFlush,
    registerMaterialOptionsDeactivatedOptionIdsGetter,
    saveImpactDialog,
  }
}
