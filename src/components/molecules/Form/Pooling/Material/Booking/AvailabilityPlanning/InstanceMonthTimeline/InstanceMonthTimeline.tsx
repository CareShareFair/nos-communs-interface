import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  Flex,
  Grid,
  GridItem,
  HStack,
  IconButton,
  Input,
  NativeSelectField,
  NativeSelectRoot,
  Spinner,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import {
  type CSSProperties,
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuChevronUp,
  LuInfo,
} from 'react-icons/lu'
import ReactMarkdown from 'react-markdown'
import { toast } from 'react-toastify'
import rehypeRaw from 'rehype-raw'

import { DangerButton } from '@/components/atoms/Button'
import { SmartCalendar } from '@/components/molecules/Booking/SmartCalendar'
import { Legend } from '@/components/molecules/Booking/SmartCalendar/Legend'
import { BookingCard } from '@/components/molecules/Cards/BookingCard/BookingCard'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import {
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { AvailablePeriod } from '@/domain/booking/types'
import {
  type BookingTable__MaterialBookingFragment,
  ChangeDateDocument,
  CommentMaterialBookingDocument,
  DeleteMaterialBookingDocument,
  MaterialInstancesTimelinePageDocument,
  UnavailableMaterialBookingDocument,
  UpdateInstancesMaterialBookingDocument,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import {
  buildOwnerUnavailabilityBlockRect,
  buildTimelineSegmentsForMonth,
  getLocalTodayDayKey,
  getSegmentForCell,
  type GridRect,
  isGridRectangleAllFree,
  isInstanceEligibleForOwnerUnavailableDialog,
  isInstanceFreeInRange,
  isRectValidForOwnerEdit,
  minEditableDayIndexInMonth,
  monthDayKeys,
  normalizeGridRectIndices,
  parseLocalDay,
  type TimelineBookingInput,
  type TimelineSegment,
} from '../instanceTimelineProjection'

const INSTANCE_PAGE_SIZE_OPTIONS = [12, 24, 36, 48] as const
type InstancePageSizeOption = (typeof INSTANCE_PAGE_SIZE_OPTIONS)[number]
const DEFAULT_INSTANCE_PAGE_SIZE: InstancePageSizeOption = 24
const EDGE_MARGIN = 0.22
/** Past this pointer delta (px), a center click on owner unavailability starts moving the block. */
const OWNER_INTERIOR_DRAG_THRESHOLD_PX = 6

function normalizeDayKeyInput(s: string): string {
  return (s.split('T')[0] ?? '').trim()
}

/** Fixed top-left coordinates for a cursor-following preview card, clamped to the viewport. */
function clampFleetTimelinePreviewTopLeft(
  cursorX: number,
  cursorY: number,
  cardW: number,
  cardH: number
): { left: number; top: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const margin = 10
  const ox = 14
  const oy = 14
  const w = Math.max(cardW, 1)
  const h = Math.max(cardH, 1)
  let left = cursorX + ox
  let top = cursorY + oy
  if (left + w > vw - margin) left = cursorX - w - ox
  if (top + h > vh - margin) top = cursorY - h - oy
  left = Math.max(margin, Math.min(left, vw - w - margin))
  top = Math.max(margin, Math.min(top, vh - h - margin))
  return { left, top }
}

/** Clips the rectangle to day columns from minDayIndex onward (past days excluded). */
function clampGridRectToEditableDays(
  rect: GridRect,
  minDayIndex: number,
  maxDayIndex: number
): GridRect | null {
  if (minDayIndex > maxDayIndex) return null
  const dayMin = Math.max(rect.dayMin, minDayIndex)
  const dayMax = Math.min(Math.max(rect.dayMax, dayMin), maxDayIndex)
  if (dayMin > dayMax) return null
  return { ...rect, dayMin, dayMax }
}

function isOwnerUnavailableSegmentLeftEdge(
  instanceId: string,
  dayIndex: number,
  dayKeys: string[],
  segments: TimelineSegment[],
  seg: TimelineSegment | undefined
): boolean {
  if (!seg || seg.kind !== 'owner_unavailable') return false
  if (dayIndex === 0) return true
  const prevKey = dayKeys[dayIndex - 1]
  const prev = getSegmentForCell(instanceId, prevKey, segments)
  return !(
    prev?.kind === 'owner_unavailable' &&
    prev.bookingId === seg.bookingId &&
    prev.periodId === seg.periodId
  )
}

const UNAVAILABLE_STRIPE_LIGHT =
  'repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(239, 68, 68, 0.35) 2px, rgba(239, 68, 68, 0.35) 4px)'
const UNAVAILABLE_STRIPE_DARK =
  'repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(239, 68, 68, 0.4) 2px, rgba(239, 68, 68, 0.4) 4px)'

const OWNER_UNAVAIL_OUTLINE_W = '2px'
const OWNER_UNAVAIL_INNER_W = '1px'

/** Stronger border on the block perimeter; thin on internal shared edges to avoid double lines. */
function ownerUnavailableOutlineBorderProps(
  instanceId: string,
  rowIndex: number,
  dayIndex: number,
  seg: TimelineSegment,
  dayKeys: string[],
  segments: TimelineSegment[],
  instanceRowIds: string[]
) {
  const nDays = dayKeys.length
  const nRows = instanceRowIds.length
  const dayKey = dayKeys[dayIndex]!

  const same = (other: TimelineSegment | undefined) =>
    other?.kind === 'owner_unavailable' &&
    other.bookingId === seg.bookingId &&
    other.periodId === seg.periodId

  const prevDaySeg =
    dayIndex > 0
      ? getSegmentForCell(instanceId, dayKeys[dayIndex - 1]!, segments)
      : undefined
  const nextDaySeg =
    dayIndex < nDays - 1
      ? getSegmentForCell(instanceId, dayKeys[dayIndex + 1]!, segments)
      : undefined
  const prevRowSeg =
    rowIndex > 0
      ? getSegmentForCell(instanceRowIds[rowIndex - 1]!, dayKey, segments)
      : undefined
  const nextRowSeg =
    rowIndex < nRows - 1
      ? getSegmentForCell(instanceRowIds[rowIndex + 1]!, dayKey, segments)
      : undefined

  const topOut = rowIndex === 0 || !same(prevRowSeg)
  const bottomOut = rowIndex === nRows - 1 || !same(nextRowSeg)
  const startOut = dayIndex === 0 || !same(prevDaySeg)
  const endOut = dayIndex === nDays - 1 || !same(nextDaySeg)

  const outlineLight = 'red.600'
  const outlineDark = 'red.400'
  const innerLight = 'red.300'
  const innerDark = 'red.500'

  return {
    borderTopWidth: topOut ? OWNER_UNAVAIL_OUTLINE_W : '0',
    borderBottomWidth: bottomOut
      ? OWNER_UNAVAIL_OUTLINE_W
      : OWNER_UNAVAIL_INNER_W,
    borderStartWidth: startOut ? OWNER_UNAVAIL_OUTLINE_W : '0',
    borderEndWidth: endOut ? OWNER_UNAVAIL_OUTLINE_W : OWNER_UNAVAIL_INNER_W,
    borderTopColor: topOut ? outlineLight : 'transparent',
    borderBottomColor: bottomOut ? outlineLight : innerLight,
    borderStartColor: startOut ? outlineLight : 'transparent',
    borderEndColor: endOut ? outlineLight : innerLight,
    _dark: {
      borderTopColor: topOut ? outlineDark : 'transparent',
      borderBottomColor: bottomOut ? outlineDark : innerDark,
      borderStartColor: startOut ? outlineDark : 'transparent',
      borderEndColor: endOut ? outlineDark : innerDark,
    },
  }
}

export type InstanceMonthTimelineProps = {
  materialId: string
  bookings: TimelineBookingInput[]
  currentUserId?: string
  onUnavailableCreated: () => void
  calendarMaterial?: { userPricingPeriods?: unknown } | null
  /** Full booking nodes for the reservation hover `BookingCard` preview (optional). */
  bookingCardBookings?: BookingTable__MaterialBookingFragment[] | null
  /** When true, row labels use 1-based indices (query order) instead of serial numbers. */
  stockOnlyMode?: boolean
}

function fleetTimelineInstanceRowLabel(
  stockOnlyMode: boolean,
  globalOneBasedIndex: number,
  serialNumber: string | null | undefined,
  instanceId: string,
  t: (key: string, options?: Record<string, string>) => string
): string {
  if (stockOnlyMode) return `#${globalOneBasedIndex}`
  const sn = serialNumber?.trim()
  if (sn) return sn
  return t('pooling.fleetTimeline.instanceFallback', {
    id: instanceId.split('/').pop() ?? instanceId,
  })
}

type DragCorner = { row: number; day: number }

type ResizeEdge = 'nw' | 'n' | 'ne' | 'w' | 'e' | 'sw' | 's' | 'se'

type ActivePointerDrag =
  | { kind: 'marquee'; anchor: DragCorner; pointerId: number }
  | {
      kind: 'pending_owner'
      pointerId: number
      startClientX: number
      startClientY: number
      bookingId: string
      periodId: string
      effectiveBlock: GridRect
      rowIndex: number
      dayIndex: number
    }
  | {
      kind: 'move'
      snapshot: GridRect
      grabOffR: number
      grabOffD: number
      pointerId: number
      bookingId: string
      periodId: string
    }
  | {
      kind: 'resize'
      snapshot: GridRect
      handle: ResizeEdge
      pointerId: number
      bookingId: string
      periodId: string
    }

function cellInSelection(row: number, day: number, sel: GridRect): boolean {
  return (
    row >= sel.rowMin &&
    row <= sel.rowMax &&
    day >= sel.dayMin &&
    day <= sel.dayMax
  )
}

function isInteriorCell(row: number, day: number, sel: GridRect): boolean {
  return (
    row > sel.rowMin && row < sel.rowMax && day > sel.dayMin && day < sel.dayMax
  )
}

function classifyResizeEdge(
  row: number,
  day: number,
  sel: GridRect,
  rx: number,
  ry: number,
  margin: number
): ResizeEdge | 'move' {
  if (isInteriorCell(row, day, sel)) {
    return 'move'
  }
  const onN = row === sel.rowMin && ry < margin
  const onS = row === sel.rowMax && ry > 1 - margin
  const onW = day === sel.dayMin && rx < margin
  const onE = day === sel.dayMax && rx > 1 - margin
  if (onN && onW) return 'nw'
  if (onN && onE) return 'ne'
  if (onS && onW) return 'sw'
  if (onS && onE) return 'se'
  if (onN) return 'n'
  if (onS) return 's'
  if (onW) return 'w'
  if (onE) return 'e'
  return 'move'
}

function cursorForEdge(zone: ResizeEdge | 'move'): string {
  switch (zone) {
    case 'nw':
    case 'se':
      return 'nwse-resize'
    case 'ne':
    case 'sw':
      return 'nesw-resize'
    case 'n':
    case 's':
      return 'ns-resize'
    case 'w':
    case 'e':
      return 'ew-resize'
    case 'move':
      return 'grab'
    default:
      return 'default'
  }
}

function findCellUnderPoint(
  root: HTMLElement | null,
  clientX: number,
  clientY: number
): DragCorner | null {
  if (!root) return null
  const stack = document.elementsFromPoint(clientX, clientY)
  for (const el of stack) {
    if (!root.contains(el as Node)) continue
    if (!(el instanceof HTMLElement)) continue
    const cell = el.closest('[data-timeline-cell]')
    if (!cell) continue
    const row = cell.getAttribute('data-row')
    const day = cell.getAttribute('data-day')
    if (row != null && day != null) {
      return { row: Number(row), day: Number(day) }
    }
  }
  return null
}

function computeResizeRect(
  handle: ResizeEdge,
  snap: GridRect,
  cell: DragCorner,
  nRows: number,
  nDays: number
): GridRect | null {
  let { rowMin, rowMax, dayMin, dayMax } = snap
  const cr = Math.max(0, Math.min(cell.row, nRows - 1))
  const cd = Math.max(0, Math.min(cell.day, nDays - 1))
  switch (handle) {
    case 'nw':
      rowMin = Math.min(cr, snap.rowMax)
      dayMin = Math.min(cd, snap.dayMax)
      break
    case 'n':
      rowMin = Math.min(cr, snap.rowMax)
      break
    case 'ne':
      rowMin = Math.min(cr, snap.rowMax)
      dayMax = Math.max(cd, snap.dayMin)
      break
    case 'e':
      dayMax = Math.max(cd, snap.dayMin)
      break
    case 'se':
      rowMax = Math.max(cr, snap.rowMin)
      dayMax = Math.max(cd, snap.dayMin)
      break
    case 's':
      rowMax = Math.max(cr, snap.rowMin)
      break
    case 'sw':
      rowMax = Math.max(cr, snap.rowMin)
      dayMin = Math.min(cd, snap.dayMax)
      break
    case 'w':
      dayMin = Math.min(cd, snap.dayMax)
      break
    default:
      break
  }
  return normalizeGridRectIndices(
    rowMin,
    rowMax,
    dayMin,
    dayMax,
    nRows - 1,
    nDays - 1
  )
}

function computeMoveRect(
  snap: GridRect,
  cell: DragCorner,
  grabOffR: number,
  grabOffD: number,
  nRows: number,
  nDays: number
): GridRect | null {
  const h = snap.rowMax - snap.rowMin + 1
  const w = snap.dayMax - snap.dayMin + 1
  let rowMin = cell.row - grabOffR
  let dayMin = cell.day - grabOffD
  rowMin = Math.max(0, Math.min(rowMin, nRows - h))
  dayMin = Math.max(0, Math.min(dayMin, nDays - w))
  return normalizeGridRectIndices(
    rowMin,
    rowMin + h - 1,
    dayMin,
    dayMin + w - 1,
    nRows - 1,
    nDays - 1
  )
}

function FleetTimelineTableSkeleton({
  dayKeys,
  skeletonRowCount,
}: {
  dayKeys: readonly string[]
  skeletonRowCount: number
}) {
  const n = dayKeys.length
  const templateColumns = `minmax(140px,160px) repeat(${n}, minmax(28px,1fr))`
  const minW = `${160 + n * 32}px`

  return (
    <Box
      overflowX="auto"
      w="full"
      borderWidth="1px"
      borderRadius="md"
      aria-busy
    >
      <Grid templateColumns={templateColumns} gap={0} minW={minW}>
        <GridItem
          position="sticky"
          left={0}
          bg="bg.subtle"
          zIndex={3}
          borderBottomWidth="1px"
          borderEndWidth="1px"
          p={2}
        >
          <Skeleton h="18px" w="55%" borderRadius="sm" />
        </GridItem>
        <GridItem
          colSpan={n}
          borderBottomWidth="1px"
          bg="bg.subtle"
          minW={0}
          py={2}
          px={2}
        >
          <Flex align="center" justify="center" gap={3} w="full">
            <Skeleton boxSize="32px" borderRadius="md" flexShrink={0} />
            <Skeleton h="22px" w="min(140px, 40%)" borderRadius="sm" />
            <Skeleton boxSize="32px" borderRadius="md" flexShrink={0} />
          </Flex>
        </GridItem>
        <GridItem
          position="sticky"
          left={0}
          bg="bg.subtle"
          zIndex={2}
          borderBottomWidth="1px"
          borderEndWidth="1px"
          p={2}
        >
          <Skeleton h="14px" w="45%" borderRadius="sm" />
        </GridItem>
        {dayKeys.map((key) => (
          <GridItem
            key={key}
            borderBottomWidth="1px"
            borderEndWidth="1px"
            py={1}
            px={0.5}
            minW={0}
            textAlign="center"
            bg="bg.subtle"
          >
            <Skeleton h="10px" w="70%" mx="auto" borderRadius="sm" mb={0.5} />
            <Skeleton h="14px" w="50%" mx="auto" borderRadius="sm" />
          </GridItem>
        ))}
        {Array.from({ length: skeletonRowCount }).map((_, rowIndex) => (
          <Fragment key={`sk-row-${rowIndex}`}>
            <GridItem
              position="sticky"
              left={0}
              zIndex={1}
              bg="bg"
              borderBottomWidth="1px"
              borderEndWidth="1px"
              p={2}
            >
              <Skeleton h="14px" w="88%" borderRadius="sm" />
            </GridItem>
            {dayKeys.map((key) => (
              <GridItem
                key={`sk-${rowIndex}-${key}`}
                borderBottomWidth="1px"
                borderEndWidth="1px"
                minH="36px"
                p={0.5}
                bg="bg"
              >
                <Skeleton h="full" minH="28px" w="full" borderRadius="sm" />
              </GridItem>
            ))}
          </Fragment>
        ))}
        <GridItem
          position="sticky"
          left={0}
          bg="bg.subtle"
          zIndex={3}
          borderTopWidth="1px"
          borderEndWidth="1px"
          p={2}
        >
          <Skeleton h="14px" w="72%" borderRadius="sm" />
        </GridItem>
        <GridItem
          colSpan={3}
          borderTopWidth="1px"
          borderEndWidth="1px"
          bg="bg.subtle"
          minW={0}
          py={2}
          px={2}
        >
          <Flex align="center" justify="center" gap={2} w="full">
            <Skeleton boxSize="32px" borderRadius="md" />
            <Skeleton boxSize="32px" borderRadius="md" />
          </Flex>
        </GridItem>
        <GridItem
          colSpan={n - 3}
          borderTopWidth="1px"
          borderEndWidth="1px"
          bg="bg.subtle"
          minW={0}
          py={2}
          px={2}
        >
          <Flex align="center" justify="flex-end" gap={2} w="full">
            <Skeleton h="20px" w="72px" borderRadius="sm" />
            <Skeleton h="32px" w="88px" borderRadius="md" />
          </Flex>
        </GridItem>
      </Grid>
    </Box>
  )
}

export const InstanceMonthTimeline = ({
  materialId,
  bookings,
  currentUserId,
  onUnavailableCreated,
  calendarMaterial,
  bookingCardBookings,
  stockOnlyMode = false,
}: InstanceMonthTimelineProps) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { generateContextualPath } = useContextualPath()
  const unavailablePreviewCardBg = useColorModeValue('gray.100', 'gray.800')
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const year = monthCursor.getFullYear()
  const monthIndex = monthCursor.getMonth()

  const [afterCursor, setAfterCursor] = useState<string | undefined>(undefined)
  const [cursorStack, setCursorStack] = useState<(string | undefined)[]>([
    undefined,
  ])
  const [instancePageSize, setInstancePageSize] =
    useState<InstancePageSizeOption>(DEFAULT_INSTANCE_PAGE_SIZE)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [instanceSearchQuery, setInstanceSearchQuery] = useState('')
  const [debouncedSerialSearch, setDebouncedSerialSearch] = useState('')
  const [dialogInstanceAfterCursor, setDialogInstanceAfterCursor] = useState<
    string | undefined
  >(undefined)
  const [dialogInstanceCursorStack, setDialogInstanceCursorStack] = useState<
    (string | undefined)[]
  >([undefined])

  const { data, loading, error } = useQuery(
    MaterialInstancesTimelinePageDocument,
    {
      variables: {
        id: materialId,
        first: instancePageSize,
        after: afterCursor,
      },
      skip: !materialId,
      fetchPolicy: 'cache-and-network',
    }
  )

  const {
    data: dialogInstancesData,
    loading: dialogInstancesLoading,
    error: dialogInstancesError,
  } = useQuery(MaterialInstancesTimelinePageDocument, {
    variables: {
      id: materialId,
      first: instancePageSize,
      after: dialogInstanceAfterCursor,
      serialNumber: debouncedSerialSearch || undefined,
    },
    skip: !materialId || !dialogOpen,
    fetchPolicy: 'cache-and-network',
  })

  useEffect(() => {
    setAfterCursor(undefined)
    setCursorStack([undefined])
    setDialogInstanceAfterCursor(undefined)
    setDialogInstanceCursorStack([undefined])
  }, [instancePageSize])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSerialSearch(instanceSearchQuery.trim())
    }, 320)
    return () => window.clearTimeout(t)
  }, [instanceSearchQuery])

  useEffect(() => {
    if (!dialogOpen) return
    setDialogInstanceAfterCursor(undefined)
    setDialogInstanceCursorStack([undefined])
  }, [dialogOpen, debouncedSerialSearch])

  const instancesConn = data?.material?.instances
  const dialogInstancesConn = dialogInstancesData?.material?.instances
  const instanceRows = useMemo(
    () =>
      instancesConn?.edges
        ?.map((e) => e?.node)
        .filter((n): n is NonNullable<typeof n> => Boolean(n)) ?? [],
    [instancesConn?.edges]
  )
  const timelineInstanceRowIds = useMemo(
    () => instanceRows.map((r) => r.id),
    [instanceRows]
  )
  const dialogInstanceRows = useMemo(
    () =>
      dialogInstancesConn?.edges
        ?.map((e) => e?.node)
        .filter((n): n is NonNullable<typeof n> => Boolean(n)) ?? [],
    [dialogInstancesConn?.edges]
  )
  const totalCount = instancesConn?.totalCount ?? 0
  const hasNextPage = instancesConn?.pageInfo?.hasNextPage ?? false
  const hasPrevPage = cursorStack.length > 1

  const dayKeys = useMemo(
    () => monthDayKeys(year, monthIndex),
    [year, monthIndex]
  )

  const minDayIdx = useMemo(
    () => minEditableDayIndexInMonth(dayKeys),
    [dayKeys]
  )
  const hasEditableDayColumn = minDayIdx < dayKeys.length

  const segments: TimelineSegment[] = useMemo(
    () =>
      buildTimelineSegmentsForMonth(bookings, year, monthIndex, currentUserId),
    [bookings, year, monthIndex, currentUserId]
  )

  const bookingCardById = useMemo(() => {
    const m = new Map<string, BookingTable__MaterialBookingFragment>()
    for (const b of bookingCardBookings ?? []) {
      if (b?.id) m.set(b.id, b)
    }
    return m
  }, [bookingCardBookings])

  const bookingCommentById = useMemo(() => {
    const m = new Map<string, string>()
    for (const b of bookings) {
      const c = b.comment?.trim()
      if (c) m.set(b.id, c)
    }
    return m
  }, [bookings])

  const gridWrapperRef = useRef<HTMLDivElement | null>(null)
  const fleetTimelineCursorRef = useRef({ x: 0, y: 0 })
  const reservationPreviewLayerRef = useRef<HTMLDivElement | null>(null)
  const reservationPreviewRafRef = useRef(0)
  const ownerUnavailablePreviewLayerRef = useRef<HTMLDivElement | null>(null)
  const ownerUnavailablePreviewRafRef = useRef(0)
  const instanceRowsRef = useRef(instanceRows)
  const dayKeysRef = useRef(dayKeys)
  const segmentsRef = useRef(segments)
  const bookingsRef = useRef(bookings)
  instanceRowsRef.current = instanceRows
  dayKeysRef.current = dayKeys
  segmentsRef.current = segments
  bookingsRef.current = bookings

  const minDayIdxRef = useRef(minDayIdx)
  minDayIdxRef.current = minDayIdx
  const hasEditableDayColumnRef = useRef(hasEditableDayColumn)
  hasEditableDayColumnRef.current = hasEditableDayColumn

  const [editContext, setEditContext] = useState<{
    bookingId: string
    periodId: string
  } | null>(null)
  const [isMarqueeSelecting, setIsMarqueeSelecting] = useState(false)
  const [livePreview, setLivePreview] = useState<GridRect | null>(null)
  const livePreviewSyncRef = useRef<GridRect | null>(null)
  const activeDragRef = useRef<ActivePointerDrag | null>(null)

  const [pointerHud, setPointerHud] = useState<{ x: number; y: number } | null>(
    null
  )
  const [hoverCell, setHoverCell] = useState<DragCorner | null>(null)
  const hudThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [dialogEditingBookingId, setDialogEditingBookingId] = useState<
    string | null
  >(null)
  const [dialogEditingPeriodId, setDialogEditingPeriodId] = useState<
    string | null
  >(null)
  const [dialogComment, setDialogComment] = useState('')
  const [startDateStr, setStartDateStr] = useState('')
  const [endDateStr, setEndDateStr] = useState('')
  const [selectedInstanceIds, setSelectedInstanceIds] = useState<Set<string>>(
    () => new Set()
  )

  const [unavailableMutation, { loading: saving }] = useMutation(
    UnavailableMaterialBookingDocument
  )
  const [changeDateMutation, { loading: changingDates }] =
    useMutation(ChangeDateDocument)
  const [updateInstancesMutation, { loading: updatingInstances }] = useMutation(
    UpdateInstancesMaterialBookingDocument
  )
  const [commentMutation, { loading: savingComment }] = useMutation(
    CommentMaterialBookingDocument
  )
  const [deleteMutation, { loading: deleting }] = useMutation(
    DeleteMaterialBookingDocument
  )

  const ownerEditSaving =
    changingDates || updatingInstances || savingComment || deleting

  useEffect(() => {
    setEditContext(null)
    setIsMarqueeSelecting(false)
    setLivePreview(null)
    livePreviewSyncRef.current = null
    activeDragRef.current = null
    setDialogOpen(false)
    setStartDateStr('')
    setEndDateStr('')
    setSelectedInstanceIds(new Set())
    setDialogEditingBookingId(null)
    setDialogEditingPeriodId(null)
    setDialogComment('')
    setInstanceSearchQuery('')
    setDebouncedSerialSearch('')
    setDialogInstanceAfterCursor(undefined)
    setDialogInstanceCursorStack([undefined])
  }, [year, monthIndex, afterCursor])

  const resetDialogForm = useCallback(() => {
    setStartDateStr('')
    setEndDateStr('')
    setSelectedInstanceIds(new Set())
    setDialogEditingBookingId(null)
    setDialogEditingPeriodId(null)
    setDialogComment('')
    setInstanceSearchQuery('')
    setDebouncedSerialSearch('')
    setDialogInstanceAfterCursor(undefined)
    setDialogInstanceCursorStack([undefined])
  }, [])

  const applyMarqueeSelection = useCallback((rect: GridRect) => {
    const rows = instanceRowsRef.current
    const keys = dayKeysRef.current
    const segs = segmentsRef.current
    if (!isGridRectangleAllFree(rect, rows, keys, segs)) {
      return false
    }
    const startKey = keys[rect.dayMin]
    const endKey = keys[rect.dayMax]
    const ids = rows
      .slice(rect.rowMin, rect.rowMax + 1)
      .map((r) => r.id)
      .filter(Boolean)
    setDialogEditingBookingId(null)
    setDialogEditingPeriodId(null)
    setDialogComment('')
    setInstanceSearchQuery('')
    setDebouncedSerialSearch('')
    setStartDateStr(startKey)
    setEndDateStr(endKey)
    setSelectedInstanceIds(new Set(ids))
    setDialogOpen(true)
    return true
  }, [])

  const commitOwnerBlockEdit = useCallback(
    async (
      preview: GridRect | null,
      snap: GridRect,
      bookingId: string,
      periodId: string
    ) => {
      const rows = instanceRowsRef.current
      const keys = dayKeysRef.current
      const segs = segmentsRef.current
      const books = bookingsRef.current

      const rawRect = preview ?? snap
      const maxD = keys.length - 1
      const minD = minEditableDayIndexInMonth(keys)
      const rect = clampGridRectToEditableDays(rawRect, minD, maxD)
      if (!rect) {
        toast.error(t('pooling.fleetTimeline.drag.invalidOwnerEdit'))
        return
      }
      if (
        !isRectValidForOwnerEdit(rect, bookingId, periodId, rows, keys, segs)
      ) {
        toast.error(t('pooling.fleetTimeline.drag.invalidOwnerEdit'))
        return
      }

      const newStart = keys[rect.dayMin]
      const newEnd = keys[rect.dayMax]
      const newInstanceIds = rows
        .slice(rect.rowMin, rect.rowMax + 1)
        .map((r) => r.id)
        .filter(Boolean)

      if (newInstanceIds.length === 0) {
        toast.error(t('pooling.fleetTimeline.drag.invalidOwnerEdit'))
        return
      }

      const booking = books.find((b) => b.id === bookingId)
      const period = booking?.periods?.find((p) => p.id === periodId)
      if (!booking || !period) {
        toast.error(t('pooling.fleetTimeline.dialog.error'))
        return
      }

      const oldStart = period.startDate.split('T')[0]
      const oldEnd = period.endDate.split('T')[0]
      const oldIds = new Set(
        booking.instances?.edges
          ?.map((e) => e?.node?.id)
          .filter((id): id is string => Boolean(id)) ?? []
      )
      const newIdsSet = new Set(newInstanceIds)

      const datesChanged = oldStart !== newStart || oldEnd !== newEnd
      const instancesChanged =
        oldIds.size !== newIdsSet.size ||
        ![...oldIds].every((id) => newIdsSet.has(id))

      if (!datesChanged && !instancesChanged) {
        return
      }

      try {
        if (datesChanged) {
          const r = await changeDateMutation({
            variables: { id: bookingId, startDate: newStart, endDate: newEnd },
          })
          if (CombinedGraphQLErrors.is(r.error)) {
            throw new Error(r.error.errors[0]?.message ?? '')
          }
        }
        if (instancesChanged) {
          const r = await updateInstancesMutation({
            variables: {
              input: { id: bookingId, instanceIds: newInstanceIds },
            },
          })
          if (CombinedGraphQLErrors.is(r.error)) {
            throw new Error(r.error.errors[0]?.message ?? '')
          }
        }
        toast.success(t('pooling.fleetTimeline.dialog.successUpdate'))
        onUnavailableCreated()
      } catch (e) {
        const msg =
          e instanceof Error
            ? e.message
            : t('pooling.fleetTimeline.dialog.error')
        toast.error(msg)
      }
    },
    [changeDateMutation, onUnavailableCreated, t, updateInstancesMutation]
  )

  const availablePeriods = useMemo((): AvailablePeriod[] => {
    let periods: Array<{
      periodType?: string
      priceInCents?: number | null
      priceInEuros?: number | null
      enabled?: boolean
      isCircleSpecific?: boolean
      circle?: { id: string; name: string } | null
    }> = []
    const raw = calendarMaterial?.userPricingPeriods
    if (raw) {
      if (typeof raw === 'string') {
        try {
          periods = JSON.parse(raw)
        } catch {
          periods = []
        }
      } else if (Array.isArray(raw)) {
        periods = raw
      }
    }
    return periods.map((p) => ({
      periodType: p?.periodType?.toLowerCase() || 'day',
      priceInCents: p?.priceInCents ?? null,
      priceInEuros: p?.priceInEuros ?? null,
      enabled: p?.enabled || false,
      isCircleSpecific: p?.isCircleSpecific || false,
      circle: p?.circle || null,
    }))
  }, [calendarMaterial?.userPricingPeriods])

  const periodTypesForLegend = useMemo(
    () => [
      ...new Set(
        availablePeriods.filter((p) => p.enabled).map((p) => p.periodType)
      ),
    ],
    [availablePeriods]
  )

  useEffect(() => {
    if (!pointerHud || !gridWrapperRef.current) {
      setHoverCell(null)
      return
    }
    setHoverCell(
      findCellUnderPoint(gridWrapperRef.current, pointerHud.x, pointerHud.y)
    )
  }, [pointerHud])

  const onPointerMoveWindow = useCallback((e: PointerEvent) => {
    const active = activeDragRef.current
    if (!active) return

    const rows = instanceRowsRef.current
    const keys = dayKeysRef.current
    const nRows = rows.length
    const nDays = keys.length
    const minD = minDayIdxRef.current
    const maxD = nDays - 1
    if (minD > maxD) return

    const cellRaw = findCellUnderPoint(
      gridWrapperRef.current,
      e.clientX,
      e.clientY
    )
    const cell = cellRaw
      ? { ...cellRaw, day: Math.max(cellRaw.day, minD) }
      : null

    if (active.kind === 'marquee') {
      if (!cell) return
      const rect = normalizeGridRectIndices(
        active.anchor.row,
        cell.row,
        active.anchor.day,
        cell.day,
        nRows - 1,
        nDays - 1
      )
      if (rect) {
        const clamped = clampGridRectToEditableDays(rect, minD, maxD)
        if (clamped) {
          livePreviewSyncRef.current = clamped
          setLivePreview(clamped)
        }
      }
      return
    }

    if (active.kind === 'pending_owner') {
      const dx = e.clientX - active.startClientX
      const dy = e.clientY - active.startClientY
      if (
        dx * dx + dy * dy <
        OWNER_INTERIOR_DRAG_THRESHOLD_PX * OWNER_INTERIOR_DRAG_THRESHOLD_PX
      ) {
        return
      }
      const dragCell =
        cell ??
        ({
          row: active.rowIndex,
          day: Math.max(active.dayIndex, minD),
        } as DragCorner)
      setEditContext({
        bookingId: active.bookingId,
        periodId: active.periodId,
      })
      const promoted: ActivePointerDrag = {
        kind: 'move',
        snapshot: { ...active.effectiveBlock },
        grabOffR: active.rowIndex - active.effectiveBlock.rowMin,
        grabOffD: active.dayIndex - active.effectiveBlock.dayMin,
        pointerId: active.pointerId,
        bookingId: active.bookingId,
        periodId: active.periodId,
      }
      activeDragRef.current = promoted
      const moveRect = computeMoveRect(
        promoted.snapshot,
        dragCell,
        promoted.grabOffR,
        promoted.grabOffD,
        nRows,
        nDays
      )
      if (moveRect) {
        const clamped = clampGridRectToEditableDays(moveRect, minD, maxD)
        if (clamped) {
          livePreviewSyncRef.current = clamped
          setLivePreview(clamped)
        }
      } else {
        const copy = { ...active.effectiveBlock }
        livePreviewSyncRef.current = copy
        setLivePreview(copy)
      }
      return
    }

    if (!cell) return

    if (active.kind === 'move') {
      const rect = computeMoveRect(
        active.snapshot,
        cell,
        active.grabOffR,
        active.grabOffD,
        nRows,
        nDays
      )
      if (rect) {
        const clamped = clampGridRectToEditableDays(rect, minD, maxD)
        if (clamped) {
          livePreviewSyncRef.current = clamped
          setLivePreview(clamped)
        }
      }
      return
    }

    if (active.kind === 'resize') {
      const rect = computeResizeRect(
        active.handle,
        active.snapshot,
        cell,
        nRows,
        nDays
      )
      if (rect) {
        const clamped = clampGridRectToEditableDays(rect, minD, maxD)
        if (clamped) {
          livePreviewSyncRef.current = clamped
          setLivePreview(clamped)
        }
      }
    }
  }, [])

  const onPointerUpWindow = useCallback(
    (e: PointerEvent) => {
      const active = activeDragRef.current
      if (!active || active.pointerId !== e.pointerId) return

      if (active.kind === 'marquee') {
        activeDragRef.current = null
        setIsMarqueeSelecting(false)
        const preview = livePreviewSyncRef.current
        livePreviewSyncRef.current = null
        setLivePreview(null)
        if (preview && !applyMarqueeSelection(preview)) {
          toast.error(t('pooling.fleetTimeline.drag.noFreeSelection'))
        }
        return
      }

      if (active.kind === 'pending_owner') {
        activeDragRef.current = null
        if (e.type === 'pointercancel') {
          return
        }
        const books = bookingsRef.current
        const b = books.find((x) => x.id === active.bookingId)
        const p = b?.periods?.find((pp) => pp.id === active.periodId)
        if (!b || !p) {
          toast.error(t('pooling.fleetTimeline.dialog.error'))
          return
        }
        setInstanceSearchQuery('')
        setDebouncedSerialSearch('')
        setDialogEditingBookingId(active.bookingId)
        setDialogEditingPeriodId(active.periodId)
        setStartDateStr(normalizeDayKeyInput(p.startDate))
        setEndDateStr(normalizeDayKeyInput(p.endDate))
        setDialogComment(b.comment ?? '')
        const ids =
          b.instances?.edges
            ?.map((e) => e?.node?.id)
            .filter((id): id is string => Boolean(id)) ?? []
        setSelectedInstanceIds(new Set(ids))
        setDialogOpen(true)
        return
      }

      if (active.kind !== 'move' && active.kind !== 'resize') return

      const { snapshot: snap, bookingId, periodId } = active
      activeDragRef.current = null
      const preview = livePreviewSyncRef.current
      livePreviewSyncRef.current = null
      setLivePreview(null)
      setEditContext(null)

      void commitOwnerBlockEdit(preview, snap, bookingId, periodId)
    },
    [applyMarqueeSelection, commitOwnerBlockEdit, t]
  )

  useEffect(() => {
    const move = (e: PointerEvent) => onPointerMoveWindow(e)
    const up = (e: PointerEvent) => onPointerUpWindow(e)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [onPointerMoveWindow, onPointerUpWindow])

  const onCellPointerDown = useCallback(
    (
      e: React.PointerEvent,
      rowIndex: number,
      dayIndex: number,
      seg: TimelineSegment | undefined,
      el: HTMLElement
    ) => {
      const rows = instanceRowsRef.current
      const keys = dayKeysRef.current
      const segs = segmentsRef.current
      const nRows = rows.length
      const nDays = keys.length
      if (nRows === 0 || nDays === 0) return

      if (!hasEditableDayColumnRef.current) return

      if (seg?.kind === 'reservation') return

      if (seg?.kind === 'owner_unavailable') {
        const minD = minDayIdxRef.current
        const maxD = nDays - 1
        if (dayIndex < minD) return

        const blockRect = buildOwnerUnavailabilityBlockRect(
          seg.bookingId,
          seg.periodId,
          rows,
          keys,
          segs
        )
        if (!blockRect) return

        const effectiveBlock = clampGridRectToEditableDays(
          blockRect,
          minD,
          maxD
        )
        if (
          !effectiveBlock ||
          !cellInSelection(rowIndex, dayIndex, effectiveBlock)
        ) {
          return
        }

        e.preventDefault()

        const cellRect = el.getBoundingClientRect()
        const rx = (e.clientX - cellRect.left) / Math.max(cellRect.width, 1)
        const ry = (e.clientY - cellRect.top) / Math.max(cellRect.height, 1)
        const zone = classifyResizeEdge(
          rowIndex,
          dayIndex,
          effectiveBlock,
          rx,
          ry,
          EDGE_MARGIN
        )
        if (zone === 'move') {
          activeDragRef.current = {
            kind: 'pending_owner',
            pointerId: e.pointerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            bookingId: seg.bookingId,
            periodId: seg.periodId,
            effectiveBlock,
            rowIndex,
            dayIndex,
          }
        } else {
          setEditContext({ bookingId: seg.bookingId, periodId: seg.periodId })
          activeDragRef.current = {
            kind: 'resize',
            snapshot: { ...effectiveBlock },
            handle: zone,
            pointerId: e.pointerId,
            bookingId: seg.bookingId,
            periodId: seg.periodId,
          }
          const copy = { ...effectiveBlock }
          livePreviewSyncRef.current = copy
          setLivePreview(copy)
        }
        try {
          el.setPointerCapture(e.pointerId)
        } catch {
          // setPointerCapture may throw in some environments
        }
        return
      }

      if (seg) return
      const minDFree = minDayIdxRef.current
      const maxDFree = nDays - 1
      if (dayIndex < minDFree) return

      e.preventDefault()
      setIsMarqueeSelecting(true)
      const anchorDay = Math.max(dayIndex, minDFree)
      const anchor: DragCorner = { row: rowIndex, day: anchorDay }
      activeDragRef.current = {
        kind: 'marquee',
        anchor,
        pointerId: e.pointerId,
      }
      const initial = normalizeGridRectIndices(
        anchor.row,
        anchor.row,
        anchor.day,
        anchor.day,
        nRows - 1,
        nDays - 1
      )
      if (!initial) {
        setIsMarqueeSelecting(false)
        activeDragRef.current = null
        return
      }
      const clampedFree = clampGridRectToEditableDays(
        initial,
        minDFree,
        maxDFree
      )
      if (!clampedFree) {
        setIsMarqueeSelecting(false)
        activeDragRef.current = null
        return
      }
      livePreviewSyncRef.current = clampedFree
      setLivePreview(clampedFree)
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    },
    []
  )

  const hoverOwnerBlockRect = useMemo(() => {
    if (!hoverCell) return null
    const id = instanceRows[hoverCell.row]?.id
    if (!id) return null
    const dk = dayKeys[hoverCell.day]
    if (!dk) return null
    const seg = getSegmentForCell(id, dk, segments)
    if (seg?.kind !== 'owner_unavailable') return null
    const raw = buildOwnerUnavailabilityBlockRect(
      seg.bookingId,
      seg.periodId,
      instanceRows,
      dayKeys,
      segments
    )
    if (!raw) return null
    const maxD = dayKeys.length - 1
    if (minDayIdx > maxD) return null
    return clampGridRectToEditableDays(raw, minDayIdx, maxD)
  }, [hoverCell, instanceRows, dayKeys, segments, minDayIdx])

  const reservationHoveredBooking = useMemo(() => {
    if (bookingCardById.size === 0 || !hoverCell) return null
    const rowId = instanceRows[hoverCell.row]?.id
    if (!rowId) return null
    const dk = dayKeys[hoverCell.day]
    if (!dk) return null
    const seg = getSegmentForCell(rowId, dk, segments)
    if (seg?.kind !== 'reservation') return null
    return bookingCardById.get(seg.bookingId) ?? null
  }, [hoverCell, instanceRows, dayKeys, segments, bookingCardById])

  const showReservationCardPreview = Boolean(
    reservationHoveredBooking &&
    !dialogOpen &&
    !isMarqueeSelecting &&
    !(editContext != null && livePreview != null)
  )

  const ownerUnavailablePreviewData = useMemo(() => {
    if (!hoverCell) return null
    const rowId = instanceRows[hoverCell.row]?.id
    if (!rowId) return null
    const dk = dayKeys[hoverCell.day]
    if (!dk) return null
    const seg = getSegmentForCell(rowId, dk, segments)
    if (seg?.kind !== 'owner_unavailable') return null
    const booking = bookings.find((b) => b.id === seg.bookingId)
    const period = booking?.periods?.find((p) => p.id === seg.periodId)
    if (!booking || !period) return null
    const comment = booking.comment?.trim() ?? ''
    return {
      key: `${seg.bookingId}:${seg.periodId}`,
      comment,
      periodLabel: datePeriodText(
        period.startDate,
        period.endDate,
        t,
        i18n.language
      ),
    }
  }, [hoverCell, instanceRows, dayKeys, segments, bookings, t, i18n.language])

  const showOwnerUnavailableCardPreview = Boolean(
    ownerUnavailablePreviewData &&
    !dialogOpen &&
    !isMarqueeSelecting &&
    !(editContext != null && livePreview != null)
  )

  const previewIsInvalid = useMemo(() => {
    if (!livePreview || !editContext) return false
    return !isRectValidForOwnerEdit(
      livePreview,
      editContext.bookingId,
      editContext.periodId,
      instanceRows,
      dayKeys,
      segments
    )
  }, [livePreview, editContext, instanceRows, dayKeys, segments])

  const marqueePreviewInvalid = useMemo(() => {
    if (!livePreview || editContext || !isMarqueeSelecting) return false
    return !isGridRectangleAllFree(livePreview, instanceRows, dayKeys, segments)
  }, [
    livePreview,
    editContext,
    isMarqueeSelecting,
    instanceRows,
    dayKeys,
    segments,
  ])

  const onWrapperPointerMove = useCallback((e: React.PointerEvent) => {
    fleetTimelineCursorRef.current = {
      x: e.clientX,
      y: e.clientY,
    }
    if (hudThrottleRef.current) return
    hudThrottleRef.current = setTimeout(() => {
      hudThrottleRef.current = null
      setPointerHud({ x: e.clientX, y: e.clientY })
    }, 24)
  }, [])

  const onWrapperPointerLeave = useCallback(() => {
    setPointerHud(null)
  }, [])

  useLayoutEffect(() => {
    if (!showReservationCardPreview || !reservationHoveredBooking) return
    const el = reservationPreviewLayerRef.current
    if (!el) return
    const t = fleetTimelineCursorRef.current
    const w = el.offsetWidth || 300
    const h = el.offsetHeight || 200
    const { left, top } = clampFleetTimelinePreviewTopLeft(t.x, t.y, w, h)
    el.style.transform = `translate3d(${left}px, ${top}px, 0)`
  }, [showReservationCardPreview, reservationHoveredBooking])

  useEffect(() => {
    if (!showReservationCardPreview || !reservationHoveredBooking) return
    const t0 = fleetTimelineCursorRef.current
    let sx = t0.x
    let sy = t0.y
    const smooth = 0.22
    const tick = () => {
      const cur = fleetTimelineCursorRef.current
      sx += (cur.x - sx) * smooth
      sy += (cur.y - sy) * smooth
      const layer = reservationPreviewLayerRef.current
      if (layer) {
        const w = layer.offsetWidth || 300
        const h = layer.offsetHeight || 200
        const { left, top } = clampFleetTimelinePreviewTopLeft(sx, sy, w, h)
        layer.style.transform = `translate3d(${left}px, ${top}px, 0)`
      }
      reservationPreviewRafRef.current = requestAnimationFrame(tick)
    }
    reservationPreviewRafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(reservationPreviewRafRef.current)
  }, [showReservationCardPreview, reservationHoveredBooking])

  const ownerUnavailablePreviewKey = ownerUnavailablePreviewData?.key ?? null

  useLayoutEffect(() => {
    if (!showOwnerUnavailableCardPreview || !ownerUnavailablePreviewKey) return
    const el = ownerUnavailablePreviewLayerRef.current
    if (!el) return
    const t = fleetTimelineCursorRef.current
    const w = el.offsetWidth || 260
    const h = el.offsetHeight || 120
    const { left, top } = clampFleetTimelinePreviewTopLeft(t.x, t.y, w, h)
    el.style.transform = `translate3d(${left}px, ${top}px, 0)`
  }, [showOwnerUnavailableCardPreview, ownerUnavailablePreviewKey])

  useEffect(() => {
    if (!showOwnerUnavailableCardPreview || !ownerUnavailablePreviewKey) return
    const t0 = fleetTimelineCursorRef.current
    let sx = t0.x
    let sy = t0.y
    const smooth = 0.22
    const tick = () => {
      const cur = fleetTimelineCursorRef.current
      sx += (cur.x - sx) * smooth
      sy += (cur.y - sy) * smooth
      const layer = ownerUnavailablePreviewLayerRef.current
      if (layer) {
        const w = layer.offsetWidth || 260
        const h = layer.offsetHeight || 120
        const { left, top } = clampFleetTimelinePreviewTopLeft(sx, sy, w, h)
        layer.style.transform = `translate3d(${left}px, ${top}px, 0)`
      }
      ownerUnavailablePreviewRafRef.current = requestAnimationFrame(tick)
    }
    ownerUnavailablePreviewRafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(ownerUnavailablePreviewRafRef.current)
  }, [showOwnerUnavailableCardPreview, ownerUnavailablePreviewKey])

  const onReservationCellNavigate = useCallback(
    (bookingId: string) => {
      navigate(
        generateContextualPath('bookingShow', {
          id: extractIdFromIri(bookingId),
        })
      )
    },
    [navigate, generateContextualPath]
  )

  const getCellCursor = useCallback(
    (
      rowIndex: number,
      dayIndex: number,
      seg: TimelineSegment | undefined
    ): string => {
      if (seg?.kind === 'reservation') return 'pointer'
      if (dayIndex < minDayIdx) return 'default'
      const dragging = activeDragRef.current
      if (dragging?.kind === 'marquee') return 'crosshair'
      if (dragging?.kind === 'pending_owner') return 'grab'
      if (dragging?.kind === 'move') return 'grabbing'
      if (dragging?.kind === 'resize') return cursorForEdge(dragging.handle)
      const hovered = hoverCell?.row === rowIndex && hoverCell?.day === dayIndex
      const block = hoverOwnerBlockRect
      if (block && cellInSelection(rowIndex, dayIndex, block)) {
        if (hovered && pointerHud && gridWrapperRef.current) {
          const el = gridWrapperRef.current.querySelector(
            `[data-timeline-cell][data-row="${rowIndex}"][data-day="${dayIndex}"]`
          ) as HTMLElement | null
          if (el) {
            const r = el.getBoundingClientRect()
            const rx = (pointerHud.x - r.left) / Math.max(r.width, 1)
            const ry = (pointerHud.y - r.top) / Math.max(r.height, 1)
            const zone = classifyResizeEdge(
              rowIndex,
              dayIndex,
              block,
              rx,
              ry,
              EDGE_MARGIN
            )
            return cursorForEdge(zone)
          }
        }
        return 'grab'
      }
      if (!seg) return 'crosshair'
      return 'default'
    },
    [hoverCell, hoverOwnerBlockRect, minDayIdx, pointerHud]
  )

  const toggleInstance = useCallback((id: string, checked: boolean) => {
    setSelectedInstanceIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  const eligibleInstancesForDialog = useMemo(() => {
    if (!dialogOpen) return []
    const startKey = normalizeDayKeyInput(startDateStr)
    const endKey = normalizeDayKeyInput(endDateStr)
    if (!startKey) return []
    const rangeEnd = endKey || startKey
    const start = parseLocalDay(startKey)
    const end = parseLocalDay(rangeEnd)
    if (end < start) return []
    const bid = dialogEditingBookingId
    const pid = dialogEditingPeriodId
    return dialogInstanceRows.filter((row) =>
      bid && pid
        ? isInstanceEligibleForOwnerUnavailableDialog(
            row.id,
            startKey,
            rangeEnd,
            segments,
            bid,
            pid
          )
        : isInstanceFreeInRange(row.id, startKey, rangeEnd, segments)
    )
  }, [
    dialogOpen,
    dialogInstanceRows,
    startDateStr,
    endDateStr,
    segments,
    dialogEditingBookingId,
    dialogEditingPeriodId,
  ])

  /** Drops only instances that become ineligible when the dialog range or edited booking changes (not on API pagination/filter). */
  useEffect(() => {
    if (!dialogOpen) return
    const startKey = normalizeDayKeyInput(startDateStr)
    const endKey = normalizeDayKeyInput(endDateStr)
    if (!startKey || !endKey) return

    const start = parseLocalDay(startKey)
    const end = parseLocalDay(endKey)
    if (end < start) return

    const rangeEnd = endKey
    const bid = dialogEditingBookingId
    const pid = dialogEditingPeriodId

    setSelectedInstanceIds((prev) => {
      const kept = [...prev].filter((id) =>
        bid && pid
          ? isInstanceEligibleForOwnerUnavailableDialog(
              id,
              startKey,
              rangeEnd,
              segments,
              bid,
              pid
            )
          : isInstanceFreeInRange(id, startKey, rangeEnd, segments)
      )
      if (kept.length === prev.size && kept.every((id) => prev.has(id))) {
        return prev
      }
      return new Set(kept)
    })
  }, [
    dialogOpen,
    startDateStr,
    endDateStr,
    segments,
    dialogEditingBookingId,
    dialogEditingPeriodId,
  ])

  const handleCalendarDatesChange = useCallback(
    (start: string | null, end: string | null) => {
      setStartDateStr(start ?? '')
      setEndDateStr(end ?? '')
    },
    []
  )

  const handleSubmitUnavailable = useCallback(async () => {
    if (!startDateStr || !endDateStr) {
      toast.error(t('pooling.fleetTimeline.dialog.validation.dates'))
      return
    }
    const start = parseLocalDay(startDateStr)
    const end = parseLocalDay(endDateStr)
    if (end < start) {
      toast.error(t('pooling.fleetTimeline.dialog.validation.range'))
      return
    }
    if (selectedInstanceIds.size === 0) {
      toast.error(t('pooling.fleetTimeline.dialog.validation.instances'))
      return
    }

    const normStart = normalizeDayKeyInput(startDateStr)
    const normEnd = normalizeDayKeyInput(endDateStr)
    const editBid = dialogEditingBookingId
    const editPid = dialogEditingPeriodId
    const selectedStillEligible = [...selectedInstanceIds].filter((id) =>
      editBid && editPid
        ? isInstanceEligibleForOwnerUnavailableDialog(
            id,
            normStart,
            normEnd,
            segments,
            editBid,
            editPid
          )
        : isInstanceFreeInRange(id, normStart, normEnd, segments)
    )
    if (selectedStillEligible.length === 0) {
      toast.error(t('pooling.fleetTimeline.dialog.validation.instances'))
      return
    }
    if (selectedStillEligible.length !== selectedInstanceIds.size) {
      setSelectedInstanceIds(new Set(selectedStillEligible))
      toast.error(t('pooling.fleetTimeline.dialog.validation.instancesPruned'))
      return
    }

    if (editBid && editPid) {
      const booking = bookings.find((b) => b.id === editBid)
      const period = booking?.periods?.find((p) => p.id === editPid)
      if (!booking || !period) {
        toast.error(t('pooling.fleetTimeline.dialog.error'))
        return
      }

      const newStart = normalizeDayKeyInput(startDateStr)
      const newEnd = normalizeDayKeyInput(endDateStr)
      const oldStart = normalizeDayKeyInput(period.startDate)
      const oldEnd = normalizeDayKeyInput(period.endDate)
      const oldIds = new Set(
        booking.instances?.edges
          ?.map((e) => e?.node?.id)
          .filter((id): id is string => Boolean(id)) ?? []
      )
      const newIdsSet = selectedInstanceIds
      const datesChanged = oldStart !== newStart || oldEnd !== newEnd
      const instancesChanged =
        oldIds.size !== newIdsSet.size ||
        ![...oldIds].every((id) => newIdsSet.has(id))
      const commentTrim = dialogComment.trim()
      const oldComment = (booking.comment ?? '').trim()
      const commentChanged = commentTrim !== oldComment

      if (!datesChanged && !instancesChanged && !commentChanged) {
        setDialogOpen(false)
        resetDialogForm()
        return
      }

      try {
        if (datesChanged) {
          const r = await changeDateMutation({
            variables: { id: editBid, startDate: newStart, endDate: newEnd },
          })
          if (CombinedGraphQLErrors.is(r.error)) {
            throw new Error(r.error.errors[0]?.message ?? '')
          }
        }
        if (instancesChanged) {
          const r = await updateInstancesMutation({
            variables: {
              input: { id: editBid, instanceIds: Array.from(newIdsSet) },
            },
          })
          if (CombinedGraphQLErrors.is(r.error)) {
            throw new Error(r.error.errors[0]?.message ?? '')
          }
        }
        if (commentChanged) {
          const r = await commentMutation({
            variables: { id: editBid, comment: commentTrim },
          })
          if (CombinedGraphQLErrors.is(r.error)) {
            throw new Error(r.error.errors[0]?.message ?? '')
          }
        }
        toast.success(t('pooling.fleetTimeline.dialog.successUpdate'))
        setDialogOpen(false)
        resetDialogForm()
        onUnavailableCreated()
      } catch (e) {
        const msg =
          e instanceof Error
            ? e.message
            : t('pooling.fleetTimeline.dialog.error')
        toast.error(msg)
      }
      return
    }

    try {
      const commentTrim = dialogComment.trim()
      const result = await unavailableMutation({
        variables: {
          materialId,
          startDate: startDateStr,
          endDate: endDateStr,
          instanceIds: Array.from(selectedInstanceIds),
          comment: commentTrim || undefined,
        },
      })
      if (CombinedGraphQLErrors.is(result.error)) {
        toast.error(
          result.error.errors[0]?.message ??
            t('pooling.fleetTimeline.dialog.error')
        )
        return
      }
      if (!result.data?.unavailableMaterialBooking?.materialBooking) {
        toast.error(t('pooling.fleetTimeline.dialog.error'))
        return
      }
      toast.success(t('pooling.fleetTimeline.dialog.success'))
      setDialogOpen(false)
      resetDialogForm()
      onUnavailableCreated()
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : t('pooling.fleetTimeline.dialog.error')
      toast.error(msg)
    }
  }, [
    startDateStr,
    endDateStr,
    selectedInstanceIds,
    unavailableMutation,
    materialId,
    onUnavailableCreated,
    t,
    resetDialogForm,
    dialogEditingBookingId,
    dialogEditingPeriodId,
    dialogComment,
    bookings,
    changeDateMutation,
    updateInstancesMutation,
    commentMutation,
    segments,
  ])

  const handleDeleteEditingUnavailable = useCallback(async () => {
    const id = dialogEditingBookingId
    if (!id) return
    try {
      const r = await deleteMutation({ variables: { id } })
      if (CombinedGraphQLErrors.is(r.error)) {
        toast.error(
          r.error.errors[0]?.message ?? t('pooling.fleetTimeline.dialog.error')
        )
        return
      }
      toast.success(t('pooling.fleetTimeline.dialog.successDelete'))
      setDialogOpen(false)
      resetDialogForm()
      onUnavailableCreated()
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t('pooling.fleetTimeline.dialog.error')
      )
    }
  }, [
    dialogEditingBookingId,
    deleteMutation,
    onUnavailableCreated,
    resetDialogForm,
    t,
  ])

  const goPrevMonth = () => {
    setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  }
  const goNextMonth = () => {
    setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
  }

  const goNextInstancePage = () => {
    const end = instancesConn?.pageInfo?.endCursor
    if (!end) return
    setCursorStack((s) => [...s, end])
    setAfterCursor(end)
  }

  const goPrevInstancePage = () => {
    setCursorStack((s) => {
      if (s.length <= 1) return s
      const next = s.slice(0, -1)
      const prevAfter = next[next.length - 1]
      setAfterCursor(prevAfter)
      return next
    })
  }

  const goNextDialogInstancePage = () => {
    const end = dialogInstancesConn?.pageInfo?.endCursor
    if (!end) return
    setDialogInstanceCursorStack((s) => [...s, end])
    setDialogInstanceAfterCursor(end)
  }

  const goPrevDialogInstancePage = () => {
    setDialogInstanceCursorStack((s) => {
      if (s.length <= 1) return s
      const next = s.slice(0, -1)
      const prevAfter = next[next.length - 1]
      setDialogInstanceAfterCursor(prevAfter)
      return next
    })
  }

  const monthNavMonthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'long',
      }).format(monthCursor),
    [i18n.language, monthCursor]
  )
  const monthNavYear = monthCursor.getFullYear()

  const dialogPeriodSummaryLabel = useMemo(() => {
    const a = normalizeDayKeyInput(startDateStr)
    const b = normalizeDayKeyInput(endDateStr)
    if (!a || !b) return ''
    return datePeriodText(a, b, t, i18n.language)
  }, [startDateStr, endDateStr, t, i18n.language])

  const isDialogEditMode = Boolean(
    dialogEditingBookingId && dialogEditingPeriodId
  )

  const weekdayHeaderCells = useMemo(() => {
    const cells: { abbr: string; label: string }[] = []
    for (let i = 0; i < dayKeys.length; i += 1) {
      const wd = new Date(year, monthIndex, i + 1)
      cells.push({
        abbr: new Intl.DateTimeFormat(i18n.language, {
          weekday: 'short',
        }).format(wd),
        label: new Intl.DateTimeFormat(i18n.language, {
          weekday: 'long',
        }).format(wd),
      })
    }
    return cells
  }, [dayKeys.length, year, monthIndex, i18n.language])

  const fromPage = hasPrevPage
    ? (cursorStack.length - 2) * instancePageSize + 1
    : 1
  const toPage = fromPage + instanceRows.length - 1

  const dialogHasNextPage = dialogInstancesConn?.pageInfo?.hasNextPage ?? false
  const dialogHasPrevPage = dialogInstanceCursorStack.length > 1
  const dialogInstanceTotal = dialogInstancesConn?.totalCount ?? 0
  const dialogFromPage = dialogHasPrevPage
    ? (dialogInstanceCursorStack.length - 2) * instancePageSize + 1
    : 1
  const dialogToPage = dialogFromPage + dialogInstanceRows.length - 1

  const timelineHelpBelowTable = (
    <Flex justify="flex-end" w="full" mt={1}>
      <PopoverRoot positioning={{ placement: 'top-end' }} lazyMount>
        <HStack gap={1} flexShrink={0} align="center">
          <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
            {t('pooling.fleetTimeline.help.label')}
          </Text>
          <PopoverTrigger asChild>
            <IconButton
              variant="ghost"
              size="xs"
              aria-label={t('pooling.fleetTimeline.help.openAria')}
            >
              <LuInfo />
            </IconButton>
          </PopoverTrigger>
        </HStack>
        <PopoverContent
          maxW="min(420px, 94vw)"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="border"
          shadow="lg"
        >
          <PopoverHeader>
            <PopoverTitle fontSize="sm">
              {t('pooling.fleetTimeline.help.title')}
            </PopoverTitle>
          </PopoverHeader>
          <PopoverBody>
            <Text fontSize="sm" color="fg.muted">
              {t('pooling.fleetTimeline.drag.hint')}
            </Text>
          </PopoverBody>
        </PopoverContent>
      </PopoverRoot>
    </Flex>
  )

  return (
    <>
      <VStack align="stretch" gap={4} w="full" mb={6}>
        <HStack gap={6} flexWrap="wrap" fontSize="sm">
          <HStack gap={2}>
            <Box w={4} h={4} borderRadius="sm" bg="brand.400" />
            <Text>{t('pooling.fleetTimeline.legend.reservation')}</Text>
          </HStack>
          <HStack gap={2}>
            <Box
              w={4}
              h={4}
              borderRadius="sm"
              bg="red.50"
              borderWidth="2px"
              borderColor="red.600"
              backgroundImage={UNAVAILABLE_STRIPE_LIGHT}
              _dark={{
                bg: 'red.900/20',
                borderColor: 'red.400',
                backgroundImage: UNAVAILABLE_STRIPE_DARK,
              }}
            />
            <Text>{t('pooling.fleetTimeline.legend.unavailable')}</Text>
          </HStack>
        </HStack>

        {error && (
          <Text color="red.500" fontSize="sm">
            {error.message}
          </Text>
        )}

        {loading && instanceRows.length === 0 ? (
          <>
            <FleetTimelineTableSkeleton
              dayKeys={dayKeys}
              skeletonRowCount={instancePageSize}
            />
            {timelineHelpBelowTable}
          </>
        ) : instanceRows.length === 0 ? (
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.fleetTimeline.emptyInstances')}
          </Text>
        ) : (
          <>
            <Box
              ref={gridWrapperRef}
              overflowX="auto"
              w="full"
              borderWidth="1px"
              borderRadius="md"
              userSelect="none"
              touchAction="none"
              opacity={ownerEditSaving ? 0.65 : 1}
              pointerEvents={ownerEditSaving ? 'none' : 'auto'}
              aria-busy={ownerEditSaving}
              onPointerMove={onWrapperPointerMove}
              onPointerLeave={onWrapperPointerLeave}
            >
              <Grid
                templateColumns={`minmax(140px,160px) repeat(${dayKeys.length}, minmax(28px,1fr))`}
                gap={0}
                minW={`${160 + dayKeys.length * 32}px`}
              >
                <GridItem
                  position="sticky"
                  left={0}
                  bg="bg.subtle"
                  zIndex={3}
                  borderBottomWidth="1px"
                  borderEndWidth="1px"
                  p={2}
                />
                <GridItem
                  colSpan={dayKeys.length}
                  borderBottomWidth="1px"
                  bg="bg.subtle"
                  minW={0}
                  py={2}
                  px={2}
                >
                  <Flex align="center" justify="space-between" gap={2} w="full">
                    <IconButton
                      variant="ghost"
                      size="sm"
                      flexShrink={0}
                      aria-label={t('pooling.fleetTimeline.prevMonth')}
                      onClick={goPrevMonth}
                    >
                      <LuChevronLeft />
                    </IconButton>
                    <VStack gap={0} align="center" minW={0} flex={1}>
                      <Text
                        fontWeight="semibold"
                        fontSize="md"
                        textTransform="capitalize"
                        textAlign="center"
                        lineClamp={1}
                      >
                        {monthNavMonthLabel}
                      </Text>
                      <Text fontSize="sm" color="fg.muted" textAlign="center">
                        {monthNavYear}
                      </Text>
                    </VStack>
                    <IconButton
                      variant="ghost"
                      size="sm"
                      flexShrink={0}
                      aria-label={t('pooling.fleetTimeline.nextMonth')}
                      onClick={goNextMonth}
                    >
                      <LuChevronRight />
                    </IconButton>
                  </Flex>
                </GridItem>
                <GridItem
                  position="sticky"
                  left={0}
                  bg="bg.subtle"
                  zIndex={2}
                  borderBottomWidth="1px"
                  borderEndWidth="1px"
                  p={2}
                />
                {dayKeys.map((key, idx) => (
                  <GridItem
                    key={key}
                    borderBottomWidth="1px"
                    borderEndWidth="1px"
                    py={0.5}
                    px={0}
                    minW={0}
                    textAlign="center"
                    bg={hoverCell?.day === idx ? 'bg.emphasized' : 'bg.subtle'}
                    transition="background 0.12s ease-out"
                    opacity={idx < minDayIdx ? 0.45 : 1}
                  >
                    <Text
                      as="span"
                      display="block"
                      title={weekdayHeaderCells[idx]?.label}
                      lineHeight={1}
                      maxW="100%"
                      css={{
                        fontSize: '0.58rem',
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {weekdayHeaderCells[idx]?.abbr}
                    </Text>
                    <Text
                      fontWeight="bold"
                      lineHeight={1.05}
                      mt="1px"
                      css={{ fontSize: '0.82rem' }}
                    >
                      {idx + 1}
                    </Text>
                  </GridItem>
                ))}

                {instanceRows.map((row, rowIndex) => {
                  const label = fleetTimelineInstanceRowLabel(
                    stockOnlyMode,
                    fromPage + rowIndex,
                    row.serialNumber,
                    row.id,
                    t
                  )
                  return (
                    <Fragment key={row.id}>
                      <GridItem
                        position="sticky"
                        left={0}
                        zIndex={1}
                        bg={
                          hoverCell?.row === rowIndex ? 'bg.emphasized' : 'bg'
                        }
                        transition="background 0.12s ease-out"
                        borderBottomWidth="1px"
                        borderEndWidth="1px"
                        p={2}
                        fontSize="sm"
                      >
                        <Text
                          truncate
                          title={label}
                          w="full"
                          textAlign={stockOnlyMode ? 'end' : 'start'}
                        >
                          {label}
                        </Text>
                      </GridItem>
                      {dayKeys.map((dayKey, dayIndex) => {
                        const seg = getSegmentForCell(row.id, dayKey, segments)
                        const blocked = Boolean(seg)
                        const isPastDayColumn = dayIndex < minDayIdx
                        const inOwnerPreview =
                          livePreview != null &&
                          editContext != null &&
                          cellInSelection(rowIndex, dayIndex, livePreview)
                        const inMarqueePreview =
                          isMarqueeSelecting &&
                          livePreview != null &&
                          editContext == null &&
                          cellInSelection(rowIndex, dayIndex, livePreview)
                        const ownerComment =
                          seg?.kind === 'owner_unavailable'
                            ? bookingCommentById.get(seg.bookingId)
                            : undefined
                        const showOwnerCommentInCell =
                          Boolean(ownerComment) &&
                          isOwnerUnavailableSegmentLeftEdge(
                            row.id,
                            dayIndex,
                            dayKeys,
                            segments,
                            seg
                          )
                        const cursor = getCellCursor(rowIndex, dayIndex, seg)
                        let overlay: CSSProperties = { cursor }
                        if (inOwnerPreview) {
                          if (previewIsInvalid) {
                            overlay = {
                              ...overlay,
                              backgroundColor: 'rgba(248, 113, 113, 0.45)',
                              outline: '2px solid #dc2626',
                              zIndex: 3,
                            }
                          } else {
                            overlay = {
                              ...overlay,
                              backgroundColor: 'rgba(45, 212, 191, 0.38)',
                              outline: '2px dashed #0d9488',
                              zIndex: 3,
                            }
                          }
                        } else if (inMarqueePreview) {
                          if (marqueePreviewInvalid) {
                            overlay = {
                              ...overlay,
                              backgroundColor: 'rgba(248, 113, 113, 0.45)',
                              outline: '2px solid #dc2626',
                              zIndex: 3,
                            }
                          } else {
                            overlay = {
                              ...overlay,
                              backgroundColor: 'rgba(45, 212, 191, 0.38)',
                              outline: '2px dashed #0d9488',
                              zIndex: 3,
                            }
                          }
                        }

                        const cellTitle = isPastDayColumn
                          ? t('pooling.fleetTimeline.cell.pastDay')
                          : seg?.kind === 'reservation' ||
                              seg?.kind === 'owner_unavailable'
                            ? undefined
                            : t('pooling.fleetTimeline.cell.addUnavailable')

                        const fillProps =
                          !blocked || !seg
                            ? { bg: 'bg' as const }
                            : seg.kind === 'reservation'
                              ? { bg: 'brand.400' as const }
                              : {
                                  bg: 'red.50' as const,
                                  backgroundImage: UNAVAILABLE_STRIPE_LIGHT,
                                  _dark: {
                                    bg: 'red.900/20',
                                    backgroundImage: UNAVAILABLE_STRIPE_DARK,
                                  },
                                }

                        const cellBorderProps =
                          seg?.kind === 'owner_unavailable'
                            ? ownerUnavailableOutlineBorderProps(
                                row.id,
                                rowIndex,
                                dayIndex,
                                seg,
                                dayKeys,
                                segments,
                                timelineInstanceRowIds
                              )
                            : {
                                borderBottomWidth: '1px',
                                borderEndWidth: '1px',
                              }

                        return (
                          <GridItem
                            key={`${row.id}-${dayKey}`}
                            data-timeline-cell
                            data-row={rowIndex}
                            data-day={dayIndex}
                            position="relative"
                            minH="36px"
                            {...cellBorderProps}
                            {...fillProps}
                            opacity={isPastDayColumn ? 0.5 : blocked ? 0.85 : 1}
                            _hover={
                              isPastDayColumn
                                ? undefined
                                : seg?.kind === 'owner_unavailable'
                                  ? { opacity: 0.92 }
                                  : seg
                                    ? undefined
                                    : { bg: 'bg.emphasized', opacity: 0.9 }
                            }
                            onPointerDown={(e) =>
                              onCellPointerDown(
                                e,
                                rowIndex,
                                dayIndex,
                                seg,
                                e.currentTarget as HTMLElement
                              )
                            }
                            onClick={(e) => {
                              if (seg?.kind !== 'reservation') return
                              e.preventDefault()
                              onReservationCellNavigate(seg.bookingId)
                            }}
                            style={overlay}
                            {...(cellTitle != null ? { title: cellTitle } : {})}
                          >
                            {showOwnerCommentInCell && ownerComment ? (
                              <Text
                                position="absolute"
                                inset={0}
                                fontSize="0.55rem"
                                lineHeight={1.15}
                                px={0.5}
                                pt="3px"
                                color="red.900"
                                textAlign="center"
                                _dark={{ color: 'red.100' }}
                                css={{
                                  display: '-webkit-box',
                                  WebkitLineClamp: 4,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  wordBreak: 'break-word',
                                }}
                                pointerEvents="none"
                                zIndex={1}
                              >
                                {ownerComment}
                              </Text>
                            ) : null}
                          </GridItem>
                        )
                      })}
                    </Fragment>
                  )
                })}

                <GridItem
                  position="sticky"
                  left={0}
                  bg="bg.subtle"
                  zIndex={3}
                  borderTopWidth="1px"
                  borderEndWidth="1px"
                  p={2}
                  fontSize="sm"
                  role="group"
                  aria-label={t('pooling.fleetTimeline.pagination.rowsNavAria')}
                >
                  <Text w="full" minW={0} color="fg.muted" truncate>
                    {t('pooling.fleetTimeline.pagination.summary', {
                      from: fromPage,
                      to: Math.max(fromPage, toPage),
                      total: totalCount,
                    })}
                  </Text>
                </GridItem>
                <GridItem
                  colSpan={3}
                  borderTopWidth="1px"
                  borderEndWidth="1px"
                  bg="bg.subtle"
                  minW={0}
                  py={2}
                  px={2}
                >
                  <Flex align="center" justify="center" gap={2} w="full">
                    <IconButton
                      variant="ghost"
                      size="sm"
                      flexShrink={0}
                      aria-label={t(
                        'pooling.fleetTimeline.pagination.prevRowsAria'
                      )}
                      disabled={!hasPrevPage}
                      onClick={goPrevInstancePage}
                    >
                      <LuChevronUp />
                    </IconButton>
                    <IconButton
                      variant="ghost"
                      size="sm"
                      flexShrink={0}
                      aria-label={t(
                        'pooling.fleetTimeline.pagination.nextRowsAria'
                      )}
                      disabled={!hasNextPage}
                      onClick={goNextInstancePage}
                    >
                      <LuChevronDown />
                    </IconButton>
                  </Flex>
                </GridItem>
                <GridItem
                  colSpan={dayKeys.length - 3}
                  borderTopWidth="1px"
                  borderEndWidth="1px"
                  bg="bg.subtle"
                  minW={0}
                  py={2}
                  px={2}
                >
                  <Flex
                    align="center"
                    justify="flex-end"
                    gap={2}
                    w="full"
                    flexWrap="wrap"
                  >
                    <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
                      {t('pooling.fleetTimeline.pagination.perPage')}
                    </Text>
                    <NativeSelectRoot size="sm" w="88px" flexShrink={0}>
                      <NativeSelectField
                        value={String(instancePageSize)}
                        onChange={(e) => {
                          const n = Number(e.target.value)
                          if (
                            (
                              INSTANCE_PAGE_SIZE_OPTIONS as readonly number[]
                            ).includes(n)
                          ) {
                            setInstancePageSize(n as InstancePageSizeOption)
                          }
                        }}
                      >
                        {INSTANCE_PAGE_SIZE_OPTIONS.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </NativeSelectField>
                    </NativeSelectRoot>
                  </Flex>
                </GridItem>
              </Grid>
            </Box>
            {timelineHelpBelowTable}
          </>
        )}

        <DialogRoot
          open={dialogOpen}
          onOpenChange={(e) => {
            setDialogOpen(e.open)
            if (!e.open) resetDialogForm()
          }}
          lazyMount
          placement="center"
        >
          <DialogContent maxW="min(1200px, 100vw)">
            <DialogHeader>
              <VStack align="start" gap={1}>
                <DialogTitle>
                  {isDialogEditMode
                    ? t('pooling.fleetTimeline.dialog.titleEdit')
                    : t('pooling.fleetTimeline.dialog.title')}
                </DialogTitle>
                {dialogPeriodSummaryLabel ? (
                  <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                    {dialogPeriodSummaryLabel}
                  </Text>
                ) : null}
              </VStack>
              <DialogCloseTrigger />
            </DialogHeader>
            <DialogBody>
              <Flex
                gap={{ base: 4, md: 6 }}
                align="flex-start"
                flexDir={{ base: 'column', md: 'row' }}
              >
                <VStack
                  align="stretch"
                  gap={3}
                  flex={{ base: '1', md: '0 0 62%' }}
                  minW={0}
                  maxW={{ base: '100%', md: '62%' }}
                >
                  <Field label={t('pooling.fleetTimeline.dialog.period')}>
                    <Box
                      bg="white"
                      _dark={{ bg: 'gray.900' }}
                      borderRadius="lg"
                      p={3}
                      borderWidth="1px"
                      maxH="min(440px, 58vh)"
                      overflowY="auto"
                      overflowX="hidden"
                      style={{ scrollbarGutter: 'stable' }}
                    >
                      <SmartCalendar
                        startDate={startDateStr || null}
                        endDate={endDateStr || null}
                        bookedDays={[]}
                        dayAvailability={undefined}
                        colorRanges={[]}
                        monthsShown={2}
                        showSelectEndDateHelp={false}
                        syncViewToInitialDate={false}
                        onDatesChange={handleCalendarDatesChange}
                        locale={i18n.language}
                        initialViewDate={startDateStr || undefined}
                        minViewDate={getLocalTodayDayKey()}
                      />
                    </Box>
                  </Field>
                  {periodTypesForLegend.length > 0 && (
                    <Legend periodTypes={periodTypesForLegend} compact />
                  )}
                  <Field label={t('pooling.fleetTimeline.dialog.commentLabel')}>
                    <Textarea
                      value={dialogComment}
                      onChange={(e) => setDialogComment(e.target.value)}
                      rows={3}
                      disabled={ownerEditSaving}
                      dir={i18n.dir()}
                    />
                  </Field>
                </VStack>
                <VStack
                  align="stretch"
                  gap={3}
                  flex={{ base: '1', md: '0 0 38%' }}
                  minW={0}
                  maxW={{ base: '100%', md: '38%' }}
                >
                  <Text fontSize="sm" fontWeight="medium">
                    {t('pooling.fleetTimeline.dialog.instancesLabel')}
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    {t('pooling.fleetTimeline.dialog.instancesHint')}
                  </Text>
                  <Input
                    size="sm"
                    placeholder={t(
                      'pooling.fleetTimeline.dialog.instanceSearchPlaceholder'
                    )}
                    value={instanceSearchQuery}
                    onChange={(e) => setInstanceSearchQuery(e.target.value)}
                  />
                  {dialogInstancesError ? (
                    <Text fontSize="sm" color="red.500">
                      {t('pooling.fleetTimeline.dialog.instancesLoadError')}
                    </Text>
                  ) : null}
                  {dialogInstancesLoading && dialogInstanceRows.length === 0 ? (
                    <Flex minH="160px" align="center" justify="center">
                      <Spinner size="md" />
                    </Flex>
                  ) : dialogInstanceTotal === 0 ? (
                    <Text fontSize="sm" color="fg.muted">
                      {debouncedSerialSearch
                        ? t('pooling.fleetTimeline.dialog.noSearchMatches')
                        : t('pooling.fleetTimeline.emptyInstances')}
                    </Text>
                  ) : eligibleInstancesForDialog.length === 0 ? (
                    <Text fontSize="sm" color="fg.muted">
                      {t('pooling.fleetTimeline.dialog.noEligibleInstances')}
                    </Text>
                  ) : (
                    <Box
                      flex="1"
                      minH="160px"
                      maxH="min(320px, 42vh)"
                      overflowY="auto"
                      borderWidth="1px"
                      borderRadius="md"
                      p={2}
                    >
                      <VStack align="stretch" gap={2}>
                        {eligibleInstancesForDialog.map((inst) => {
                          const rowIdx = dialogInstanceRows.findIndex(
                            (r) => r.id === inst.id
                          )
                          const globalIdx =
                            rowIdx >= 0
                              ? dialogFromPage + rowIdx
                              : dialogFromPage
                          const instLabel = fleetTimelineInstanceRowLabel(
                            stockOnlyMode,
                            globalIdx,
                            inst.serialNumber,
                            inst.id,
                            t
                          )
                          return (
                            <Checkbox
                              key={inst.id}
                              checked={selectedInstanceIds.has(inst.id)}
                              onCheckedChange={(details) =>
                                toggleInstance(
                                  inst.id,
                                  Boolean(details.checked)
                                )
                              }
                            >
                              {instLabel}
                            </Checkbox>
                          )
                        })}
                      </VStack>
                    </Box>
                  )}
                  {dialogInstanceTotal > 0 || dialogInstanceRows.length > 0 ? (
                    <Box
                      as="footer"
                      mt={2}
                      borderWidth="1px"
                      borderRadius="md"
                      overflow="hidden"
                      bg="bg.subtle"
                      role="group"
                      aria-label={t(
                        'pooling.fleetTimeline.pagination.rowsNavAria'
                      )}
                    >
                      <Flex
                        align="center"
                        gap={2}
                        flexWrap={{ base: 'wrap', sm: 'nowrap' }}
                        minH="44px"
                      >
                        <Box
                          flex={{ base: '1 1 100%', sm: '1 1 38%' }}
                          minW={0}
                          px={3}
                          py={2}
                          borderEndWidth={{ base: '0', sm: '1px' }}
                          borderBottomWidth={{ base: '1px', sm: '0' }}
                        >
                          <Text fontSize="sm" color="fg.muted" truncate>
                            {t('pooling.fleetTimeline.pagination.summary', {
                              from: dialogFromPage,
                              to: Math.max(dialogFromPage, dialogToPage),
                              total: dialogInstanceTotal,
                            })}
                          </Text>
                        </Box>
                        <Flex
                          flex={{ base: '1 1 auto', sm: '0 0 auto' }}
                          align="center"
                          justify="center"
                          gap={2}
                          px={2}
                          py={2}
                          borderEndWidth={{ base: '0', sm: '1px' }}
                          borderBottomWidth={{ base: '1px', sm: '0' }}
                        >
                          <IconButton
                            variant="ghost"
                            size="sm"
                            aria-label={t(
                              'pooling.fleetTimeline.pagination.prevRowsAria'
                            )}
                            disabled={!dialogHasPrevPage}
                            onClick={goPrevDialogInstancePage}
                          >
                            <LuChevronUp />
                          </IconButton>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            aria-label={t(
                              'pooling.fleetTimeline.pagination.nextRowsAria'
                            )}
                            disabled={!dialogHasNextPage}
                            onClick={goNextDialogInstancePage}
                          >
                            <LuChevronDown />
                          </IconButton>
                        </Flex>
                        <Flex
                          flex={{ base: '1 1 100%', sm: '1 1 auto' }}
                          align="center"
                          justify="flex-end"
                          gap={2}
                          px={3}
                          py={2}
                          minW={0}
                        >
                          <Text
                            fontSize="xs"
                            color="fg.muted"
                            whiteSpace="nowrap"
                          >
                            {t('pooling.fleetTimeline.pagination.perPage')}
                          </Text>
                          <NativeSelectRoot size="sm" w="88px" flexShrink={0}>
                            <NativeSelectField
                              value={String(instancePageSize)}
                              onChange={(e) => {
                                const n = Number(e.target.value)
                                if (
                                  (
                                    INSTANCE_PAGE_SIZE_OPTIONS as readonly number[]
                                  ).includes(n)
                                ) {
                                  setInstancePageSize(
                                    n as InstancePageSizeOption
                                  )
                                }
                              }}
                            >
                              {INSTANCE_PAGE_SIZE_OPTIONS.map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </NativeSelectField>
                          </NativeSelectRoot>
                        </Flex>
                      </Flex>
                    </Box>
                  ) : null}
                </VStack>
              </Flex>
            </DialogBody>
            <DialogFooter>
              <HStack gap={2} flexWrap="wrap" justify="flex-end" w="full">
                {isDialogEditMode ? (
                  <DangerButton
                    type="button"
                    loading={deleting}
                    disabled={
                      saving ||
                      changingDates ||
                      updatingInstances ||
                      savingComment
                    }
                    onClick={() => void handleDeleteEditingUnavailable()}
                  >
                    {t('global:delete')}
                  </DangerButton>
                ) : null}
                <Button
                  variant="outline"
                  onClick={() => {
                    resetDialogForm()
                    setDialogOpen(false)
                  }}
                  disabled={ownerEditSaving}
                >
                  {t('global:cancel')}
                </Button>
                <Button
                  loading={
                    saving ||
                    changingDates ||
                    updatingInstances ||
                    savingComment
                  }
                  disabled={deleting}
                  onClick={() => void handleSubmitUnavailable()}
                >
                  {isDialogEditMode
                    ? t('pooling.fleetTimeline.dialog.submitUpdate')
                    : t('pooling.fleetTimeline.dialog.submit')}
                </Button>
              </HStack>
            </DialogFooter>
          </DialogContent>
        </DialogRoot>
      </VStack>
      {showReservationCardPreview &&
        reservationHoveredBooking &&
        typeof document !== 'undefined' &&
        createPortal(
          <Box
            ref={reservationPreviewLayerRef}
            position="fixed"
            left={0}
            top={0}
            zIndex="popover"
            pointerEvents="none"
            maxW="min(360px, calc(100vw - 20px))"
            w="320px"
          >
            <BookingCard
              booking={reservationHoveredBooking}
              side="owner"
              showViewButton={false}
              showStatusTag
              previewMode
            />
          </Box>,
          document.body
        )}
      {showOwnerUnavailableCardPreview &&
        ownerUnavailablePreviewData &&
        typeof document !== 'undefined' &&
        createPortal(
          <Box
            ref={ownerUnavailablePreviewLayerRef}
            position="fixed"
            left={0}
            top={0}
            zIndex="popover"
            pointerEvents="none"
            maxW="min(300px, calc(100vw - 20px))"
            w="260px"
          >
            <Card.Root
              overflow="hidden"
              variant="elevated"
              boxShadow="lg"
              bg={unavailablePreviewCardBg}
              rounded="2xl"
              borderTopWidth="3px"
              borderTopColor="red.400"
            >
              <Card.Body gap={2} px={4} py={3}>
                <Text
                  fontWeight="semibold"
                  fontSize="sm"
                  color="red.700"
                  _dark={{ color: 'red.300' }}
                >
                  {t('pooling.fleetTimeline.editUnavailable.title')}
                </Text>
                <Text fontSize="xs" color="fg.muted" lineClamp={2}>
                  {ownerUnavailablePreviewData.periodLabel}
                </Text>
                {ownerUnavailablePreviewData.comment ? (
                  <Text fontSize="sm" whiteSpace="pre-wrap" lineClamp={6}>
                    {ownerUnavailablePreviewData.comment}
                  </Text>
                ) : (
                  <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                    {t('pooling.fleetTimeline.unavailablePreview.noComment')}
                  </Text>
                )}
              </Card.Body>
            </Card.Root>
          </Box>,
          document.body
        )}
    </>
  )
}
