type FilterSource = {
  searchTerms?: string
  name?: string
  brand?: string
  model?: string
  reference?: string
}

export type MyMaterialsTextFilters = {
  searchTerms?: string
  name?: string
  brand?: string
  model?: string
  reference?: string
}

export const toOptionalTrimmed = (value?: string): string | undefined => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export const createMyMaterialsTextFilters = (
  source?: FilterSource
): MyMaterialsTextFilters => ({
  searchTerms: toOptionalTrimmed(source?.searchTerms),
  name: toOptionalTrimmed(source?.name),
  brand: toOptionalTrimmed(source?.brand),
  model: toOptionalTrimmed(source?.model),
  reference: toOptionalTrimmed(source?.reference),
})

export const countActiveMyMaterialsTextFilters = (
  filters: MyMaterialsTextFilters
): number => {
  let count = 0
  if (filters.searchTerms) count++
  if (filters.name) count++
  if (filters.brand) count++
  if (filters.model) count++
  if (filters.reference) count++
  return count
}
