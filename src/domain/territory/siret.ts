/**
 * SIRET helpers, mirroring the back's `Siret` value object: 14 digits, checked with the Luhn
 * key INSEE uses, except for La Poste whose establishments (SIREN 356000000) are too many for
 * the key: their SIRET is valid when the sum of its digits is a multiple of 5.
 */
export const SIRET_LENGTH = 14
export const LA_POSTE_SIREN = '356000000'

/** Group sizes of the usual display, "XXX XXX XXX XXXXX". */
const GROUPS = [3, 3, 3, 5]

/** Keeps the digits people typed, at most 14: spaces, dots and dashes are dropped. */
export const normalizeSiret = (raw: string): string =>
  raw.replace(/\D/g, '').slice(0, SIRET_LENGTH)

/** Formats (possibly partial) digits as "XXX XXX XXX XXXXX". */
export const formatSiret = (raw: string): string => {
  const digits = normalizeSiret(raw)
  const parts: string[] = []
  let offset = 0
  for (const size of GROUPS) {
    if (offset >= digits.length) break
    parts.push(digits.slice(offset, offset + size))
    offset += size
  }
  return parts.join(' ')
}

/**
 * Where the caret goes in a formatted value once `digitCount` digits precede it, so typing or
 * deleting in the middle of the number does not throw the caret to the end.
 */
export const caretAfterDigits = (formatted: string, digitCount: number) => {
  if (digitCount <= 0) return 0
  let seen = 0
  for (let index = 0; index < formatted.length; index++) {
    if (/\d/.test(formatted[index])) {
      seen++
      if (seen === digitCount) return index + 1
    }
  }
  return formatted.length
}

export const luhn = (digits: string): boolean => {
  let sum = 0
  let double = false
  for (let index = digits.length - 1; index >= 0; index--) {
    let digit = Number(digits[index])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

export const isValidSiret = (raw: string): boolean => {
  const digits = raw.replace(/[\s.-]+/g, '')
  if (!/^\d{14}$/.test(digits)) return false
  if (digits.startsWith(LA_POSTE_SIREN)) {
    const sum = [...digits].reduce((total, digit) => total + Number(digit), 0)
    return sum % 5 === 0
  }
  return luhn(digits)
}

/** The legal entity: the first nine digits. */
export const sirenOf = (siret: string) => normalizeSiret(siret).slice(0, 9)
