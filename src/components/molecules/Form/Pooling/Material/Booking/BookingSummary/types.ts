import { Dispatch, SetStateAction } from 'react'

import { RecurrenceConfig } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/RecurrenceFields'
import type { BorrowerSelection } from '@/components/molecules/Form/Pooling/Material/Booking/BorrowerPicker'
import {
  BookingSummary__MaterialBookingFragment,
  User,
} from '@/graphql/api/generated'
import { ButtonState } from '@/types'

export type Props = {
  isOwner?: boolean
  borrower?: BorrowerSelection
  onBorrowerChange?: (b: BorrowerSelection) => void

  booking: BookingSummary__MaterialBookingFragment
  material: {
    id: string
    mainOwner?: Pick<User, 'firstname'>
    mainOwnership?: {
      ownerIRI: string
    }
    pricings?: {
      edges?: Array<{
        node?: {
          circle?: { id: string } | null
        } | null
      } | null> | null
    } | null
  }
  setButtonState: Dispatch<SetStateAction<ButtonState | null>>
  buttonState: ButtonState | null
  setStep: Dispatch<SetStateAction<'initial' | 'choosePeriod' | 'pending'>>
  isRecurring?: boolean
  recurrenceConfig?: RecurrenceConfig
  recurringSlots?: Array<{
    startDate: string
    endDate: string
    available: boolean
    skipped?: boolean
    overrideStartTime?: string | null
    overrideEndTime?: string | null
    overrideQuantity?: number | null
  }>
  startTime?: string | null
  endTime?: string | null
  onApply?: (data: {
    id: string
    message: string
    /** A private note, when someone managing the material books it directly. */
    ownerNote?: string | null
  }) => void
  submitDisabled?: boolean
  submitDisabledReason?: string
}
