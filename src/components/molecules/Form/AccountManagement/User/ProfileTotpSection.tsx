import { Box, Input, QrCode, Stack, Text } from '@chakra-ui/react'
import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { env } from '@/config/env'

const apiBase = () => (env.API_URL as string).replace(/\/$/, '')

type TotpStatus = {
  enabled: boolean
  configAvailable: boolean
}

export const ProfileTotpSection = ({ token }: { token: string | null }) => {
  const { t } = useTranslation()
  const [status, setStatus] = useState<TotpStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(true)
  const [enrollmentToken, setEnrollmentToken] = useState<string | null>(null)
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null)
  const [setupSecret, setSetupSecret] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const authHeaders = useCallback((): HeadersInit => {
    return withContextRequestHeader({
      Authorization: `Bearer ${token ?? ''}`,
      Accept: 'application/json',
    })
  }, [token])

  const loadStatus = useCallback(async () => {
    if (!token) {
      setStatus(null)
      setStatusLoading(false)
      return
    }
    setStatusLoading(true)
    try {
      const res = await fetch(`${apiBase()}/account/totp/status`, {
        headers: authHeaders(),
      })
      // Nos Communs : session expirée (401) = pas d'erreur à montrer ; le jeton est
      // renouvelé automatiquement et la vérification relancée avec le nouveau jeton.
      if (res.status === 401) {
        setStatus(null)
        return
      }
      if (!res.ok) {
        throw new Error(String(res.status))
      }
      const data = (await res.json()) as TotpStatus
      setStatus(data)
    } catch {
      setStatus(null)
      toast.error(t('accountManagement.my.profile.twoFactor.statusError'))
    } finally {
      setStatusLoading(false)
    }
  }, [authHeaders, t, token])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  const onStartSetup = async () => {
    if (!token) {
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`${apiBase()}/account/totp/setup`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      })
      if (res.status === 409) {
        toast.error(t('accountManagement.my.profile.twoFactor.alreadyEnabled'))
        await loadStatus()
        return
      }
      if (res.status === 503) {
        toast.error(
          t('accountManagement.my.profile.twoFactor.adminUnavailable')
        )
        return
      }
      if (!res.ok) {
        throw new Error(String(res.status))
      }
      const data = (await res.json()) as {
        enrollmentToken: string
        otpauthUri: string
        secret?: string
      }
      setEnrollmentToken(data.enrollmentToken)
      setOtpauthUri(data.otpauthUri)
      setSetupSecret(
        typeof data.secret === 'string' && data.secret !== ''
          ? data.secret
          : null
      )
      setCode('')
    } catch {
      toast.error(t('accountManagement.my.profile.twoFactor.setupError'))
    } finally {
      setBusy(false)
    }
  }

  const onConfirm = async () => {
    if (!token || !enrollmentToken) {
      return
    }
    const trimmed = code.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(trimmed)) {
      toast.error(t('accountManagement.my.profile.twoFactor.invalidCode'))
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`${apiBase()}/account/totp/confirm`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ enrollmentToken, code: trimmed }),
      })
      if (res.status === 400) {
        let msg = t('accountManagement.my.profile.twoFactor.confirmError')
        try {
          const err = (await res.json()) as {
            detail?: string
            message?: string
          }
          if (typeof err.detail === 'string' && err.detail !== '') {
            msg = err.detail
          } else if (typeof err.message === 'string' && err.message !== '') {
            msg = err.message
          }
        } catch {
          //
        }
        toast.error(msg)
        return
      }
      if (!res.ok) {
        throw new Error(String(res.status))
      }
      toast.success(t('accountManagement.my.profile.twoFactor.confirmSuccess'))
      setEnrollmentToken(null)
      setOtpauthUri(null)
      setSetupSecret(null)
      setCode('')
      await loadStatus()
    } catch {
      toast.error(t('accountManagement.my.profile.twoFactor.confirmError'))
    } finally {
      setBusy(false)
    }
  }

  const onRemove = async () => {
    if (!token) {
      return
    }
    if (
      !window.confirm(t('accountManagement.my.profile.twoFactor.removeConfirm'))
    ) {
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`${apiBase()}/account/totp`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (res.status === 503) {
        toast.error(
          t('accountManagement.my.profile.twoFactor.adminUnavailable')
        )
        return
      }
      if (!res.ok) {
        throw new Error(String(res.status))
      }
      toast.success(t('accountManagement.my.profile.twoFactor.removeSuccess'))
      await loadStatus()
    } catch {
      toast.error(t('accountManagement.my.profile.twoFactor.removeError'))
    } finally {
      setBusy(false)
    }
  }

  const onCancelScan = () => {
    setEnrollmentToken(null)
    setOtpauthUri(null)
    setSetupSecret(null)
    setCode('')
  }

  const formatSecretForDisplay = (secret: string) => {
    const cleaned = secret.replace(/\s+/g, '').toUpperCase()
    return cleaned.replace(/(.{4})/g, '$1 ').trim()
  }

  const copySetupSecret = async () => {
    if (!setupSecret) {
      return
    }
    const raw = setupSecret.replace(/\s+/g, '')
    try {
      await navigator.clipboard.writeText(raw)
      toast.success(t('accountManagement.my.profile.twoFactor.secretCopied'))
    } catch {
      toast.error(t('accountManagement.my.profile.twoFactor.setupError'))
    }
  }

  if (!token) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('accountManagement.my.profile.twoFactor.needSession')}
      </Text>
    )
  }

  if (statusLoading || status === null) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('accountManagement.my.profile.twoFactor.loadingStatus')}
      </Text>
    )
  }

  if (status.configAvailable === false) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('accountManagement.my.profile.twoFactor.adminUnavailable')}
      </Text>
    )
  }

  if (status.enabled) {
    return (
      <Stack gap={4} alignItems="flex-start">
        <Text fontSize="sm" color="fg.muted">
          {t('accountManagement.my.profile.twoFactor.enabledHint')}
        </Text>
        <Button
          colorPalette="red"
          variant="outline"
          loading={busy}
          onClick={() => void onRemove()}
        >
          {t('accountManagement.my.profile.twoFactor.remove')}
        </Button>
      </Stack>
    )
  }

  if (otpauthUri && enrollmentToken) {
    return (
      <Stack gap={4} alignItems="flex-start" maxW="md">
        <Text fontSize="sm">
          {t('accountManagement.my.profile.twoFactor.scanQr')}
        </Text>
        <Box borderWidth="1px" borderRadius="md" p={2} bg="bg.subtle">
          <QrCode.Root value={otpauthUri} pixelSize={220}>
            <QrCode.Frame />
          </QrCode.Root>
        </Box>
        {setupSecret ? (
          <Field
            label={t(
              'accountManagement.my.profile.twoFactor.manualSecretLabel'
            )}
            helperText={t(
              'accountManagement.my.profile.twoFactor.manualSecretHint'
            )}
          >
            <Stack gap={2} alignItems="flex-start" w="full">
              <Text
                as="code"
                fontSize="sm"
                wordBreak="break-all"
                px={2}
                py={1.5}
                borderRadius="md"
                bg="bg.muted"
                w="full"
              >
                {formatSecretForDisplay(setupSecret)}
              </Text>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void copySetupSecret()}
              >
                {t('accountManagement.my.profile.twoFactor.copySecret')}
              </Button>
            </Stack>
          </Field>
        ) : null}
        <Field
          label={t('accountManagement.my.profile.twoFactor.codeLabel')}
          helperText={t('accountManagement.my.profile.twoFactor.codeHelp')}
        >
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </Field>
        <Stack direction="row" gap={3} flexWrap="wrap">
          <Button
            colorPalette="brand"
            loading={busy}
            onClick={() => void onConfirm()}
          >
            {t('accountManagement.my.profile.twoFactor.confirm')}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onCancelScan}>
            {t('accountManagement.my.profile.twoFactor.cancel')}
          </Button>
        </Stack>
      </Stack>
    )
  }

  return (
    <Stack gap={3} alignItems="flex-start">
      <Button
        colorPalette="brand"
        loading={busy}
        onClick={() => void onStartSetup()}
      >
        {t('accountManagement.my.profile.twoFactor.startSetup')}
      </Button>
    </Stack>
  )
}
