import { CombinedGraphQLErrors } from '@apollo/client/errors'

/**
 * The messages of the GraphQL errors behind an Apollo error. Apollo Client 4 throws a
 * `CombinedGraphQLErrors` whose list is `errors`; Apollo 3 used `graphQLErrors`, still read so
 * that an error built by hand (tests, older wrappers) keeps working. Empty for anything else,
 * a network error included.
 */
export const graphqlErrorMessages = (error: unknown): string[] => {
  if (CombinedGraphQLErrors.is(error)) {
    return error.errors
      .map((graphqlError) => graphqlError.message)
      .filter((message): message is string => Boolean(message))
  }
  if (error && typeof error === 'object' && 'graphQLErrors' in error) {
    const legacy = (error as { graphQLErrors?: Array<{ message?: string }> })
      .graphQLErrors
    if (Array.isArray(legacy)) {
      return legacy
        .map((graphqlError) => graphqlError?.message)
        .filter((message): message is string => Boolean(message))
    }
  }
  return []
}
