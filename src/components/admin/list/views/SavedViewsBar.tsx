import { Button, HStack, Text } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPin, LuTriangleAlert, LuUsers } from 'react-icons/lu'

import { toaster } from '@/components/ui/toaster'

import { AdminOperationsError } from '../../operations/adminOperationsApi'
import type { ListEntityConfig } from '../core/entityConfig'
import type { ListUrlActions, ListUrlState } from '../useListUrlState'
import type { ListViewEntry } from './savedViews'
import { useSavedViews, type ViewTarget } from './useSavedViews'
import { ViewActionsMenu } from './ViewActionsMenu'
import { type ViewDialogMode, ViewNameDialog } from './ViewNameDialog'

const T = 'admin:list.views'
const SERVER_TARGETS: readonly ViewTarget[] = ['private', 'team', 'local']

/** The words of a refused server call: known codes said our way, the rest generic. */
export function viewErrorKey(error: unknown): string {
  if (error instanceof AdminOperationsError) {
    if (error.code === 'not_owner') return `${T}.errors.notOwner`
    if (error.code === 'invalid_view') return `${T}.errors.invalid`
    if (error.notFound) return `${T}.errors.notFound`
  }
  return `${T}.errors.generic`
}

/**
 * The views of a list, above its table: built-in ones from the entity's configuration, the
 * pinned server views, the views of this browser, then the other server views (the admin's
 * and the team's). Views are navigation, so each one is a toggle button (`aria-pressed` on the
 * lit one), not a tab panel. When the list on screen no longer matches the lit view, « Vue
 * modifiée » offers to save it.
 */
