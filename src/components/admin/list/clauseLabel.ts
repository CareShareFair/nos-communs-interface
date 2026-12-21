import type { ListFieldConfig } from './core/entityConfig'
import type { ListFilter } from './core/listSpec'

/**
 * How a clause reads in a chip, a popover title or a screen reader: "Compte est désactivé",
 * "Créé le entre le 01/11/2026 et le 15/11/2026", "Nom contient dupont". The operator words are
 * interface labels only; the wire keeps the contract's vocabulary.
 */

type Translate = (key: string, options?: Record<string, unknown>) => string

const L = 'admin:list'

/** `2026-11-01` as `01/11/2026`, without going through a `Date` (no zone drift). */
export function formatDay(day: string): string {
  const [year, month, date] = day.split('-')
  return year && month && date ? `${date}/${month}/${year}` : day
}

/** `30d` as "30 derniers jours", `1w` as "dernière semaine". */
export function formatDuration(duration: string, t: Translate): string {
  const count = Number.parseInt(duration.slice(0, -1), 10)
  const unit = duration.slice(-1)
  return t(`${L}.durations.${unit}`, { count })
}

export function choiceLabel<Row>(
  field: ListFieldConfig<Row>,
  value: string,
  t: Translate
): string {
  const choice = field.choices?.find((item) => item.value === value)
  return choice ? t(choice.labelKey) : value
}

/** The label of a looked-up value (a community's name), when known. */
export type ValueLabelOf = (field: string, value: string) => string | undefined

export function clauseLabel<Row>(
  field: ListFieldConfig<Row> | undefined,
  filter: ListFilter,
  t: Translate,
  valueLabelOf?: ValueLabelOf
): string {
  const label = field ? t(field.labelKey) : filter.field
  // « Sans communauté », « Avec une communauté »: the field's own words for emptiness.
  if (field?.values && filter.op === 'is_empty')
    return t(field.values.emptyLabelKey)
  if (field?.values && filter.op === 'is_not_empty')
    return t(field.values.notEmptyLabelKey)
  const op = t(`${L}.ops.${filter.op}`)
  const [first, second] = filter.values

  switch (filter.op) {
    case 'in':
    case 'not_in':
      return t(`${L}.chip.values`, {
        field: label,
        op,
        values: filter.values
          .map(
            (value) =>
              valueLabelOf?.(filter.field, value) ??
              (field ? choiceLabel(field, value, t) : value)
          )
          .join(t(`${L}.chip.or`)),
      })
    case 'between':
      return t(`${L}.chip.between`, {
        field: label,
        from: formatDay(first),
        to: formatDay(second),
      })
    case 'before':
    case 'after':
      return t(`${L}.chip.values`, {
        field: label,
        op,
        values: formatDay(first),
      })
    case 'last':
      return t(`${L}.chip.last`, {
        field: label,
        duration: formatDuration(first, t),
      })
    case 'older_than':
      return t(`${L}.chip.olderThan`, {
        field: label,
        duration: t(`${L}.amounts.${first.slice(-1)}`, {
          count: Number.parseInt(first.slice(0, -1), 10),
        }),
      })
    case 'is_empty':
    case 'is_not_empty':
      return t(`${L}.chip.noValues`, { field: label, op })
    default:
      return t(`${L}.chip.values`, { field: label, op, values: first })
  }
}
