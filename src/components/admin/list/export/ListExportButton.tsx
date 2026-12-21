import { Button } from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuDownload } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'
import { downloadBlob } from '@/utils/downloadBlob'

import type { ListSpec } from '../core/listSpec'
import { exportFailureMessage } from './exportMessages'
import { ListExportError, runListExport } from './listExport'

/**
 * Runs « Exporter en CSV »: the list on screen, by the server (`POST /admin/lists/{entity}/export`),
 * downloaded through a blob since a link cannot carry the token. A list whose URL lost a part
 * is refused before anything is sent, with the reason. Shared by the button and the palette.
 */
export function useListExport(spec: ListSpec, ignoredCount: number) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const [running, setRunning] = useState(false)

  const run = useCallback(async () => {
    const number = (value: number) =>
      new Intl.NumberFormat(i18n.language).format(value)
    setRunning(true)
    try {
      const result = await runListExport({
        apiUrl: env.API_URL ?? '',
        spec,
        auth: { token: token ?? undefined, language: i18n.language },
        ignoredCount,
      })
      downloadBlob(result.blob, result.filename)
      if (result.truncated) {
        toast.warning(
          t('admin:list.export.truncated', {
            max: number(result.maxRows),
            total: number(result.rowCount ?? result.maxRows),
          }),
          { autoClose: false }
        )
      } else if (result.rowCount !== null) {
        toast.success(
          t('admin:list.export.done', {
            count: result.rowCount,
            formatted: number(result.rowCount),
          })
        )
      }
    } catch (error) {
      const failure =
        error instanceof ListExportError
          ? error.failure
          : ({ kind: 'failed' } as const)
      toast.error(exportFailureMessage(failure, t))
    } finally {
      setRunning(false)
    }
  }, [spec, ignoredCount, token, i18n.language, t])

  return useMemo(() => ({ run, running }), [run, running])
}

export type ListExporter = ReturnType<typeof useListExport>

/** « Exporter en CSV », disabled while it runs. */
export function ListExportButton({ exporter }: { exporter: ListExporter }) {
  const { t } = useTranslation()
  const { run, running } = exporter

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => void run()}
      loading={running}
      loadingText={t('admin:list.export.running')}
      disabled={running}
    >
      <LuDownload aria-hidden />
      {t('admin:list.export.button')}
    </Button>
  )
}
