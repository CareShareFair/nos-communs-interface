export interface ConflictResolution {
  startTime?: string
  endTime?: string
  quantity?: number
  skip?: boolean
}

export type ConflictResolutions = Record<string, ConflictResolution>

export type OccurrenceStatus =
  | 'ok'
  | 'partial'
  | 'blocked'
  | 'resolved'
  | 'skipped'

export interface OccurrenceState {
  dateKey: string
  startDate: string
  endDate: string
  effectiveQuantity: number
  resolvedQuantity: number
  status: OccurrenceStatus
  isConflict: boolean
  resolution: ConflictResolution | undefined
}
