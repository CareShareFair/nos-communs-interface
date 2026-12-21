/** Population figures, formatted for the reader's language ("54 372" in French). */
export const formatPopulation = (value: number, language: string) =>
  new Intl.NumberFormat(language).format(value)

/** Digits of a population field; empty when nothing usable was typed. */
export const normalizePopulationInput = (raw: string) =>
  raw
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 9)

/** A positive whole number of inhabitants, or null. */
export const parsePopulation = (raw: string | null | undefined) => {
  if (!raw) return null
  const value = Number(normalizePopulationInput(raw))
  return Number.isInteger(value) && value > 0 ? value : null
}
