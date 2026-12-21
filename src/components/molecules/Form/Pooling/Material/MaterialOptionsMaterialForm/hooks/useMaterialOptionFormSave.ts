import type { ApolloClient } from '@apollo/client'
import { CombinedGraphQLErrors } from '@apollo/client/errors'
import type { TFunction } from 'i18next'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { useCallback } from 'react'
import { toast } from 'react-toastify'

import type { PendingMaterialOptionImage } from '@/components/molecules/Form/Pooling/Material/MaterialOptionImagesField'
import {
  type CreateMaterialOptionAccessoryItemMutation,
  type CreateMaterialOptionBasicItemMutation,
  type CreateMaterialOptionConsumableItemMutation,
  MaterialOptionPricingType,
} from '@/graphql/api/generated'
import { materialOptionStockDraftToApiValue } from '@/utils/materialOptionStockDraft'

import type { MaterialOptionListRow } from '../lib/materialOptionsUtils'
import {
  floorForOptionMaxQtyPerUnit,
  gqlTypenameToDraftKind,
  parseOptionFlatFeeCents,
  parseOptionPercentBps,
} from '../lib/materialOptionsUtils'
import type { Draft, DraftOptionKind } from '../model/materialOptionsModel'

export type GqlMutationFn = (
  options?: Record<string, unknown>
) => Promise<ApolloClient.MutateResult<unknown>>

export type MaterialOptionFormSaveMutations = {
  createBasic: GqlMutationFn
  createConsumable: GqlMutationFn
  createAccessory: GqlMutationFn
  updateBasic: GqlMutationFn
  updateConsumable: GqlMutationFn
  updateAccessory: GqlMutationFn
  createOptionImage: GqlMutationFn
}

type Args = {
  t: TFunction
  materialId: string
  editingId: string | null
  draft: Draft
  rows: MaterialOptionListRow[]
  pendingOptionImages: PendingMaterialOptionImage[]
  setUploadingOptionImages: (v: boolean) => void
  setPendingOptionImages: Dispatch<SetStateAction<PendingMaterialOptionImage[]>>
  mutations: MaterialOptionFormSaveMutations
  refetch: () => Promise<unknown>
  showGraphQLError: (err: unknown) => void
  closeDialog: () => void
  clearPendingOptionImages: () => void
  flatFeeInputRef: RefObject<HTMLInputElement | null>
  percentInputRef: RefObject<HTMLInputElement | null>
  setPricingFieldError: (field: 'flatFee' | 'percent' | null) => void
}

