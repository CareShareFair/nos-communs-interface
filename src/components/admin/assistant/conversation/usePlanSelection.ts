import { useMemo, useState } from 'react'

import type { PlanReport, PlanStep } from './plan'
import {
  initialSelection,
  planStepViews,
  selectedStepIds,
  toggleStep,
} from './planCardUtils'

/**
 * The ticked steps of a plan card. A new report (after a click) resets the selection to the
 * steps still to apply.
 */
export function usePlanSelection(
  steps: readonly PlanStep[],
  report: PlanReport | null
) {
  const views = useMemo(() => planStepViews(steps, report), [steps, report])
  const [state, setState] = useState(() => ({
    report,
    selection: initialSelection(views),
  }))
  let selection = state.selection
  if (state.report !== report) {
    selection = initialSelection(views)
    setState({ report, selection })
  }

  const toggle = (id: string, checked: boolean) =>
    setState((current) => ({
      ...current,
      selection: toggleStep(views, current.selection, id, checked),
    }))

  return {
    views,
    selection,
    selectedIds: selectedStepIds(views, selection),
    toggle,
  }
}
