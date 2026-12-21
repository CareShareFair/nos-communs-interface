import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'

import { WHERE_CIRCLE_PREFIX } from '../searchParams'
import { type SavedSearchLabels, whereSlugLabel } from './savedSearchDraft'

type Options = {
  /** Label of a category slug (the page's counters know them; "my searches" does not). */
  categoryLabel?: (slug: string) => string
  /** "for <circle>", when the search is made for a community. */
  forName?: string | null
}

/**
 * The labels a saved search's recap needs: translations, short dates, category labels when the
 * caller has them, and the names of my communities for the "where" entries (anything else is
 * shown as its slug).
 */
export const useSavedSearchLabels = ({
  categoryLabel,
  forName = null,
}: Options = {}): SavedSearchLabels => {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()

  const circleNames = useMemo(() => {
    const names = new Map<string, string>()
    for (const edge of user?.circleMemberships?.edges ?? []) {
      const circle = edge?.node?.circle
      if (circle?.slug && circle.name) {
        names.set(circle.slug, circle.name)
      }
    }

    return names
  }, [user])

  const whereLabel = useCallback(
    (entry: string) =>
      (entry.startsWith(WHERE_CIRCLE_PREFIX) &&
        circleNames.get(entry.slice(WHERE_CIRCLE_PREFIX.length))) ||
      whereSlugLabel(entry),
    [circleNames]
  )

  const language = i18n?.language
  const formatDay = useCallback(
    (day: string) =>
      new Date(`${day}T00:00:00`).toLocaleDateString(language, {
        day: 'numeric',
        month: 'short',
      }),
    [language]
  )

  return useMemo(
    () => ({
      t: (key: string, options?: Record<string, unknown>) =>
        String(t(key, options)),
      categoryLabel: categoryLabel ?? whereSlugLabel,
      formatDay,
      whereLabel,
      forName,
    }),
    [t, categoryLabel, formatDay, whereLabel, forName]
  )
}
