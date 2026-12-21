import { canonicalise, compareFilters } from './canonicalise'
import { type ListPreset, withoutFields } from './entityConfig'
import { emptyListSpec, type ListFilter, type ListSpec } from './listSpec'

/**
 * Quick filters: one-click shortcuts that add their clauses to the list, and take them away
 * on a second click. Unlike tiles, they do not share fields with each other: two shortcuts on
 * different fields stack.
 */

/** The preset's clauses as the canonical spec holds them (set values sorted, deduplicated). */
const canonicalClauses = (
  spec: ListSpec,
  preset: ListPreset
): readonly ListFilter[] =>
  canonicalise({ ...emptyListSpec(spec.entity), filters: preset.filters })
    .filters

const holds = (filters: readonly ListFilter[], clause: ListFilter) =>
  filters.some((filter) => compareFilters(filter, clause) === 0)

/** Every clause of the preset is in the spec, word for word. */
export function isQuickFilterActive(
  spec: ListSpec,
  preset: ListPreset
): boolean {
  const clauses = canonicalClauses(spec, preset)
  if (clauses.length === 0) return false
  const { filters } = canonicalise(spec)
  return clauses.every((clause) => holds(filters, clause))
}

/**
 * Applies the preset — its clauses replace any other clause on the same fields, as a field
 * holds one condition at a time in the interface — or, when it is already applied, removes
 * exactly its clauses and leaves the rest of the list alone.
 */
export function toggleQuickFilter(
  spec: ListSpec,
  preset: ListPreset
): ListSpec {
  const clauses = canonicalClauses(spec, preset)
  if (isQuickFilterActive(spec, preset)) {
    return canonicalise({
      ...spec,
      filters: spec.filters.filter((filter) => !holds(clauses, filter)),
    })
  }
  const fields = [...new Set(clauses.map(({ field }) => field))]
  const kept = withoutFields(spec, fields)
  return canonicalise({ ...kept, filters: [...kept.filters, ...clauses] })
}
