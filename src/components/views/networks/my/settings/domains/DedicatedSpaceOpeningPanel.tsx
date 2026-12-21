import { useQuery } from '@apollo/client/react'
import React, { useMemo, useState } from 'react'

import { crossWithSession } from '@/auth/sessionHandoff'
import { useAuth } from '@/auth/useAuth'
import { reachableSpaceUrl } from '@/config/env'
import { NetworkBrandingSettingsDocument } from '@/graphql/api/generated'
import { useMercureSse } from '@/hooks/useMercureSse'
import { useMercureSubscribeToken } from '@/hooks/useMercureSubscribeToken'

import {
  DedicatedSpaceOpening,
  type OpeningState,
} from './DedicatedSpaceOpening'

interface OpeningPayload {
  state?: OpeningState
  reason?: string | null
  sentAt?: string
}

/**
 * Follows a space being opened, live.
 *
 * Two sources, deliberately. Mercure carries each transition the moment the reconciler makes
 * it, which is what makes the screen feel alive; a slow poll runs underneath because the hub
 * is the one part of this that may be down, and "your space never opened" is a worse outcome
 * than one extra query a quarter of a minute.
 *
 * The poll is also what settles the end: `dedicatedSpaceUrl` is the API's own answer to "does
 * this host serve", so the door appears when the API says so rather than when a message said
 * it would.
 */
export const DedicatedSpaceOpeningPanel = ({
  slug,
  networkIri,
}: {
  slug: string
  networkIri: string
}) => {
  const { token } = useAuth()
  const [announced, setAnnounced] = useState<OpeningPayload | null>(null)

  const { token: mercureToken, topics } = useMercureSubscribeToken(token)

  const topic = useMemo(
    () =>
      topics.find((candidate) =>
        candidate.endsWith(`/networks/${slug}/dedicated-space`)
      ) ?? null,
    [topics, slug]
  )

  useMercureSse({
    topics: topic ? [topic] : [],
    mercureToken,
    enabled: Boolean(mercureToken && topic),
    onData: (data) => {
      try {
        setAnnounced(JSON.parse(data) as OpeningPayload)
      } catch {
        // A malformed message costs this screen its liveness, never its correctness: the poll
        // below still knows when the space is up.
      }
    },
  })

  const { data } = useQuery(NetworkBrandingSettingsDocument, {
    variables: { id: networkIri },
    pollInterval: 15_000,
    fetchPolicy: 'network-only',
  })

  const raw = data?.network?.dedicatedSpaceUrl ?? null
  // The API answers with a host and no port, which is right for every space but one opened on a
  // developer's machine — where the countdown would otherwise redirect to a dead address.
  const url = raw === null ? null : reachableSpaceUrl(raw)

  // The API's answer wins over the announcement: a message can be late or lost, a serving host
  // cannot be imagined.
  const state: OpeningState = url ? 'ready' : (announced?.state ?? 'preparing')

  // Crossing carries the session over, once. A space keeps a host-only cookie — its session
  // has no business being readable by the platform or by the space next door — so nothing is
  // shared: the refresh token this browser already holds is parked behind a key that lives a
  // minute, dies on first read and is refused anywhere but the space it names.
  //
  // It lands on the white-label settings rather than the space's home: whoever just opened a
  // space has its identity left to set up, and that is the next thing they came to do.
  return (
    <DedicatedSpaceOpening
      state={state}
      reason={announced?.reason ?? null}
      url={url}
      onEnter={(target) =>
        void crossWithSession(
          new URL(`/n/${slug}/settings/white-label`, target).toString()
        )
      }
    />
  )
}
