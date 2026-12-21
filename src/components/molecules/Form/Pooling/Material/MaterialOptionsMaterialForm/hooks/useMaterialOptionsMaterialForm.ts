import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react'
import { useQueryState } from 'nuqs'
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import type { PendingMaterialOptionImage } from '@/components/molecules/Form/Pooling/Material/MaterialOptionImagesField'
import { catalogItemFromMyMaterialsNode } from '@/components/molecules/MaterialCatalogSplitPicker'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  CreateMaterialOptionImageItemDocument,
  CreateMaterialOptionSetActiveItemDocument,
  MaterialAccessoryCardPreviewDocument,
  MaterialBookingOptionsListDocument,
  type MaterialBookingOptionsListQuery,
  MaterialOptionPricingType,
  MyMaterialsCatalogDocument,
} from '@/graphql/api/generated'
import { useImagePlaceholder } from '@/utils/image'

import {
  buildMaterialOptionRows,
  draftAfterChoosingKind,
  emptyDraft,
  gqlTypenameToDraftKind,
  type MaterialOptionListRow,
  materialOptionRowIdMatchesStockParam,
  optionKindDetailPointsKey,
  optionKindWizardDetailIcon,
} from '../lib/materialOptionsUtils'
import type {
  CreateWizardStep,
  Draft,
  DraftOptionKind,
  MaterialOptionsMaterialFormProps,
} from '../model/materialOptionsModel'
import { useMaterialOptionCrudMutations } from './useMaterialOptionCrudMutations'
import {
  type GqlMutationFn,
  useMaterialOptionFormSave,
} from './useMaterialOptionFormSave'

