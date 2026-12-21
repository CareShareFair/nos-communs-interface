export const CUSTOM_FIELD_TYPES = ['text', 'number', 'date', 'boolean'] as const

export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number]

export type CustomFieldValue = {
  label: string
  type: CustomFieldType
  value: string
}

export type CustomFieldSuggestion = {
  label: string
  type: CustomFieldType
  uses: number
}

const isCustomFieldType = (value: unknown): value is CustomFieldType =>
  typeof value === 'string' &&
  (CUSTOM_FIELD_TYPES as readonly string[]).includes(value)

/** The API exposes the column as an untyped Iterable: keep only well-formed entries. */
export function parseCustomFields(raw: unknown): CustomFieldValue[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const { label, type, value } = entry as Record<string, unknown>
    if (typeof label !== 'string' || !isCustomFieldType(type)) return []
    return [{ label, type, value: typeof value === 'string' ? value : '' }]
  })
}

export function parseCustomFieldSuggestions(
  fieldsJson?: string | null
): CustomFieldSuggestion[] {
  if (!fieldsJson) return []
  try {
    const parsed: unknown = JSON.parse(fieldsJson)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((entry) => {
      const { label, type, uses } = (entry ?? {}) as Record<string, unknown>
      if (typeof label !== 'string' || !isCustomFieldType(type)) return []
      return [{ label, type, uses: typeof uses === 'number' ? uses : 0 }]
    })
  } catch {
    return []
  }
}

const normalizeLabel = (label: string) => label.trim().toLocaleLowerCase()

/** Suggestions whose label is not already on the material. */
export function availableSuggestions(
  suggestions: CustomFieldSuggestion[],
  current: Pick<CustomFieldValue, 'label'>[]
): CustomFieldSuggestion[] {
  const used = new Set(current.map((field) => normalizeLabel(field.label)))
  return suggestions.filter(
    (suggestion) => !used.has(normalizeLabel(suggestion.label))
  )
}

export function hasLabel(
  current: Pick<CustomFieldValue, 'label'>[],
  label: string
): boolean {
  const wanted = normalizeLabel(label)
  return current.some((field) => normalizeLabel(field.label) === wanted)
}

/** Human-readable value for read-only displays (log book). */
export function formatCustomFieldValue(
  field: CustomFieldValue,
  {
    locale,
    yes,
    no,
  }: {
    locale: string
    yes: string
    no: string
  }
): string {
  if (field.value === '') return '—'
  switch (field.type) {
    case 'boolean':
      return field.value === 'true' ? yes : no
    case 'number': {
      const number = Number(field.value)
      return Number.isFinite(number)
        ? new Intl.NumberFormat(locale).format(number)
        : field.value
    }
    case 'date': {
      const [year, month, day] = field.value.split('-').map(Number)
      if (!year || !month || !day) return field.value
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
        new Date(year, month - 1, day)
      )
    }
    default:
      return field.value
  }
}
