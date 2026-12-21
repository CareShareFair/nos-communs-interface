'use client'

import { useEffect } from 'react'

import { useAuth } from '@/auth/useAuth'
import { useContext } from '@/hooks/useContext'
import { PostHogService } from '@/services/tracking'
import { analyticsGroupsFor } from '@/services/tracking/analyticsGroups'

/** Keeps the PostHog groups in step with the context the person is acting in. Renders nothing. */
export const AnalyticsGroupsSync = () => {
  const { user } = useAuth()
  const { contextIri } = useContext()

  useEffect(() => {
    PostHogService.setGroups(analyticsGroupsFor(user, contextIri))
  }, [user, contextIri])

  return null
}