export function useMaterialOptionsMaterialForm({
  materialId,
  materialSlug,
  registerMaterialOptionsActivesFlush,
  registerMaterialOptionsDeactivatedOptionIdsGetter,
  isSubmitting = false,
}: MaterialOptionsMaterialFormProps) {
  const { t } = useTranslation()
  const [, setStockOption] = useQueryState('stockOption')
  const { data, loading, refetch } = useQuery<MaterialBookingOptionsListQuery>(
    MaterialBookingOptionsListDocument,
    {
      variables: { id: materialId },
    }
  )

  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] =
    useState<MaterialOptionListRow | null>(null)
  const [stockSettingsRow, setStockSettingsRow] =
    useState<MaterialOptionListRow | null>(null)
  const [pendingOptionImages, setPendingOptionImages] = useState<
    PendingMaterialOptionImage[]
  >([])
  const [uploadingOptionImages, setUploadingOptionImages] = useState(false)
  const [createWizardStep, setCreateWizardStep] =
    useState<CreateWizardStep>('pickKind')
  const [pickedKindForCreate, setPickedKindForCreate] =
    useState<DraftOptionKind | null>('basic')
  const stockOptionDeepLinkDoneRef = useRef(false)
  const kindPickerFirstRadioRef = useRef<HTMLInputElement | null>(null)
  const flatFeeInputRef = useRef<HTMLInputElement | null>(null)
  const percentInputRef = useRef<HTMLInputElement | null>(null)
  const [pricingFieldError, setPricingFieldError] = useState<
    'flatFee' | 'percent' | null
  >(null)

  const [localActiveByOptionId, setLocalActiveByOptionId] = useState<
    Record<string, boolean>
  >({})

  const [setMaterialOptionActiveMutate] = useMutation(
    CreateMaterialOptionSetActiveItemDocument
  )

  useEffect(() => {
    stockOptionDeepLinkDoneRef.current = false
  }, [materialId])

  useEffect(() => {
    setLocalActiveByOptionId({})
  }, [materialId])

  const cardBg = useColorModeValue('white', 'gray.800')
  const cardBorder = useColorModeValue('gray.200', 'whiteAlpha.200')
  const cardHoverBg = useColorModeValue('gray.50', 'whiteAlpha.50')
  const quantityGroupBg = useColorModeValue('gray.50', 'whiteAlpha.50')
  const quantityGroupBorder = useColorModeValue('gray.200', 'whiteAlpha.200')
  const listMaxH = 'min(45vh, 400px)'
  const dialogBg = useColorModeValue('white', 'gray.900')
  const dialogKeyboardHintBorder = useColorModeValue(
    'gray.200',
    'whiteAlpha.200'
  )
  const showGraphQLError = useCallback(
    (err: unknown) => {
      const msg = CombinedGraphQLErrors.is(err)
        ? (err.errors[0]?.message ?? t('pooling.form.addons.toast.error'))
        : err instanceof Error
          ? err.message
          : t('pooling.form.addons.toast.error')
      toast.error(msg)
    },
    [t]
  )

  const refetchAddons = useCallback(() => void refetch(), [refetch])

  const {
    createBasic,
    createConsumable,
    createAccessory,
    updateBasic,
    updateConsumable,
    updateAccessory,
    deleteBasic,
    deleteConsumable,
    deleteAccessory,
    creating,
    updating,
    deleting,
  } = useMaterialOptionCrudMutations({
    refetchAddons,
    onMutationError: showGraphQLError,
  })

  const [accessoryCatalogSearch, setAccessoryCatalogSearch] = useState('')
  const [debouncedAccessoryCatalogSearch, setDebouncedAccessoryCatalogSearch] =
    useState('')
  useDebounce(
    () => setDebouncedAccessoryCatalogSearch(accessoryCatalogSearch),
    500,
    [accessoryCatalogSearch]
  )

  const [createOptionImage] = useMutation(CreateMaterialOptionImageItemDocument)

  const clearPendingOptionImages = useCallback(() => {
    setPendingOptionImages((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      return []
    })
  }, [])

  const rows = useMemo<MaterialOptionListRow[]>(
    () => buildMaterialOptionRows(data),
    [data]
  )

  const isAccessoryPreviewMode = useMemo(
    () =>
      (!editingId && draft.optionKind === 'accessory') ||
      Boolean(
        editingId &&
        rows.some(
          (r) => r.id === editingId && r.typename === 'MaterialOptionAccessory'
        )
      ),
    [editingId, draft.optionKind, rows]
  )

  const [
    fetchAccessoryCard,
    {
      data: accessoryCardData,
      loading: accessoryCardLoading,
      error: accessoryCardError,
    },
  ] = useLazyQuery(MaterialAccessoryCardPreviewDocument, {
    fetchPolicy: 'cache-and-network',
  })

  useEffect(() => {
    if (!dialogOpen || !isAccessoryPreviewMode) {
      return
    }
    const id = draft.linkedMaterialId?.trim()
    if (!id) {
      return
    }
    void fetchAccessoryCard({ variables: { id } })
  }, [
    dialogOpen,
    isAccessoryPreviewMode,
    draft.linkedMaterialId,
    fetchAccessoryCard,
  ])

  const accessoryPreviewMaterial = accessoryCardData?.material ?? null

  useEffect(() => {
    if (loading || stockOptionDeepLinkDoneRef.current) {
      return
    }
    const raw = new URLSearchParams(window.location.search)
      .get('stockOption')
      ?.trim()
    if (!raw) {
      return
    }
    const match = rows.find(
      (r) =>
        materialOptionRowIdMatchesStockParam(r.id, raw) &&
        (r.typename === 'MaterialOptionConsumable' ||
          r.typename === 'MaterialOptionBasic') &&
        r.hasStockManagement !== false
    )
    if (!match) {
      return
    }
    stockOptionDeepLinkDoneRef.current = true
    setStockSettingsRow(match)
  }, [loading, rows])

  const onStockSettingsDialogOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        return
      }
      setStockSettingsRow(null)
      stockOptionDeepLinkDoneRef.current = false
      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).has('stockOption')
      ) {
        void setStockOption(null)
      }
    },
    [setStockOption]
  )

  const resetForm = useCallback(() => {
    setDraft(emptyDraft())
    setEditingId(null)
    setAccessoryCatalogSearch('')
    setCreateWizardStep('pickKind')
    setPickedKindForCreate('basic')
    setPricingFieldError(null)
    clearPendingOptionImages()
  }, [clearPendingOptionImages])

  const closeDialog = useCallback(() => {
    setDialogOpen(false)
    resetForm()
  }, [resetForm])

  const { onSave } = useMaterialOptionFormSave({
    t,
    materialId,
    editingId,
    draft,
    rows,
    pendingOptionImages,
    setUploadingOptionImages,
    setPendingOptionImages,
    mutations: {
      createBasic: createBasic as unknown as GqlMutationFn,
      createConsumable: createConsumable as unknown as GqlMutationFn,
      createAccessory: createAccessory as unknown as GqlMutationFn,
      updateBasic: updateBasic as unknown as GqlMutationFn,
      updateConsumable: updateConsumable as unknown as GqlMutationFn,
      updateAccessory: updateAccessory as unknown as GqlMutationFn,
      createOptionImage: createOptionImage as unknown as GqlMutationFn,
    },
    refetch,
    showGraphQLError,
    closeDialog,
    clearPendingOptionImages,
    flatFeeInputRef,
    percentInputRef,
    setPricingFieldError,
  })

  const goCreateWizardNext = useCallback(() => {
    if (pickedKindForCreate == null) {
      toast.error(t('pooling.form.addons.wizard.kindRequired'))
      return
    }
    const kindChanged = draft.optionKind !== pickedKindForCreate
    if (kindChanged) {
      if (pickedKindForCreate === 'accessory') {
        clearPendingOptionImages()
      }
      setDraft(draftAfterChoosingKind(pickedKindForCreate))
    }
    setCreateWizardStep('details')
  }, [pickedKindForCreate, draft.optionKind, clearPendingOptionImages, t])

  const onWizardPickKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      const target = e.target as HTMLElement
      if (target.closest('button')) return
      e.preventDefault()
      goCreateWizardNext()
    },
    [goCreateWizardNext]
  )

  const goCreateWizardBack = useCallback(() => {
    setPickedKindForCreate(draft.optionKind)
    setCreateWizardStep('pickKind')
  }, [draft.optionKind])

  const openCreateDialog = useCallback(() => {
    resetForm()
    setDialogOpen(true)
  }, [resetForm])

  const openEditDialog = useCallback(
    (row: MaterialOptionListRow) => {
      clearPendingOptionImages()
      setEditingId(row.id)
      setCreateWizardStep('details')
      setPickedKindForCreate(null)
      setAccessoryCatalogSearch('')
      const isAccessory = row.typename === 'MaterialOptionAccessory'
      const linkedManagesStockAccessory =
        isAccessory && row.linkedMaterial?.instanceManagementEnabled === true
      const isFlat =
        isAccessory || row.pricingType === MaterialOptionPricingType.Flat
      const flatFee =
        isFlat && row.flatFeeCents != null
          ? (row.flatFeeCents / 100).toFixed(2)
          : ''
      const pct =
        !isFlat && row.percentOfBookingBps != null
          ? (row.percentOfBookingBps / 100).toFixed(2)
          : ''
      const hasStock =
        row.typename === 'MaterialOptionConsumable'
          ? true
          : row.typename === 'MaterialOptionBasic'
            ? row.hasStockManagement === true
            : linkedManagesStockAccessory
      const minFromApi = row.minQuantityPerBooking
      let minQuantityStr: string
      if (hasStock) {
        minQuantityStr = minFromApi != null ? String(minFromApi) : '0'
      } else {
        const atLeastOne =
          (minFromApi != null && minFromApi >= 1) || row.optional === false
        minQuantityStr = atLeastOne ? '1' : '0'
      }

      setDraft({
        optionKind: gqlTypenameToDraftKind(row.typename),
        linkedMaterialId: row.linkedMaterial?.id ?? null,
        linkedMaterialLabel: row.linkedMaterial?.name ?? null,
        linkedMaterialInstanceManagementEnabled:
          row.linkedMaterial?.instanceManagementEnabled === true
            ? true
            : row.linkedMaterial?.instanceManagementEnabled === false
              ? false
              : null,
        title: row.title,
        description: row.description ?? '',
        consumable: row.consumable,
        pricingType: isFlat
          ? MaterialOptionPricingType.Flat
          : MaterialOptionPricingType.PercentOfBooking,
        flatFee,
        percent: pct,
        maxQuantityPerBooking:
          row.maxQuantityPerBooking != null
            ? String(row.maxQuantityPerBooking)
            : '',
        stockQuantity:
          row.stockQuantity != null ? String(row.stockQuantity) : '',
        minQuantityPerBooking: minQuantityStr,
        hasStockManagement:
          row.typename === 'MaterialOptionAccessory' ? false : hasStock,
        refundableIfUnused: row.refundableIfUnused ?? true,
      })
      setDialogOpen(true)
    },
    [clearPendingOptionImages]
  )

  const onDeleteRowClick = (r: MaterialOptionListRow, e: MouseEvent) => {
    e.stopPropagation()
    setDeleteTarget(r)
  }

  const handleConfirmDelete = useCallback(() => {
    if (!deleteTarget) {
      return
    }
    const targetId = deleteTarget.id
    void (async () => {
      try {
        if (deleteTarget.typename === 'MaterialOptionBasic') {
          await deleteBasic({ variables: { id: targetId } })
        } else if (deleteTarget.typename === 'MaterialOptionConsumable') {
          await deleteConsumable({ variables: { id: targetId } })
        } else {
          await deleteAccessory({ variables: { id: targetId } })
        }
        toast.success(t('pooling.form.addons.toast.deleted'))
        if (editingId === targetId) {
          closeDialog()
        }
        setDeleteTarget(null)
      } catch {
        toast.error(t('pooling.form.addons.toast.error'))
      }
    })()
  }, [
    deleteBasic,
    deleteConsumable,
    deleteAccessory,
    deleteTarget,
    editingId,
    closeDialog,
    t,
  ])

  const dialogEditingRow = editingId
    ? rows.find((r) => r.id === editingId)
    : null
  const formIsConsumable =
    (!editingId && draft.optionKind === 'consumable') ||
    dialogEditingRow?.typename === 'MaterialOptionConsumable'
  const formIsBasic =
    (!editingId && draft.optionKind === 'basic') ||
    dialogEditingRow?.typename === 'MaterialOptionBasic'
  const formIsAccessory =
    (!editingId && draft.optionKind === 'accessory') ||
    dialogEditingRow?.typename === 'MaterialOptionAccessory'

  const linkedMaterialStockManaged = useMemo(() => {
    if (!formIsAccessory) {
      return false
    }
    if (dialogEditingRow?.typename === 'MaterialOptionAccessory') {
      return dialogEditingRow.linkedMaterial?.instanceManagementEnabled === true
    }
    return draft.linkedMaterialInstanceManagementEnabled === true
  }, [
    formIsAccessory,
    dialogEditingRow,
    draft.linkedMaterialInstanceManagementEnabled,
  ])

  const advancedQuantityMode =
    ((formIsBasic || formIsConsumable) && draft.hasStockManagement) ||
    linkedMaterialStockManaged

  const showStockManagementSwitch = formIsBasic
  const showMinMaxPerUnitBox = advancedQuantityMode
  const showConsumableStockField = formIsConsumable
  const showBasicOptionStockField = formIsBasic && draft.hasStockManagement
  const showSimpleInclusionBlock = !advancedQuantityMode

  const showQuantitiesHeadSection = formIsAccessory
    ? linkedMaterialStockManaged
    : formIsBasic || formIsConsumable

  const hasSecondaryOptionFields = showSimpleInclusionBlock || formIsConsumable

  const showCreateKindPicker = !editingId && createWizardStep === 'pickKind'

  const showAccessoryLinkedPicker = formIsAccessory && !showCreateKindPicker

  const noImageAccessoryCatalog = useImagePlaceholder('square')

  const hostMaterialSlugTrimmed =
    typeof materialSlug === 'string' ? materialSlug.trim() : ''

  const { data: accessoryCatalogData, loading: accessoryCatalogLoading } =
    useQuery(MyMaterialsCatalogDocument, {
      skip: !dialogOpen || !showAccessoryLinkedPicker,
      variables: {
        nbToFetch: 72,
        searchTerms:
          debouncedAccessoryCatalogSearch.trim() === ''
            ? undefined
            : debouncedAccessoryCatalogSearch.trim(),
        excludeIds:
          hostMaterialSlugTrimmed !== '' ? hostMaterialSlugTrimmed : undefined,
      },
      fetchPolicy: 'network-only',
    })

  const accessoryCatalogPickerItems = useMemo(() => {
    const edges = accessoryCatalogData?.myMaterials?.edges ?? []
    const out: ReturnType<typeof catalogItemFromMyMaterialsNode>[] = []
    for (const e of edges) {
      const n = e?.node
      const name = n?.name?.trim()
      if (!n?.id || !name) {
        continue
      }
      if (n.id === materialId) {
        continue
      }
      out.push(
        catalogItemFromMyMaterialsNode({ ...n, name }, noImageAccessoryCatalog)
      )
    }
    return out
  }, [accessoryCatalogData, materialId, noImageAccessoryCatalog])

  const selectedAccessoryCatalogItems = useMemo(() => {
    const id = draft.linkedMaterialId?.trim()
    if (!id) {
      return []
    }
    for (const item of accessoryCatalogPickerItems) {
      if (item.id === id) {
        return [item]
      }
    }
    const label = draft.linkedMaterialLabel?.trim() || ''
    return [
      {
        id,
        name: label || id,
        imageUrl: noImageAccessoryCatalog,
        instanceManagementEnabled:
          draft.linkedMaterialInstanceManagementEnabled === true
            ? true
            : draft.linkedMaterialInstanceManagementEnabled === false
              ? false
              : undefined,
      },
    ]
  }, [
    draft.linkedMaterialId,
    draft.linkedMaterialLabel,
    draft.linkedMaterialInstanceManagementEnabled,
    accessoryCatalogPickerItems,
    noImageAccessoryCatalog,
  ])

  useLayoutEffect(() => {
    if (!dialogOpen || !showCreateKindPicker) return
    const el = kindPickerFirstRadioRef.current
    if (!el) return
    const id = window.requestAnimationFrame(() => {
      el.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(id)
  }, [dialogOpen, showCreateKindPicker])

  const optionKindForBanner: DraftOptionKind = editingId
    ? gqlTypenameToDraftKind(
        dialogEditingRow?.typename ?? 'MaterialOptionConsumable'
      )
    : draft.optionKind

  const wizardDetailKind = pickedKindForCreate ?? 'basic'
  const wizardDetailPoints = useMemo((): string[] => {
    const raw = t(optionKindDetailPointsKey(wizardDetailKind), {
      returnObjects: true,
    })
    return Array.isArray(raw)
      ? (raw as unknown[]).filter((s): s is string => typeof s === 'string')
      : []
  }, [wizardDetailKind, t])

  const WizardDetailIco = optionKindWizardDetailIcon(wizardDetailKind)

  const canSubmitOptionDialog = useMemo(() => {
    if (showCreateKindPicker) {
      return true
    }
    if (formIsAccessory) {
      return (draft.linkedMaterialId?.trim() ?? '') !== ''
    }
    if (formIsBasic || formIsConsumable) {
      return draft.title.trim() !== ''
    }
    return true
  }, [
    showCreateKindPicker,
    formIsAccessory,
    formIsBasic,
    formIsConsumable,
    draft.linkedMaterialId,
    draft.title,
  ])

  const saveButtonDisabled =
    !canSubmitOptionDialog || creating || updating || uploadingOptionImages

  const activeDisplayForRow = useCallback(
    (r: MaterialOptionListRow) =>
      localActiveByOptionId[r.id] ?? r.active !== false,
    [localActiveByOptionId]
  )

  const getPendingDeactivatedOptionIds = useCallback((): string[] => {
    const ids: string[] = []
    for (const r of rows) {
      const serverOn = r.active !== false
      const desired =
        localActiveByOptionId[r.id] !== undefined
          ? localActiveByOptionId[r.id]
          : serverOn
      if (desired === false && serverOn) {
        ids.push(r.id)
      }
    }
    return ids
  }, [rows, localActiveByOptionId])

  const flushMaterialOptionActives = useCallback(async () => {
    const pending: {
      materialOption: string
      active: boolean
      removeOptionFromBookingIds: string[]
    }[] = []

    for (const r of rows) {
      const serverOn = r.active !== false
      const desired =
        localActiveByOptionId[r.id] !== undefined
          ? localActiveByOptionId[r.id]
          : serverOn
      if (desired === serverOn) {
        continue
      }
      pending.push({
        materialOption: r.id,
        active: desired,
        removeOptionFromBookingIds: [],
      })
    }

    if (pending.length === 0) {
      return
    }

    try {
      for (const p of pending) {
        await setMaterialOptionActiveMutate({
          variables: {
            input: {
              materialOption: p.materialOption,
              active: p.active,
              removeOptionFromBookingIds: p.removeOptionFromBookingIds,
            },
          },
        })
      }
      await refetch()
      setLocalActiveByOptionId({})
    } catch (err) {
      showGraphQLError(err)
      throw err
    }
  }, [
    rows,
    localActiveByOptionId,
    refetch,
    setMaterialOptionActiveMutate,
    showGraphQLError,
  ])

  useEffect(() => {
    if (!registerMaterialOptionsActivesFlush) {
      return
    }
    return registerMaterialOptionsActivesFlush(flushMaterialOptionActives)
  }, [registerMaterialOptionsActivesFlush, flushMaterialOptionActives])

  useEffect(() => {
    if (!registerMaterialOptionsDeactivatedOptionIdsGetter) {
      return
    }
    return registerMaterialOptionsDeactivatedOptionIdsGetter(
      getPendingDeactivatedOptionIds
    )
  }, [
    registerMaterialOptionsDeactivatedOptionIdsGetter,
    getPendingDeactivatedOptionIds,
  ])

  const onActiveChange = useCallback(
    (row: MaterialOptionListRow, nextActive: boolean) => {
      setLocalActiveByOptionId((prev) => ({ ...prev, [row.id]: nextActive }))
    },
    []
  )

  const editingRowImages = useMemo(
    () =>
      editingId ? (rows.find((r) => r.id === editingId)?.images ?? []) : [],
    [editingId, rows]
  )

  return {
    t,
    listMaxH,
    cardBg,
    cardBorder,
    cardHoverBg,
    loading,
    rows,
    deleting,
    isSubmitting,
    activeDisplayForRow,
    onActiveChange,
    openEditDialog,
    openCreateDialog,
    onDeleteRowClick,
    stockSettingsRow,
    setStockSettingsRow,
    onStockSettingsDialogOpenChange,
    materialSlug,
    refetch,
    deleteTarget,
    setDeleteTarget,
    handleConfirmDelete,
    dialogOpen,
    setDialogOpen,
    resetForm,
    editingId,
    createWizardStep,
    kindPickerFirstRadioRef,
    dialogBg,
    showCreateKindPicker,
    onWizardPickKeyDown,
    pickedKindForCreate,
    setPickedKindForCreate,
    goCreateWizardNext,
    wizardDetailKind,
    WizardDetailIco,
    wizardDetailPoints,
    formIsAccessory,
    optionKindForBanner,
    showAccessoryLinkedPicker,
    accessoryCatalogSearch,
    setAccessoryCatalogSearch,
    accessoryCatalogPickerItems,
    accessoryCatalogLoading,
    debouncedAccessoryCatalogSearch,
    selectedAccessoryCatalogItems,
    draft,
    setDraft,
    quantityGroupBorder,
    quantityGroupBg,
    accessoryCardLoading,
    accessoryCardError,
    accessoryPreviewMaterial,
    showMinMaxPerUnitBox,
    linkedMaterialStockManaged,
    showSimpleInclusionBlock,
    formIsConsumable,
    saveButtonDisabled,
    creating,
    updating,
    uploadingOptionImages,
    onSave,
    goCreateWizardBack,
    pricingFieldError,
    setPricingFieldError,
    flatFeeInputRef,
    percentInputRef,
    showQuantitiesHeadSection,
    hasSecondaryOptionFields,
    showStockManagementSwitch,
    showConsumableStockField,
    showBasicOptionStockField,
    dialogKeyboardHintBorder,
    pendingOptionImages,
    setPendingOptionImages,
    editingRowImages,
  }
}
