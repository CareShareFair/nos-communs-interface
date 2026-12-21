import type { MaterialOptionPricingType } from '@/graphql/api/generated'

export type DraftOptionKind = 'basic' | 'consumable' | 'accessory'

export type CreateWizardStep = 'pickKind' | 'details'

/** Local form state (not a GraphQL type). */
export type Draft = {
  optionKind: DraftOptionKind
  linkedMaterialId: string | null
  linkedMaterialLabel: string | null
  linkedMaterialInstanceManagementEnabled: boolean | null
  title: string
  description: string
  consumable: boolean
  pricingType: MaterialOptionPricingType
  flatFee: string
  percent: string
  maxQuantityPerBooking: string
  stockQuantity: string
  minQuantityPerBooking: string
  hasStockManagement: boolean
  refundableIfUnused: boolean
}

export type MaterialOptionsMaterialFormProps = {
  materialId: string
  materialSlug?: string | null
  /** Parent material edit form registers this so pending ON/OFF changes persist on global save only. */
  registerMaterialOptionsActivesFlush?: (fn: () => Promise<void>) => () => void
  /** Option IRIs being turned off vs server state (for pending-booking confirmation before save). */
  registerMaterialOptionsDeactivatedOptionIdsGetter?: (
    fn: () => string[]
  ) => () => void
  /** Disables option switches while the parent form is submitting. */
  isSubmitting?: boolean
}
