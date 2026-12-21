import { useNewSearchFeature } from '@/hooks/featureFlags'

/**
 * i18n context of the "my searches" wording (menu, title, empty state).
 *
 * Saving a search with all its criteria happens on the new search page only. While the
 * `new-search` flag is off, members get the former search page, which has no "Save" button
 * and creates an alert from a search without results: they keep the former "my alerts"
 * wording (the `_legacy` keys), whose empty state says so. Drop this with the flag (US-29).
 */
export const savedSearchesContext = (
  newSearch: boolean,
  context?: 'circle'
): string | undefined => {
  if (newSearch) {
    return context
  }

  return context ? `${context}_legacy` : 'legacy'
}

/** `savedSearchesContext` for the signed-in member's `new-search` flag. */
export const useSavedSearchesContext = (
  context?: 'circle'
): string | undefined => savedSearchesContext(useNewSearchFeature(), context)
