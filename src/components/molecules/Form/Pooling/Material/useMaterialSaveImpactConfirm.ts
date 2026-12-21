import { useLazyQuery } from '@apollo/client/react'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  OptionDeactivationPendingBookingsCountDocument,
  UnitReductionPendingBookingsCountDocument,
} from '@/graphql/api/generated'

import { stockableAxes } from './InstancesMaterialForm/variants/variantStockUtils'
import { bookableUnitCount } from './materialFormDrafts'
import { EditMaterialFormFormValues } from './types'

export type SaveImpactDialogContent = {
  title: string
  description: string
  confirmLabelKey: string
  confirmColorPalette: string
}

export type SaveImpactDialogProps = SaveImpactDialogContent & {
  open: boolean
  onConfirm: () => void
  setOpen: (open: boolean) => void
}

type SaveImpactMaterial = Parameters<typeof bookableUnitCount>[0] & {
  id?: string | null
  instanceManagementEnabled?: boolean | null
}

type UnitReduction = { kind: 'disable' | 'stock'; keptUnits: number }

/** Sent with the save: the API refuses to cancel bookings nobody confirmed. */
export type SaveImpactFlags = { confirmBookingCancellations: boolean }

const NO_CANCELLATION: SaveImpactFlags = { confirmBookingCancellations: false }

/** The API refused a save that would cancel bookings nobody confirmed. */
export const isUnconfirmedUnitReductionError = (error: unknown): boolean =>
  error instanceof Error &&
  error.message.includes('pooling.material.unit_reduction.unconfirmed')

/**
 * Whether the save leaves fewer bookable units than the material has: unit
 * management turned off (one unit left) or a lowered stock. Stock per
 * variant combination is not covered: it does not go through `stockQuantity`.
 */
export function pendingUnitReduction(
  material: SaveImpactMaterial,
  input: EditMaterialFormFormValues
): UnitReduction | null {
  if (material.instanceManagementEnabled && !input.instanceManagementEnabled) {
    return { kind: 'disable', keptUnits: 1 }
  }

  const isPlainStock =
    !!input.instanceManagementEnabled &&
    (input.stockOnlyMode ?? true) &&
    stockableAxes(input.variantAxes ?? []).length === 0
  if (!isPlainStock) {
    return null
  }

  // Same floor as the value the save sends.
  const keptUnits = Math.max(1, Number(input.stockQuantity) || 0)
  return keptUnits < bookableUnitCount(material)
    ? { kind: 'stock', keptUnits }
    : null
}

/**
 * Asks the owner to confirm a save that changes existing bookings: options
 * deactivated while still on pending requests, or fewer bookable units (unit
 * management turned off, stock lowered) while the units left out have
 * upcoming bookings that cannot move onto the units kept.
 */
export const useMaterialSaveImpactConfirm = (
  material: SaveImpactMaterial,
  getDeactivatedOptionIds: () => string[]
) => {
  const { t } = useTranslation()
  const [fetchOptionImpact] = useLazyQuery(
    OptionDeactivationPendingBookingsCountDocument
  )
  const [fetchUnitReductionImpact] = useLazyQuery(
    UnitReductionPendingBookingsCountDocument,
    { fetchPolicy: 'network-only' }
  )

  const [open, setOpenState] = useState(false)
  const [content, setContent] = useState<SaveImpactDialogContent>({
    title: '',
    description: '',
    confirmLabelKey: 'global:save',
    confirmColorPalette: 'blue',
  })
  const resolveRef = useRef<((confirmed: boolean) => void) | null>(null)

  const settle = useCallback((confirmed: boolean) => {
    resolveRef.current?.(confirmed)
    resolveRef.current = null
    setOpenState(false)
  }, [])

  const ask = useCallback((next: SaveImpactDialogContent) => {
    resolveRef.current?.(false)
    setContent(next)
    setOpenState(true)
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve
    })
  }, [])

  const confirmOptionDeactivation = async (): Promise<boolean> => {
    const deactivatedIds = getDeactivatedOptionIds()
    if (deactivatedIds.length === 0 || !material.id) {
      return true
    }

    let count: number | null = null
    try {
      const { data, error } = await fetchOptionImpact({
        variables: {
          material: material.id,
          materialOptionIds: deactivatedIds,
        },
      })
      if (error) {
        throw error
      }
      count = data?.pendingCountOptionDeactivationBookings?.count ?? 0
    } catch (err) {
      console.error(
        '[useMaterialSaveImpactConfirm] option deactivation impact check failed',
        err
      )
      toast.error(
        t('pooling.form.addons.deactivatePendingBookingsConfirm.queryError', {
          count: count !== null && count >= 1 ? count : 2,
        })
      )
      throw err
    }

    if (count === 0) {
      return true
    }

    return ask({
      title: t('pooling.form.addons.deactivatePendingBookingsConfirm.title', {
        count,
      }),
      description: t(
        'pooling.form.addons.deactivatePendingBookingsConfirm.description',
        { count }
      ),
      confirmLabelKey: 'global:save',
      confirmColorPalette: 'blue',
    })
  }

  const confirmUnitReduction = async (
    input: EditMaterialFormFormValues
  ): Promise<SaveImpactFlags | null> => {
    const reduction = pendingUnitReduction(material, input)
    if (!material.id || !reduction) {
      return NO_CANCELLATION
    }

    const { data, error } = await fetchUnitReductionImpact({
      variables: { material: material.id, keptUnits: reduction.keptUnits },
    })
    if (error) {
      console.error(
        '[useMaterialSaveImpactConfirm] unit reduction impact check failed',
        error
      )
      toast.error(t('pooling.form.options.unitReductionConfirm.queryError'))
      throw error
    }

    const impact = data?.pendingCountUnitReductionBookings
    const count = impact?.count ?? 0
    if (count === 0) {
      return NO_CANCELLATION
    }

    const keyPrefix = `pooling.form.options.unitReductionConfirm.${reduction.kind}`
    const reassignedCount = impact?.reassignedCount ?? 0
    const description = [
      t(`${keyPrefix}.description`, { count, stock: reduction.keptUnits }),
      reassignedCount > 0
        ? t('pooling.form.options.unitReductionConfirm.reassigned', {
            count: reassignedCount,
          })
        : null,
    ]
      .filter(Boolean)
      .join(' ')

    const confirmed = await ask({
      title: t(`${keyPrefix}.title`, { count }),
      description,
      confirmLabelKey: 'pooling.form.options.unitReductionConfirm.confirm',
      confirmColorPalette: 'red',
    })
    return confirmed ? { confirmBookingCancellations: true } : null
  }

  /** Resolves to null when the owner backs out of one of the dialogs. */
  const confirmSaveImpacts = async (
    input: EditMaterialFormFormValues
  ): Promise<SaveImpactFlags | null> =>
    (await confirmOptionDeactivation()) ? confirmUnitReduction(input) : null

  const dialog: SaveImpactDialogProps = {
    ...content,
    open,
    onConfirm: () => settle(true),
    setOpen: (next) => {
      if (!next) {
        settle(false)
      }
    },
  }

  return { confirmSaveImpacts, dialog }
}