export function SavedViewsBar<Row>({
  config,
  state,
  actions,
  onNavigate,
}: {
  config: ListEntityConfig<Row>
  state: Pick<ListUrlState, 'spec' | 'view'>
  actions: Pick<ListUrlActions, 'setView' | 'setViewPointer'>
  /** A view was opened: the caller drops what belonged to the previous list (the selection). */
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  const views = useSavedViews(config, state, actions)
  const [dialog, setDialog] = useState<ViewDialogMode | null>(null)
  const [importing, setImporting] = useState(false)
  const { active, serverAvailable } = views
  const targets = serverAvailable ? SERVER_TARGETS : []

  const attempt = (action: () => Promise<unknown>) =>
    action().catch((error: unknown) =>
      toaster.create({ type: 'error', title: t(viewErrorKey(error)) })
    )

  const nameOf = (view: ListViewEntry) =>
    view.builtin ? t(view.labelKey ?? '') : (view.name ?? '')
  const isLit = (view: ListViewEntry) =>
    active?.kind === 'known' && active.view.id === view.id
  const local = useMemo(
    () => views.views.filter((view) => view.source === 'local'),
    [views.views]
  )
  const askName = (target?: ViewTarget) =>
    setDialog({ kind: 'create', initialName: '', target })

  const importLocal = () => {
    setImporting(true)
    attempt(async () => {
      const report = await views.importLocal()
      toaster.create({
        type: report.refused.length > 0 ? 'warning' : 'success',
        title: t(`${T}.imported`, {
          count: report.created.length + report.skipped.length,
        }),
        description:
          report.refused.length > 0
            ? t(`${T}.importRefused`, { count: report.refused.length })
            : undefined,
      })
    }).finally(() => setImporting(false))
  }

  const actionsOf = (view: ListViewEntry) => {
    const name = nameOf(view)
    const rename = () => setDialog({ kind: 'rename', id: view.id, name })
    if (view.source === 'local') {
      const index = local.indexOf(view)
      return (
        <ViewActionsMenu
          name={name}
          source="local"
          canMoveLeft={index > 0}
          canMoveRight={index < local.length - 1}
          serverAvailable={serverAvailable}
          onRename={rename}
          onMove={(delta) => views.move(view.id, delta)}
          onPromote={(visibility) =>
            attempt(() => views.promote(view.id, visibility))
          }
          onDelete={() => setDialog({ kind: 'delete', id: view.id, name })}
        />
      )
    }
    const server = view.server
    if (!server?.canEdit) return null
    return (
      <ViewActionsMenu
        name={name}
        source="server"
        pinned={server.pinned}
        team={server.visibility === 'team'}
        watched={server.signalThreshold !== null}
        onRename={rename}
        onTogglePin={() => attempt(() => views.togglePin(view.id))}
        onShare={(team) => attempt(() => views.share(view.id, team))}
        onWatch={() =>
          setDialog({
            kind: 'watch',
            id: view.id,
            name,
            threshold: server.signalThreshold,
          })
        }
        onDelete={() =>
          setDialog({
            kind: 'delete',
            id: view.id,
            name,
            bodyKey:
              server.visibility === 'team'
                ? 'deleteBodyTeam'
                : 'deleteBodyServer',
          })
        }
      />
    )
  }

  /** Pinned, shared, degraded: small marks after the name, said to screen readers. */
  const marksOf = (view: ListViewEntry) => {
    const server = view.server
    if (!server) return null
    const owner =
      server.visibility === 'team' && !server.mine && server.owner
        ? t(`${T}.sharedBy`, { name: server.owner.name })
        : t(`${T}.team`)
    return (
      <>
        {server.pinned && <LuPin aria-label={t(`${T}.pinned`)} />}
        {server.visibility === 'team' && (
          <LuUsers aria-label={owner} title={owner} />
        )}
        {!server.specComplete && (
          <LuTriangleAlert
            aria-label={t(`${T}.degraded`)}
            title={t(`${T}.degraded`)}
            color="var(--chakra-colors-fg-warning)"
          />
        )}
      </>
    )
  }

  const activeServer = active?.kind === 'known' ? active.view.server : undefined
  const canSaveActive =
    active?.kind === 'known' &&
    !active.view.builtin &&
    (active.view.source === 'local' || Boolean(activeServer?.canEdit))

  return (
    <>
      <HStack gap="3" wrap="wrap" justify="space-between">
        <HStack role="group" aria-label={t(`${T}.label`)} gap="1" wrap="wrap">
          {views.views.map((view) => {
            const lit = isLit(view)
            return (
              <HStack key={view.id} gap="0">
                <Button
                  size="sm"
                  variant={lit ? 'subtle' : 'ghost'}
                  colorPalette={lit ? 'blue' : 'gray'}
                  aria-pressed={lit}
                  onClick={() => {
                    if (lit && active?.kind === 'known' && !active.modified)
                      return
                    views.open(view)
                    onNavigate?.()
                  }}
                >
                  {nameOf(view)}
                  {marksOf(view)}
                  {lit && active?.kind === 'known' && active.modified && (
                    <Text as="span" aria-hidden color="fg.muted">
                      *
                    </Text>
                  )}
                </Button>
                {!view.builtin && actionsOf(view)}
              </HStack>
            )
          })}
          {active?.kind === 'unsaved' && (
            <Button
              size="sm"
              variant="subtle"
              colorPalette="orange"
              aria-pressed
            >
              {t(`${T}.unsaved`)}
            </Button>
          )}
        </HStack>

        <HStack gap="2" wrap="wrap">
          {serverAvailable && local.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              loading={importing}
              onClick={importLocal}
            >
              {t(`${T}.importLocal`, { count: local.length })}
            </Button>
          )}
          {active?.kind === 'unsaved' && (
            <Button size="sm" variant="outline" onClick={() => askName()}>
              {t(`${T}.saveUnder`)}
            </Button>
          )}
          {active?.kind === 'known' && active.modified && (
            <>
              <Text fontSize="sm" color="fg.muted">
                {t(`${T}.modified`)} ·
              </Text>
              {canSaveActive ? (
                <>
                  <Button
                    size="sm"
                    colorPalette="blue"
                    onClick={() => attempt(views.save)}
                  >
                    {t(`${T}.save`)}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => askName()}>
                    {t(`${T}.saveAs`)}
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => askName()}>
                  {t(`${T}.saveAsNew`)}
                </Button>
              )}
              {serverAvailable && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => askName('team')}
                >
                  {t(`${T}.saveForTeam`)}
                </Button>
              )}
            </>
          )}
        </HStack>
      </HStack>

      <ViewNameDialog
        mode={dialog}
        targets={targets}
        onClose={() => setDialog(null)}
        onCreate={(name, target) => attempt(() => views.saveAs(name, target))}
        onRename={(id, name) => attempt(() => views.rename(id, name))}
        onDelete={(id) => attempt(() => views.remove(id))}
        onWatch={(id, threshold) => attempt(() => views.watch(id, threshold))}
      />
    </>
  )
}
