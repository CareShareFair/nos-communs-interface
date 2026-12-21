import { TodayBoard } from './TodayBoard'
import { useToday } from './useToday'

/** « Aujourd'hui » wired to the server: the admin home's first section. */
export function TodaySection() {
  const today = useToday()
  return (
    <TodayBoard
      board={today.board}
      loading={today.loading}
      failed={today.failed}
      onRetry={today.reload}
    />
  )
}
