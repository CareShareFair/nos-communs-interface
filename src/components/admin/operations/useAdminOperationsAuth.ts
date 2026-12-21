import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'

import type { OperationsAuth } from './adminOperationsApi'

/** The API URL, the token and the language of the admin calls, read when a call leaves. */
export function useAdminOperationsAuth(): () => OperationsAuth {
  const { i18n } = useTranslation()
  const { token } = useAuth()
  return useCallback(
    () => ({ apiUrl: env.API_URL ?? '', token, language: i18n.language }),
    [token, i18n.language]
  )
}
