import type { snapshotsFromBookingOptionsConnection } from '@/domain/booking/bookingOptionSnapshots'
import type {
  AvailablePeriod,
  BookingConstraints,
  BookingOptionBreakdownLine,
  BookingPeriod,
} from '@/domain/booking/types'
import type { InitialBookingSelection } from '@/stores/booking/initialSelection'

export type DayShortcut = 'hour' | 'morning' | 'afternoon' | 'full'

export interface BookingFlowProps {
  /** Nos Communs (chantier 6) : un don ou une vente, sans tarif de prêt à montrer. */
  hidePrices?: boolean
  /** Material ID */
  materialId: string
  /** Community ID (optional) */
  communityId?: string
  /** Booked days (dates already reserved) */
  bookedDays?: Date[]
  /** Initial constraints from material */
  constraints?: BookingConstraints | null
  /** Available periods from material */
  availablePeriods?: AvailablePeriod[]
  /** Submit handler */
  onSubmit?: (bookingId: string) => void
  /** Custom fetch estimate function */
  fetchEstimate?: (params: {
    materialId: string
    communityId?: string
    startDate: string
    endDate: string
    startTime?: string
    endTime?: string
    quantity?: number
  }) => Promise<{
    id: string
    price: number
    priceInEuros: number
    periods: unknown[]
    constraints: unknown
    status: string
    bookingOptions?: Parameters<typeof snapshotsFromBookingOptionsConnection>[0]
  }>
  /** Total number of available instances for this material */
  availableInstanceCount?: number
  /** Whether instance management is enabled for this material */
  instanceManagementEnabled?: boolean
  /** The quantity comes from elsewhere (variant composition): hide the selector. */
  quantityLocked?: boolean
  /** Per-day availability map: key is "YYYY-MM-DD", value is { available, total } */
  dayAvailability?: Map<string, { available: number; total: number }>
  /** Per-hour availability map: key is "YYYY-MM-DD", inner key is hour (9–17), value is { available, total } */
  hourAvailability?: Map<
    string,
    Map<number, { available: number; total: number }>
  >
  /** Left column content right below the calendar, full width (e.g. the variant composer). */
  belowCalendar?: React.ReactNode
  /** Form slot to render in the left column (below calendar) */
  formSlot?: React.ReactNode
  /** Right column content above the price grid (e.g. booking type selector). */
  sidebarTopContent?: React.ReactNode
  /** Right column content above total price (e.g. add-ons / consumables). */
  sidebarBeforeSummary?: React.ReactNode
  /** When this value changes, the estimate is recomputed (e.g. material add-ons selection). */
  estimateDependencyKey?: string
  /** When set, overrides estimate periods for both calendar coloring and price breakdown (recurring mode). */
  overridePeriods?: BookingPeriod[]
  /** When set, overrides option breakdown lines in the price sidebar (recurring mode). */
  overrideOptionLines?: BookingOptionBreakdownLine[]
  /** Date keys ("YYYY-MM-DD") of recurring occurrences with unresolved conflicts (shown as orange warning cells). */
  conflictDateKeys?: Set<string>
  /** Date keys ("YYYY-MM-DD") of recurring occurrences that are available with no conflict (shown as green cells). */
  recurringOkDateKeys?: Set<string>
  /** Aggregated per-hour availability across all recurring slot dates (replaces single-date data for HourlyTimeline in recurring mode). */
  recurringHourAvailability?: Map<number, { available: number; total: number }>
  /** When true, hides the partial availability UI (red unit selector + warning alert). Use in recurring mode where conflicts are handled separately. */
  suppressPartialAvailabilityUi?: boolean
  /** 0 = Sunday-first, 1 = Monday-first (default). */
  weekStartsOn?: 0 | 1
  /** Start hour of the operating day (from material pricing). Defaults to 9. */
  operatingHoursStart?: number
  /** End hour of the operating day (from material pricing). Defaults to 18. */
  operatingHoursEnd?: number
  /** Minimum units a user must request per booking (from pricing). Drives the stepper min. */
  userMinQuantityLimit?: number | null
  /** Maximum total units a user may have concurrently reserved for this material (from pricing). Caps the stepper. */
  userMaxQuantityLimit?: number | null
  /** First selectable day (local YYYY-MM-DD) from the min advance-booking delay. Earlier days are disabled. */
  minSelectableDate?: string | null
  /** Last selectable day (local YYYY-MM-DD) from the max advance-booking delay. Later days are disabled. */
  maxSelectableDate?: string | null
  /**
   * Dates and quantity to open the calendar on (search deep link, COM-274). The quantity is
   * bounded here by the stock and the pricing limits; dates outside the booking rules are
   * still applied, so the estimate reports them as for a manual pick.
   */
  initialSelection?: Pick<
    InitialBookingSelection,
    'startDate' | 'endDate' | 'quantity'
  > | null
}