export function useMaterialOptionFormSave({
  t,
  materialId,
  editingId,
  draft,
  rows,
  pendingOptionImages,
  setUploadingOptionImages,
  setPendingOptionImages,
  mutations,
  refetch,
  showGraphQLError,
  closeDialog,
  clearPendingOptionImages,
  flatFeeInputRef,
  percentInputRef,
  setPricingFieldError,
}: Args) {
  const {
    createBasic,
    createConsumable,
    createAccessory,
    updateBasic,
    updateConsumable,
    updateAccessory,
    createOptionImage,
  } = mutations

  const onSave = useCallback(async () => {
    setPricingFieldError(null)
    const editingRow = editingId ? rows.find((r) => r.id === editingId) : null
    const effectiveKind: DraftOptionKind = editingRow
      ? gqlTypenameToDraftKind(editingRow.typename)
      : draft.optionKind

    if (effectiveKind === 'accessory') {
      const lid = draft.linkedMaterialId?.trim() ?? ''
      if (!lid) {
        toast.error(t('pooling.form.addons.validation.linkedMaterial'))
        return
      }
    } else if (!draft.title.trim()) {
      toast.error(t('pooling.form.addons.validation.title'))
      return
    }

    let flatFeeCents: number | null = null
    let percentBps: number | null = null
    if (effectiveKind !== 'accessory') {
      flatFeeCents =
        draft.pricingType === MaterialOptionPricingType.Flat
          ? parseOptionFlatFeeCents(draft.flatFee)
          : null
      if (
        draft.pricingType === MaterialOptionPricingType.Flat &&
        flatFeeCents == null
      ) {
        setPricingFieldError('flatFee')
        window.requestAnimationFrame(() => {
          flatFeeInputRef.current?.focus()
        })
        return
      }
      percentBps =
        draft.pricingType === MaterialOptionPricingType.PercentOfBooking
          ? parseOptionPercentBps(draft.percent)
          : null
      if (
        draft.pricingType === MaterialOptionPricingType.PercentOfBooking &&
        percentBps == null
      ) {
        setPricingFieldError('percent')
        window.requestAnimationFrame(() => {
          percentInputRef.current?.focus()
        })
        return
      }
    } else {
      flatFeeCents = 0
      percentBps = null
    }

    const hasStock =
      effectiveKind === 'consumable' ||
      (effectiveKind === 'basic' && draft.hasStockManagement)

    const linkedMaterialManagesStockForAccessory =
      effectiveKind === 'accessory' &&
      (editingRow?.typename === 'MaterialOptionAccessory'
        ? editingRow.linkedMaterial?.instanceManagementEnabled === true
        : draft.linkedMaterialInstanceManagementEnabled === true)

    const quantityAdvanced = hasStock || linkedMaterialManagesStockForAccessory

    const minRaw = draft.minQuantityPerBooking.trim()
    const maxPerUnitFloor = floorForOptionMaxQtyPerUnit(minRaw)

    let maxQ: number | null = null
    if (quantityAdvanced && draft.maxQuantityPerBooking.trim() !== '') {
      maxQ = Number.parseInt(draft.maxQuantityPerBooking, 10)
      if (Number.isNaN(maxQ) || maxQ < maxPerUnitFloor) {
        toast.error(t('pooling.form.addons.validation.maxQty'))
        return
      }
    }
    let maxWhenNoStock: number | null = null
    if (
      !quantityAdvanced &&
      effectiveKind === 'basic' &&
      draft.maxQuantityPerBooking.trim() !== ''
    ) {
      maxWhenNoStock = Number.parseInt(draft.maxQuantityPerBooking, 10)
      if (Number.isNaN(maxWhenNoStock) || maxWhenNoStock < maxPerUnitFloor) {
        toast.error(t('pooling.form.addons.validation.maxQty'))
        return
      }
    }
    const resolvedMaxPerUnit = quantityAdvanced ? maxQ : maxWhenNoStock
    const minQ = minRaw === '' ? 0 : Number.parseInt(minRaw, 10)
    if (Number.isNaN(minQ) || minQ < 0) {
      toast.error(t('pooling.form.addons.validation.minQty'))
      return
    }
    if (!quantityAdvanced && minQ > 1) {
      toast.error(t('pooling.form.addons.validation.minQtySimple'))
      return
    }
    if (resolvedMaxPerUnit != null && minQ > resolvedMaxPerUnit) {
      toast.error(t('pooling.form.addons.validation.minGreaterThanMax'))
      return
    }

    let stockQtyForApi: number | null = null
    if (hasStock) {
      const stockParsed = materialOptionStockDraftToApiValue(
        draft.stockQuantity
      )
      if (!stockParsed.ok) {
        toast.error(t('pooling.form.addons.validation.stock'))
        return
      }
      stockQtyForApi = stockParsed.value
    } else {
      stockQtyForApi = null
    }

    const description = draft.description.trim() || null
    const title = draft.title.trim()

    const runCreateWithImages = async (newId: string) => {
      const snapshots = [...pendingOptionImages]
      if (snapshots.length > 0) {
        setUploadingOptionImages(true)
        try {
          for (const p of snapshots) {
            const imgResult = await createOptionImage({
              variables: {
                materialOption: newId,
                dimensions: [0, 0],
                imageName: p.file.name,
                size: p.file.size,
                file: p.file,
              },
            })
            if (CombinedGraphQLErrors.is(imgResult.error)) {
              showGraphQLError(imgResult.error)
              break
            }
          }
        } finally {
          snapshots.forEach((item) => URL.revokeObjectURL(item.previewUrl))
          setPendingOptionImages([])
          setUploadingOptionImages(false)
        }
      }
      await refetch()
      toast.success(t('pooling.form.addons.toast.created'))
      closeDialog()
    }

    try {
      if (editingId && editingRow) {
        if (editingRow.typename === 'MaterialOptionBasic') {
          await updateBasic({
            variables: {
              input: {
                id: editingId,
                title,
                description,
                pricingType: draft.pricingType,
                flatFeeCents,
                percentOfBookingBps: percentBps,
                hasStockManagement: draft.hasStockManagement,
                minQuantityPerBooking: minQ,
                maxQuantityPerBooking: resolvedMaxPerUnit,
                stockQuantity: hasStock ? stockQtyForApi : null,
                stockAlertThreshold: hasStock
                  ? (editingRow.stockAlertThreshold ?? null)
                  : null,
                refundableIfUnused: false,
              },
            },
          })
        } else if (editingRow.typename === 'MaterialOptionConsumable') {
          await updateConsumable({
            variables: {
              input: {
                id: editingId,
                title,
                description,
                pricingType: draft.pricingType,
                flatFeeCents,
                percentOfBookingBps: percentBps,
                hasStockManagement: true,
                minQuantityPerBooking: minQ,
                maxQuantityPerBooking: resolvedMaxPerUnit,
                stockQuantity: hasStock ? stockQtyForApi : null,
                refundableIfUnused: draft.refundableIfUnused,
              },
            },
          })
        } else {
          const lid = draft.linkedMaterialId?.trim()
          if (!lid) {
            toast.error(t('pooling.form.addons.validation.linkedMaterial'))
            return
          }
          await updateAccessory({
            variables: {
              input: {
                id: editingId,
                linkedMaterial: lid,
                minQuantityPerBooking: minQ,
                maxQuantityPerBooking: resolvedMaxPerUnit,
                refundableIfUnused: draft.refundableIfUnused,
              },
            },
          })
        }
        toast.success(t('pooling.form.addons.toast.updated'))
        closeDialog()
        return
      }

      if (effectiveKind === 'basic') {
        const createResult = await createBasic({
          variables: {
            input: {
              material: materialId,
              title,
              description,
              pricingType: draft.pricingType,
              flatFeeCents,
              percentOfBookingBps: percentBps,
              hasStockManagement: draft.hasStockManagement,
              minQuantityPerBooking: minQ,
              maxQuantityPerBooking: resolvedMaxPerUnit,
              stockQuantity: hasStock ? stockQtyForApi : null,
              stockAlertThreshold: null,
              refundableIfUnused: false,
              active: true,
            },
          },
        })
        if (CombinedGraphQLErrors.is(createResult.error)) {
          showGraphQLError(createResult.error)
          return
        }
        const newId = (
          createResult.data as CreateMaterialOptionBasicItemMutation | undefined
        )?.createMaterialOptionBasic?.materialOptionBasic?.id
        if (!newId) {
          closeDialog()
          return
        }
        await runCreateWithImages(newId)
        return
      }

      if (effectiveKind === 'consumable') {
        const createConsumableResult = await createConsumable({
          variables: {
            input: {
              material: materialId,
              title,
              description,
              pricingType: draft.pricingType,
              flatFeeCents,
              percentOfBookingBps: percentBps,
              hasStockManagement: true,
              minQuantityPerBooking: minQ,
              maxQuantityPerBooking: resolvedMaxPerUnit,
              stockQuantity: hasStock ? stockQtyForApi : null,
              refundableIfUnused: draft.refundableIfUnused,
              active: true,
              allowBookingBeyondProjectedStock: true,
            },
          },
        })
        if (CombinedGraphQLErrors.is(createConsumableResult.error)) {
          showGraphQLError(createConsumableResult.error)
          return
        }
        const newId = (
          createConsumableResult.data as
            | CreateMaterialOptionConsumableItemMutation
            | undefined
        )?.createMaterialOptionConsumable?.materialOptionConsumable?.id
        if (!newId) {
          closeDialog()
          return
        }
        await runCreateWithImages(newId)
        return
      }

      const lid = draft.linkedMaterialId?.trim() ?? ''
      const createAccessoryResult = await createAccessory({
        variables: {
          input: {
            material: materialId,
            linkedMaterial: lid,
            minQuantityPerBooking: minQ,
            maxQuantityPerBooking: resolvedMaxPerUnit,
            refundableIfUnused: draft.refundableIfUnused,
            active: true,
          },
        },
      })
      if (CombinedGraphQLErrors.is(createAccessoryResult.error)) {
        showGraphQLError(createAccessoryResult.error)
        return
      }
      const newId = (
        createAccessoryResult.data as
          | CreateMaterialOptionAccessoryItemMutation
          | undefined
      )?.createMaterialOptionAccessory?.materialOptionAccessory?.id
      if (!newId) {
        closeDialog()
        return
      }
      clearPendingOptionImages()
      await refetch()
      toast.success(t('pooling.form.addons.toast.created'))
      closeDialog()
    } catch (e) {
      showGraphQLError(e)
    }
  }, [
    t,
    materialId,
    editingId,
    draft,
    rows,
    pendingOptionImages,
    setUploadingOptionImages,
    setPendingOptionImages,
    createBasic,
    createConsumable,
    createAccessory,
    updateBasic,
    updateConsumable,
    updateAccessory,
    createOptionImage,
    refetch,
    showGraphQLError,
    closeDialog,
    clearPendingOptionImages,
    flatFeeInputRef,
    percentInputRef,
    setPricingFieldError,
  ])

  return { onSave }
}
