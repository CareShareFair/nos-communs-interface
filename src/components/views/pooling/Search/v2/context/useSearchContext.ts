import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { isTenantHost } from '@/config/env'
import { useBranding } from '@/contexts/BrandingContext'
import { useContext } from '@/hooks/useContext'

import { memberCircleSlugs } from '../searchArgs'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { type AdministeredCircle, administeredCircles } from './forWho'
import { type LockedNetwork, rejectedWhereEntries } from './whereOptions'

/** The community the app is in, when its global context is one. */
export type ContextCircle = { slug: string; name: string }

export type SearchContextState = {
  /** The app's global context: the header the Apollo middleware sends with every request. */
  contextIri: string | null
  /**
   * The community in context, if any: its rate is the price shown, booking is done for it,
   * and its seat is a distance origin. Null in my own or a network's context.
   */
  contextCircle: ContextCircle | null
  /** Circles I administer: the only ones a search can be saved for. */
  administered: AdministeredCircle[]
  /** On a dedicated space, its network: "where" never leaves it. */
  lockedNetwork: LockedNetwork | null
  /** Communities I am an active member of. */
  memberCircles: ReadonlySet<string>
  /**
   * Acting for a community or a network: it sees what is meant for its members too, and who a
   * material is lent to (as a structure, to the members) can narrow the search.
   */
  actsForACommunity: boolean
}

/**
 * The context the page searches in: the app's global context, the one picked in the menu
 * (COM-269). Nothing on the page overrides it per request; switching it from the menu keeps
 * the URL and re-runs the search (`useRefetchOnChange`, `getContextSwitchTargetPath`).
 */
export const useSearchContext = (): SearchContextState => {
  const { user } = useAuth()
  const { contextIri, contextName, contextSlug, isCircle, isNetwork } =
    useContext()
  const branding = useBranding()

  const administered = useMemo(() => administeredCircles(user), [user])
  const memberCircles = useMemo(() => memberCircleSlugs(user), [user])

  const circleSlug = isCircle ? contextSlug : null
  const circleName =
    (circleSlug &&
      (contextName ||
        administered.find((circle) => circle.slug === circleSlug)?.name)) ||
    circleSlug
  const contextCircle = useMemo(
    () => (circleSlug ? { slug: circleSlug, name: circleName! } : null),
    [circleSlug, circleName]
  )

  const lockedSlug = isTenantHost() ? (branding?.networkSlug ?? null) : null
  const lockedName = branding?.networkName ?? ''
  const lockedNetwork = useMemo(
    () => (lockedSlug ? { slug: lockedSlug, name: lockedName } : null),
    [lockedSlug, lockedName]
  )

  return {
    contextIri,
    contextCircle,
    administered,
    lockedNetwork,
    memberCircles,
    actsForACommunity: isCircle || isNetwork,
  }
}

/**
 * Drops the `for` of older URLs (shared links, notification links, saved searches of before
 * COM-269) in place: the search is made in the global context, whatever the link said. Silent,
 * the user did nothing.
 */
export const useLegacyForRemoval = (
  forParam: string | null,
  updateSearch: UpdateSearch
) => {
  const latestRef = useRef(updateSearch)
  latestRef.current = updateSearch
  const present = forParam !== null

  useEffect(() => {
    if (present) {
      latestRef.current({ for: null }, { correction: true })
    }
  }, [present])
}

/**
 * Removes from the URL the "where" entries the API cannot apply (see `rejectedWhereEntries`),
 * so the chips never claim a scope that is not searched, and says so once.
 */
export const useWhereCorrection = (
  where: string[],
  { memberCircles, lockedNetwork }: SearchContextState,
  ignored: ReadonlyArray<string>,
  updateSearch: UpdateSearch
) => {
  const { t } = useTranslation()
  const rejected = rejectedWhereEntries({
    where,
    memberCircles,
    ignored,
    lockedNetwork,
  })
  const rejectedKey = rejected.join(',')

  const latestRef = useRef({ where, updateSearch, t })
  latestRef.current = { where, updateSearch, t }

  useEffect(() => {
    if (!rejectedKey) {
      return
    }
    const {
      where: current,
      updateSearch: update,
      t: translate,
    } = latestRef.current
    const removed = new Set(rejectedKey.split(','))
    const kept = current.filter((entry) => !removed.has(entry))
    toast.info(translate('toasts:pooling.search.v2.where.ignored'))
    update({ in: kept.length > 0 ? kept : null }, { correction: true })
  }, [rejectedKey])
}
