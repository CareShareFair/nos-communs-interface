import { CombinedGraphQLErrors } from '@apollo/client/errors'

export const FIELD_TO_STEP: Record<string, number> = {
  email: 1,
  password: 1,
  firstname: 2,
  lastname: 2,
  gender: 2,
  birthDate: 2,
  avatar: 2,
  bio: 2,
  countryCode: 2,
  nationalNumber: 2,
  phoneNumberObject: 2,
  address: 3,
  streetAddress: 3,
  postalCode: 3,
  city: 3,
  country: 3,
  latitude: 3,
  longitude: 3,
  themeMode: 4,
  abbreviatedName: 4,
  preferedCommunicationMode: 4,
  weekStartDay: 4,
}

export const getFirstErrorStep = (
  errors: Record<string, string>
): number | null => {
  let minStep = Infinity
  for (const field in errors) {
    // Handle potential prefixes like "input." from some GraphQL implementations
    const normalizedField = field.startsWith('input.') ? field.slice(6) : field
    const step = FIELD_TO_STEP[normalizedField] || FIELD_TO_STEP[field]
    if (step !== undefined && step < minStep) {
      minStep = step
    }
  }
  return minStep === Infinity ? null : minStep
}

export const extractViolations = (error: any): any[] => {
  const violations: any[] = []

  if (CombinedGraphQLErrors.is(error)) {
    error.errors.forEach((ge: any) => {
      if (ge.extensions?.violations) {
        violations.push(...ge.extensions.violations)
      }
    })
  } else {
    const gqlErrors = error.graphQLErrors || error.errors || []
    if (Array.isArray(gqlErrors)) {
      gqlErrors.forEach((ge: any) => {
        if (ge.extensions?.violations) {
          violations.push(...ge.extensions.violations)
        }
      })
    }
  }

  // Fallback for some error structures where extensions might be at the top level
  if (violations.length === 0 && error.extensions?.violations) {
    violations.push(...error.extensions.violations)
  }

  return violations
}

export const getViolationsMap = (error: any): Record<string, string> => {
  const violations = extractViolations(error)
  const map: Record<string, string> = {}
  violations.forEach((v) => {
    const path = v.path || v.propertyPath
    if (path) {
      map[path] = v.message
    }
  })
  return map
}
