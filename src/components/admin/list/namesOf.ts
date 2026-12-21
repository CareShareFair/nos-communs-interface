/**
 * Names a row carries as a GraphQL `Iterable` (`communityNames`, `networkNames`: a JSON array
 * of strings, sorted by the server; `null` for a reader who may not read them), as a list.
 */
export function namesOf(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? Object.values(value)
      : []
  return list.filter((name): name is string => typeof name === 'string')
}
