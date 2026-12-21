import 'swiper/css'

import {
  Box,
  SimpleGrid,
  type SimpleGridProps,
  useBreakpointValue,
} from '@chakra-ui/react'
import { ReactNode, useMemo } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'

interface CardListSwiperProps<T> {
  items: T[]
  /** Stable key for each item. */
  getKey: (item: T, index: number) => string | number
  /** Renders a single card. Reused for both the swiper slides and the grid. */
  renderCard: (item: T, index: number) => ReactNode
  /** Desktop grid columns (mobile uses the swiper instead). */
  columns?: SimpleGridProps['columns']
  /** Gap for the desktop grid. */
  gap?: SimpleGridProps['gap']
  /** Visual hint that the underlying data is refetching. */
  loading?: boolean
}

// Shared swiper tuning — mirrors the inline configs previously duplicated
// across MyMaterialsView / UserBookingsSection / CommunitiesList.
const SWIPER_CONFIG = {
  spaceBetween: 16,
  slidesPerView: 1.2,
  breakpoints: {
    640: { slidesPerView: 2, spaceBetween: 16 },
  },
  touchStartPreventDefault: false,
  touchMoveStopPropagation: true,
  watchOverflow: true,
  resistance: true,
  resistanceRatio: 0.85,
} as const

/**
 * Renders a list of cards as a horizontal swiper on mobile and a responsive
 * grid on desktop (≥ lg). Keeps card lists in `viewMode === card` from forcing
 * long vertical scrolls on small screens.
 */
export function CardListSwiper<T>({
  items,
  getKey,
  renderCard,
  columns = { base: 1, sm: 2, md: 3, xl: 4 },
  gap = 6,
  loading = false,
}: CardListSwiperProps<T>) {
  const isMobile = useBreakpointValue({ base: true, lg: false })
  const opacity = loading ? 0.6 : 1

  // `useBreakpointValue` is undefined on the very first render — default to the
  // grid to avoid a flash of the swiper on desktop.
  const swiperConfig = useMemo(() => SWIPER_CONFIG, [])

  if (isMobile) {
    return (
      <Box opacity={opacity} transition="opacity 0.2s">
        <Swiper {...swiperConfig}>
          {items.map((item, index) => (
            <SwiperSlide key={getKey(item, index)} style={{ height: 'auto' }}>
              {renderCard(item, index)}
            </SwiperSlide>
          ))}
        </Swiper>
      </Box>
    )
  }

  return (
    <SimpleGrid
      columns={columns}
      gap={gap}
      alignItems="stretch"
      opacity={opacity}
      transition="opacity 0.2s"
    >
      {items.map((item, index) => (
        <Box key={getKey(item, index)}>{renderCard(item, index)}</Box>
      ))}
    </SimpleGrid>
  )
}
