import { ReactNode } from 'react'

import { SegmentedControl } from '@/components/ui/segmented-control'

type ViewMode<T> = {
  value: T
  label: ReactNode
}

export const ToggleViewMode = <T extends string>({
  viewMode,
  onClick,
  availableModes,
}: {
  viewMode: T
  onClick: (mode: T) => void
  availableModes: ViewMode<T>[]
}) => {
  return (
    <SegmentedControl
      hideBelow="md"
      onValueChange={(e) => {
        if (!e.value) {
          return
        }
        if (availableModes.length === 0) {
          return
        }
        // Cycle to the next available mode (wraps around).
        const currentIndex = availableModes.findIndex(
          (mode) => mode.value === viewMode
        )
        const nextIndex = (currentIndex + 1) % availableModes.length
        onClick(availableModes[nextIndex].value)
      }}
      defaultValue={viewMode}
      items={availableModes}
    />
  )
}
