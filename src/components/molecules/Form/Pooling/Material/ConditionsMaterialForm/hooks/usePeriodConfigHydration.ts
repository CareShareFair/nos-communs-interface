import { useEffect, useRef } from 'react'
import { useFormContext } from 'react-hook-form'

import {
  EditMaterialFormFormValues,
  MaterialConditionFormProps,
} from '@/components/molecules/Form/Pooling/Material/types'
import {
  useGlobalPeriodConfig,
  usePeriodConfigActions,
} from '@/stores/pooling/periodConfigStore'

export interface UsePeriodConfigHydrationProps {
  material: MaterialConditionFormProps['material']
  /** Called once the store holds this material's pricing, to re-derive local UI state. */
  onHydrated?: () => void
}

/**
 * Bridges the material payload, the period-config store and the RHF form:
 * hydrates the store from the material, then mirrors the global simple price
 * back into the `price` form field so the submit payload stays consistent.
 */
export const usePeriodConfigHydration = ({
  material,
  onHydrated,
}: UsePeriodConfigHydrationProps) => {
  const { setValue } = useFormContext<EditMaterialFormFormValues>()
  const actions = usePeriodConfigActions()
  const { pricingMode, simplePrice } = useGlobalPeriodConfig()
  const previousMaterialIdRef = useRef<string | undefined>(undefined)

  // Sync store when this step mounts or when the edited material changes.
  // Never reset the shared store on unmount: other steps (e.g. instances/stock)
  // reuse the same Zustand state on submit; resetting there dropped community
  // pricings from the mutation payload and the API removed MaterialPricing rows.
  useEffect(() => {
    const materialId = material?.id

    if (material && materialId) {
      // The cleanup below clears the ref on every material change, so this only
      // guards a re-hydration of the same material, not a cross-material one.
      const materialChanged =
        previousMaterialIdRef.current !== undefined &&
        previousMaterialIdRef.current !== materialId

      if (materialChanged) {
        actions.reset()
      }

      actions.initializeFromMaterial({
        userPricingPeriods: material.userPricingPeriods,
        pricings: material.pricings,
      })

      onHydrated?.()
      previousMaterialIdRef.current = materialId
    }

    return () => {
      previousMaterialIdRef.current = undefined
    }
  }, [material?.id])

  useEffect(() => {
    if (pricingMode === 'simple') {
      setValue('price', simplePrice)
    }
  }, [simplePrice, pricingMode])
}
