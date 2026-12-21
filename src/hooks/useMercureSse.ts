import { useEffect, useRef } from 'react'

import { env } from '@/config/env'
import {
  isHttpStatusInfrastructureFailure,
  notifyMercureHubLikelyDown,
} from '@/services/serviceReachabilityMonitor'
import { readSseStream } from '@/utils/sseParser'

const BACKOFF_BASE_MS = 1000
const BACKOFF_MAX_MS = 30000

/**
 * The hub refuses the token itself (expired, or signed for another hub). Retrying with the same
 * token cannot succeed: the effect reconnects as soon as a new token is handed over.
 */
const isTokenRefused = (status: number) => status === 401 || status === 403

interface UseMercureSseOptions {
  topics: string[]
  mercureToken: string | null
  enabled?: boolean
  onData: (data: string) => void
  onConnectionStateChange?: (connected: boolean) => void
}

/**
 * Shared Mercure SSE transport based on fetch + ReadableStream.
 * Allows Authorization header usage (unlike EventSource).
 */
export function useMercureSse({
  topics,
  mercureToken,
  enabled = true,
  onData,
  onConnectionStateChange,
}: UseMercureSseOptions): void {
  const onDataRef = useRef(onData)
  onDataRef.current = onData

  const onConnectionStateChangeRef = useRef(onConnectionStateChange)
  onConnectionStateChangeRef.current = onConnectionStateChange

  /** Primitive: same topics with a new array instance each render must not reconnect SSE. */
  const topicsSignature =
    Array.isArray(topics) && topics.length > 0
      ? JSON.stringify([...topics].sort())
      : ''

  useEffect(() => {
    const hubUrl = env.MERCURE_PUBLIC_URL
    const ok =
      enabled &&
      !!mercureToken &&
      topicsSignature.length > 0 &&
      typeof hubUrl === 'string'
    if (!ok) return

    const topicList = JSON.parse(topicsSignature) as string[]

    let backoff = BACKOFF_BASE_MS
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let aborted = false
    let abort: () => void = () => {}

    const connect = async () => {
      if (aborted) return
      // Mercure 1.0 selects topics with `match` (exact IRIs, which is all we subscribe to);
      // the 0.x `topic` parameter is refused with a 400.
      const params = new URLSearchParams()
      for (const topic of topicList) {
        params.append('match', topic)
      }
      const url = `${hubUrl}?${params.toString()}`

      const ctrl = new AbortController()
      abort = () => ctrl.abort()

      try {
        const res = await fetch(url, {
          signal: ctrl.signal,
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${mercureToken}`,
          },
        })

        if (!res.ok) {
          onConnectionStateChangeRef.current?.(false)
          if (isHttpStatusInfrastructureFailure(res.status)) {
            notifyMercureHubLikelyDown()
          }
          if (!aborted && !isTokenRefused(res.status)) {
            const delay = Math.min(backoff, BACKOFF_MAX_MS)
            backoff = Math.min(backoff * 2, BACKOFF_MAX_MS)
            timeoutId = setTimeout(connect, delay)
          }
          return
        }

        onConnectionStateChangeRef.current?.(true)
        backoff = BACKOFF_BASE_MS
        if (!res.body) {
          onConnectionStateChangeRef.current?.(false)
          timeoutId = setTimeout(connect, backoff)
          return
        }

        // The shared parser keeps an event whose lines are split across network chunks.
        await readSseStream(res.body, ({ data }) => {
          if (!aborted && data.trim() !== '') onDataRef.current(data.trim())
        })

        onConnectionStateChangeRef.current?.(false)
        if (!aborted) {
          timeoutId = setTimeout(connect, backoff)
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return
        }
        onConnectionStateChangeRef.current?.(false)
        notifyMercureHubLikelyDown()
        if (!aborted) {
          const delay = Math.min(backoff, BACKOFF_MAX_MS)
          backoff = Math.min(backoff * 2, BACKOFF_MAX_MS)
          timeoutId = setTimeout(connect, delay)
        }
      }
    }

    void connect()

    return () => {
      aborted = true
      abort()
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
      onConnectionStateChangeRef.current?.(false)
    }
  }, [enabled, mercureToken, topicsSignature])
}
