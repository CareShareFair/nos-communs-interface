import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors'

export const toDateInputValue = (value?: string | null) => {
  if (!value) return ''
  return value.split('T')[0] ?? ''
}

export const isForbiddenApolloError = (error?: unknown) => {
  if (!error) return false

  if (CombinedGraphQLErrors.is(error)) {
    return error.errors.some((item) => {
      const code = String(item.extensions?.code ?? '').toLowerCase()
      const status = Number(item.extensions?.status ?? 0)
      const message = String(item.message ?? '').toLowerCase()
      return (
        status === 403 ||
        code.includes('forbidden') ||
        message.includes('forbidden') ||
        message.includes('unauthorized')
      )
    })
  }

  if (ServerError.is(error) && error.statusCode === 403) {
    return true
  }

  const networkStatus =
    error &&
    typeof error === 'object' &&
    'networkError' in error &&
    (error as { networkError?: { statusCode?: number } }).networkError &&
    typeof (error as { networkError: { statusCode?: number } }).networkError
      .statusCode === 'number'
      ? (error as { networkError: { statusCode: number } }).networkError
          .statusCode
      : undefined

  return networkStatus === 403
}

export const formatSubscriptionPeriod = (
  startDate?: string | null,
  endDate?: string | null
) => {
  const start = toDateInputValue(startDate)
  const end = toDateInputValue(endDate)
  if (!start && !end) return '-'
  if (start && end) return `${start} -> ${end}`
  return start || end
}
