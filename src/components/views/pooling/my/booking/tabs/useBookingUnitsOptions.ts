import { useMutation, useQuery } from '@apollo/client/react'
import { isGranted } from '@utils/isGranted'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import type { BookingOptionsPersistRegistration } from '@/components/views/pooling/my/booking/BookingShowMaterialOptionsSection'
import type { MyBookingUnitsOptionsTabQuery } from '@/graphql/api/generated'
import {
  MyBookingInstancesDocument,
  MyBookingUnitsOptionsTabDocument,
  UpdateInstancesMaterialBookingDocument,
  UpdateRequestedQuantityMaterialBookingDocument,
} from '@/graphql/api/generated'

export const INSTANCES_PAGE_SIZE = 10
export const BOOKING_MANAGE_INSTANCES = 'BOOKING_MANAGE_INSTANCES'
export const EDITABLE_STATUSES = ['pending', 'counter_proposal']

export type Booking = NonNullable<
  MyBookingUnitsOptionsTabQuery['materialBooking']
>
export type InstanceEntry = { id: string; serialNumber?: string | null }

type Props = {
  booking: Booking
  bookingIri: string
  isOwner: boolean
}

export function useBookingUnitsOptions({
  booking,
  bookingIri,
  isOwner,
}: Props) {
  const { t } = useTranslation()

  const [canManageInstances, setCanManageInstances] = useState<
    boolean | undefined
  >(undefined)

  useEffect(() => {
    if (!bookingIri) return
    let active = true
    setCanManageInstances(undefined)
    isGranted({
      attribute: BOOKING_MANAGE_INSTANCES,
      resource: bookingIri,
    }).then((granted) => {
      if (active) setCanManageInstances(granted)
    })
    return () => {
      active = false
    }
  }, [bookingIri])

  const isSingleInstanceMaterial =
    booking.material?.instanceManagementEnabled === false
  const isStockOnly = !!booking.material?.stockOnlyMode
  const maxRequestedQty = booking.maxRequestedQuantityForPeriod ?? 999
  // With variant lines the quantities are adjusted per combination (variants card).
  const hasVariantLines = (booking.variantLines?.edges?.length ?? 0) > 0
  const canEditQuantity =
    isOwner && EDITABLE_STATUSES.includes(booking.status) && !hasVariantLines

  const [editedQuantity, setEditedQuantity] = useState<number | null>(null)

  const displayQuantity = Math.min(
    editedQuantity ?? booking.requestedQuantity ?? 1,
    maxRequestedQty
  )
  const quantityDirty =
    editedQuantity !== null &&
    editedQuantity !== (booking.requestedQuantity ?? 1)

  const [instancesPageSize, setInstancesPageSize] =
    useState(INSTANCES_PAGE_SIZE)
  const [instancesAfterCursor, setInstancesAfterCursor] = useState<
    string | undefined
  >(undefined)
  const [instancesBeforeCursor, setInstancesBeforeCursor] = useState<
    string | undefined
  >(undefined)

  const { data: instancesData, loading: isLoadingInstances } = useQuery(
    MyBookingInstancesDocument,
    {
      variables: {
        id: bookingIri,
        first: instancesBeforeCursor ? undefined : instancesPageSize,
        after: instancesBeforeCursor ? undefined : instancesAfterCursor,
        before: instancesBeforeCursor,
        last: instancesBeforeCursor ? instancesPageSize : undefined,
      },
      skip: !bookingIri || isSingleInstanceMaterial,
    }
  )

  const [updateInstances, { loading: isSavingInstances }] = useMutation(
    UpdateInstancesMaterialBookingDocument
  )
  const [updateRequestedQuantity, { loading: isSavingQuantity }] = useMutation(
    UpdateRequestedQuantityMaterialBookingDocument
  )

  const serverInstances = useMemo(
    (): InstanceEntry[] =>
      instancesData?.materialBooking?.instances?.edges
        ?.map((e) => e.node)
        .filter((n): n is NonNullable<typeof n> => n != null)
        .map((n) => ({ id: n.id, serialNumber: n.serialNumber })) ?? [],
    [instancesData?.materialBooking?.instances?.edges]
  )

  const allMaterialInstances = useMemo(
    (): InstanceEntry[] =>
      booking.material?.instances?.edges
        ?.map((e) => e.node)
        .filter(
          (n): n is NonNullable<typeof n> =>
            n != null && n.status !== 'maintenance' && n.status !== 'inactive'
        )
        .map((n) => ({ id: n.id, serialNumber: n.serialNumber })) ?? [],
    [booking.material?.instances?.edges]
  )

  const [editedInstances, setEditedInstances] = useState<
    InstanceEntry[] | null
  >(null)
  const displayedInstances = editedInstances ?? serverInstances
  const hasInstanceChanges =
    editedInstances !== null &&
    JSON.stringify(editedInstances) !== JSON.stringify(serverInstances)

  // Use string representation to avoid unnecessary object dependency
  const serverInstancesKeys = serverInstances.map((i) => i.id).join(',')
  useEffect(() => {
    setEditedInstances(null)
  }, [serverInstancesKeys])

  const [swapDialogData, setSwapDialogData] = useState<{
    mode: 'swap' | 'add'
    index?: number
    currentId?: string
  } | null>(null)
  const [addCount, setAddCount] = useState(1)

  const handleRemoveInstance = useCallback(
    (index: number) => {
      const current = editedInstances ?? [...serverInstances]
      setEditedInstances(current.filter((_, i) => i !== index))
    },
    [editedInstances, serverInstances]
  )

  const handleSwapOrAddInstance = useCallback(
    (instanceId: string) => {
      const replacement = allMaterialInstances.find((i) => i.id === instanceId)
      if (!replacement) return
      const current = editedInstances ?? [...serverInstances]
      if (swapDialogData?.mode === 'add') {
        setEditedInstances([...current, replacement])
      } else if (
        swapDialogData?.mode === 'swap' &&
        swapDialogData.index != null
      ) {
        const updated = [...current]
        updated[swapDialogData.index] = replacement
        setEditedInstances(updated)
      }
      setSwapDialogData(null)
    },
    [allMaterialInstances, editedInstances, serverInstances, swapDialogData]
  )

  const handleAddInstances = useCallback(
    (count: number) => {
      const addable = allMaterialInstances.filter(
        (mi) => !displayedInstances.some((d) => d.id === mi.id)
      )
      const toAdd = addable.slice(
        0,
        Math.max(1, Math.min(addable.length, Math.floor(count)))
      )
      if (toAdd.length === 0) return
      setEditedInstances([...(editedInstances ?? serverInstances), ...toAdd])
      setAddCount(1)
    },
    [allMaterialInstances, displayedInstances, editedInstances, serverInstances]
  )

  const handleSaveInstances = useCallback(async () => {
    if (!booking?.id || !editedInstances) return
    try {
      const result = await updateInstances({
        variables: {
          input: {
            id: booking.id,
            instanceIds: editedInstances.map((i) => i.id),
          },
        },
        refetchQueries: [
          {
            query: MyBookingInstancesDocument,
            variables: { id: bookingIri, first: instancesPageSize },
          },
        ],
      })
      if (result.data?.updateInstancesMaterialBooking?.materialBooking) {
        toast.success(t('toasts:pooling.booking.updateInstances.success'))
        setEditedInstances(null)
      } else {
        toast.error(t('toasts:pooling.booking.updateInstances.error'))
      }
    } catch {
      toast.error(t('toasts:pooling.booking.updateInstances.error'))
    }
  }, [
    booking?.id,
    editedInstances,
    updateInstances,
    t,
    bookingIri,
    instancesPageSize,
  ])

  const handleSaveQuantity = useCallback(async (): Promise<boolean> => {
    if (!booking?.id || editedQuantity === null) return true
    const qty = Math.min(maxRequestedQty, Math.max(1, editedQuantity))
    try {
      const result = await updateRequestedQuantity({
        variables: {
          input: {
            id: booking.id,
            requestedQuantity: qty,
          },
        },
        refetchQueries: [
          {
            query: MyBookingUnitsOptionsTabDocument,
            variables: { id: bookingIri },
          },
          {
            query: MyBookingInstancesDocument,
            variables: { id: bookingIri, first: instancesPageSize },
          },
        ],
      })
      if (
        result.data?.updateRequestedQuantityMaterialBooking?.materialBooking
      ) {
        toast.success(t('toasts:pooling.booking.updateQuantity.success'))
        setEditedQuantity(null)
        return true
      }
      toast.error(t('toasts:pooling.booking.updateQuantity.error'))
      return false
    } catch {
      toast.error(t('toasts:pooling.booking.updateQuantity.error'))
      return false
    }
  }, [
    booking?.id,
    editedQuantity,
    maxRequestedQty,
    updateRequestedQuantity,
    t,
    bookingIri,
    instancesPageSize,
  ])

  const [optionsPersist, setOptionsPersist] =
    useState<BookingOptionsPersistRegistration | null>(null)

  const registerOptionsPersist = useCallback(
    (reg: BookingOptionsPersistRegistration | null) => setOptionsPersist(reg),
    []
  )

  const showUnifiedSave =
    (canEditQuantity && quantityDirty) || (optionsPersist?.isDirty ?? false)
  const unifiedSaveLoading =
    isSavingQuantity || (optionsPersist?.isSaving ?? false)

  const handleUnifiedSave = useCallback(async () => {
    if (canEditQuantity && quantityDirty) {
      const ok = await handleSaveQuantity()
      if (!ok) return
    }
    if (optionsPersist?.isDirty) await optionsPersist.save()
  }, [canEditQuantity, quantityDirty, handleSaveQuantity, optionsPersist])

  const showInstancesUnitsBlock =
    !isSingleInstanceMaterial &&
    !isStockOnly &&
    (displayedInstances.length >= 1 ||
      (booking.requestedQuantity > 0 && isLoadingInstances))

  const showStockUnitsBlock =
    !isSingleInstanceMaterial && isStockOnly && booking.requestedQuantity >= 1

  const hasUnits = showStockUnitsBlock || showInstancesUnitsBlock
  const hasOptions =
    (booking.bookingOptions?.edges?.length ?? 0) > 0 ||
    (booking.material?.materialOptions?.edges?.length ?? 0) > 0

  const addableCount = allMaterialInstances.filter(
    (mi) => !displayedInstances.some((d) => d.id === mi.id)
  ).length
  const instancesPageInfo = instancesData?.materialBooking?.instances?.pageInfo

  return {
    canManageInstances,
    isSingleInstanceMaterial,
    isStockOnly,
    maxRequestedQty,
    canEditQuantity,
    hasVariantLines,
    editedQuantity,
    setEditedQuantity,
    displayQuantity,
    quantityDirty,

    instancesPageSize,
    setInstancesPageSize,
    setInstancesBeforeCursor,
    setInstancesAfterCursor,

    isLoadingInstances,
    isSavingInstances,

    allMaterialInstances,
    displayedInstances,
    editedInstances,
    hasInstanceChanges,

    swapDialogData,
    setSwapDialogData,
    addCount,
    setAddCount,

    handleRemoveInstance,
    handleSwapOrAddInstance,
    handleAddInstances,
    handleSaveInstances,

    optionsPersist,
    registerOptionsPersist,

    showUnifiedSave,
    unifiedSaveLoading,
    handleUnifiedSave,

    showInstancesUnitsBlock,
    showStockUnitsBlock,
    hasUnits,
    hasOptions,
    addableCount,
    instancesPageInfo,
  }
}
