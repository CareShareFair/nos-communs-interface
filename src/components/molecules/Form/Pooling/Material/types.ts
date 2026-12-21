import {
  BookingDocumentKind,
  BookingDocumentMode,
  CustomFieldsMaterialForm__MaterialFragment,
  ImagesMaterialForm__MaterialFragment,
  InformationMaterialForm__MaterialFragment,
  InstancesMaterialForm__MaterialFragment,
  MaterialConditionForm__MaterialFragment,
  RentalPeriodType,
  MaterialVariants__MaterialFragment,
  WeekendMode,
  WeekMode,
  WorkflowsMaterialForm__MaterialFragment,
} from '@/graphql/api/generated'

import type { CustomFieldValue } from './CustomFieldsMaterialForm/customFieldsUtils'
import type {
  UnitVariantTags,
  VariantAxisDraft,
} from './InstancesMaterialForm/variants/variantsFormUtils'
import type { VariantStockDraft } from './InstancesMaterialForm/variants/variantStockUtils'

export enum ChecklistType {
  Booking = 'Booking',
  Pickup = 'Pickup',
  Return = 'Return',
}

export enum ChecklistItemType {
  Checkbox = 'Checkbox',
  Text = 'Text',
  File = 'File',
}

export type ChecklistRequirementDraft = {
  id?: string
  label: string
  description?: string
  position: number
  checklistType: ChecklistType
  itemType: ChecklistItemType
  required: boolean
}

export type WorkflowsFormValues = {
  checklistRequirements: ChecklistRequirementDraft[]
}

export type EditMaterialFormFormValues = InformationFormValues &
  MaterialConditionsFormValues &
  MaterialPeriodConfigFormValues &
  WorkflowsFormValues & {
    id: string
    instancesDraft?: MaterialInstanceDraft[]
    /** Template catalog: highlighted in “add from templates” (admin / templates only). */
    featuredTemplate?: boolean
    customFields?: CustomFieldValue[]
    variantAxes?: VariantAxisDraft[]
    /** Stock mode with variants: quantity per combination key. */
    variantStock?: VariantStockDraft
  }

export type InformationFormValues = {
  name: string
  description?: string
  brand?: string
  model?: string
  reference?: string
  instanceManagementEnabled?: boolean
  /** When true = stock mode (single quantity field). When false = per-unit (instances table). */
  stockOnlyMode?: boolean
  /** Number of items in stock (used when stockOnlyMode is true). */
  stockQuantity?: number
  mainOwnership: string
  ownerships?: string[]
  /** MaterialCategory IRIs, order = selection order (first one becomes the primary category). */
  categories?: string[]
}

export type LocationFormValues = {
  streeAddress: string
  location: {
    latitude: string
    longitude: string
  }
}

export type IRI<
  ResourceName extends string,
  Id extends string | number,
> = `/${ResourceName}/${Id}`

// Helper function to construct material IRI from slug
export const createMaterialIRI = (slug: string): IRI<'materials', string> =>
  `/materials/${slug}` as const

export type CommunityPeriodConfig = {
  enabled: boolean
  periodType: RentalPeriodType
  priceInEuros?: number | null
  weekMode?: WeekMode | null
  weekendMode?: WeekendMode | null
}

// Type for circle-specific rental period configuration (from API)
export type CircleRentalPeriodField = {
  id?: string
  circle: string // IRI of the circle
  circleSlug?: string // slug for display
  circleName?: string // name for display
  periodType: RentalPeriodType
  priceInEuros?: number | null
  enabled: boolean
  minDuration?: number | null
  maxDuration?: number | null
}

export type MaterialConditionsFormValues = {
  price: number
  userLists: IRI<'user_lists', string>[]
  /** When true, borrowers must have a validated RC to book this material (API: requireValidInsurance). */
  requireValidInsurance: boolean
  /**
   * Nos Communs (chantier 5 du lot 1) : « en vitrine publique ». Publié, l'objet est vu de
   * tous, sans compte, dans sa version publique ; seuls ses membres peuvent l'emprunter.
   */
  showcase: boolean
  /** Nos Communs (chantier 6 du lot 1) : « share » (prêt), « gift » (don) ou « sale » (vente). */
  listingType: 'share' | 'gift' | 'sale'
  /** Nos Communs (chantier 6 du lot 1) : prix indicatif d'une vente, en centimes. */
  indicativePriceInCents: number | null
  /**
   * When set, overrides the main community network default for contract vs report (PV).
   * `null` means follow the network default (see BookingDocumentPolicy on the API).
   */
  bookingDocumentKindOverride: BookingDocumentKind | null
  /** Optional security deposit amount in cents (API field securityDepositInCents). */
  securityDepositInCents: number | null
  // Circle-specific rental period overrides
  circleRentalPeriods: CircleRentalPeriodField[]
}

export enum MaterialFormSteps {
  Informations = 'informations',
  Medias = 'medias',
  Options = 'options',
  Conditions = 'conditions',
  Workflows = 'workflows',
}

export type UpdateMaterialFormProps = {
  material: InformationMaterialForm__MaterialFragment &
    CustomFieldsMaterialForm__MaterialFragment &
    MaterialVariants__MaterialFragment &
    InstancesMaterialForm__MaterialFragment &
    ImagesMaterialForm__MaterialFragment &
    MaterialConditionForm__MaterialFragment &
    WorkflowsMaterialForm__MaterialFragment
  step: MaterialFormSteps
}

/** Ownership IRIs come from `MaterialConditionForm__Material` when the parent passes a full edit payload. */
export type InformationMaterialFormMaterialInput =
  InformationMaterialForm__MaterialFragment & {
    mainOwnership?: { ownerIRI?: string | null } | null
    ownerships?: Array<{ ownerIRI?: string | null } | null> | null
  }

export type InformationMaterialFormProps = {
  material?: InformationMaterialFormMaterialInput
  canChangeMainOwnership?: boolean
  /** Disable inside modals: the sticky offset is tuned for the page header */
  categoryColumnSticky?: boolean
  isScopeEligible?: boolean
  activeCircle?: {
    id: string
    name: string
    networks?: {
      edges?: Array<{
        node?: { subscription?: { plan?: { slug: string; name?: string } } }
      }>
    }
  } | null
}

export type ImageMaterialFormProps = {
  material?: ImagesMaterialForm__MaterialFragment
}

export type InstancesMaterialFormProps = {
  /** Images feed the per-value photos of the variant stock grid. */
  material?: InstancesMaterialForm__MaterialFragment &
    ImagesMaterialForm__MaterialFragment
}

export type MaterialInstanceDraft = {
  id?: string
  serialNumber?: string
  status?: MaterialInstanceStatus
  address?: string
  city?: string
  postalCode?: string
  country?: string
  countryCode?: string
  location?: string
  preciseLocation?: string
  latitude?: number | null
  longitude?: number | null
  bookingUsageCount?: number
  deletable?: boolean
  condition?: string
  lastTechnicalCheck?: string
  nextScheduledCheck?: string
  maintenanceNotes?: string
  /** Euros, as typed in the form ('' clears it). */
  purchasePrice?: string
  /** YYYY-MM-DD ('' clears it). */
  acquiredAt?: string
  /** Variant tags, axis name → value label (COM-247). */
  variantTags?: UnitVariantTags
}

export const MATERIAL_INSTANCE_STATUSES = [
  'active',
  'maintenance',
  'inactive',
] as const

export type MaterialInstanceStatus = (typeof MATERIAL_INSTANCE_STATUSES)[number]

export type MaterialConditionFormProps = {
  material?: MaterialConditionForm__MaterialFragment & {
    mainOwnershipCircle?: {
      bookingDocumentMode?: BookingDocumentMode | null
    } | null
  }
}

// Duration units for min/max duration (only simple calculable units)
export type DurationUnit = 'HOUR' | 'DAY' | 'MONTH' | 'YEAR'

export const DURATION_UNITS: DurationUnit[] = ['HOUR', 'DAY', 'MONTH', 'YEAR']

export type MaterialPeriodConfigFormValues = {
  defaultPeriodType?: string | null
  minDuration?: number | null
  minDurationUnit?: DurationUnit | null
  maxDuration?: number | null
  maxDurationUnit?: DurationUnit | null
  rentalPeriods: Array<{
    id?: string
    enabled: boolean
    periodType: RentalPeriodType
    priceInEuros?: number | null
    weekMode?: WeekMode | null
    weekendMode?: WeekendMode | null
  }>
}
