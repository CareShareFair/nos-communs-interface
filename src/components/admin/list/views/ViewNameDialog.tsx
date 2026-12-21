import {
  Button,
  Dialog,
  Field,
  Input,
  NativeSelect,
  Portal,
  Text,
} from '@chakra-ui/react'
import { type FormEvent, useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cleanViewName, VIEW_NAME_MAX_LENGTH } from './savedViews'
import type { ViewTarget } from './useSavedViews'

export type ViewDialogMode =
  | {
      readonly kind: 'create'
      readonly initialName: string
      /** The target picked first; the first of `targets` when left out. */
      readonly target?: ViewTarget
    }
  | { readonly kind: 'rename'; readonly id: string; readonly name: string }
  | {
      readonly kind: 'delete'
      readonly id: string
      readonly name: string
      /** What the deletion does, when not « this browser » (`deleteBody`). */
      readonly bodyKey?: 'deleteBodyServer' | 'deleteBodyTeam'
    }
  | {
      readonly kind: 'watch'
      readonly id: string
      readonly name: string
      readonly threshold: number | null
    }

export const SIGNAL_THRESHOLD_MAX = 1_000_000

/** A threshold typed by the admin: a whole number from 0 to 1 000 000, or null. */
export function readThreshold(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null
  const value = Number(text.trim())
  return value <= SIGNAL_THRESHOLD_MAX ? value : null
}

const T = 'admin:list.views.dialog'

/**
 * Names a new view (and says where it goes, when the server is there), renames one, confirms
 * its deletion, or sets the threshold from which « Aujourd'hui » watches it.
 */
export function ViewNameDialog({
  mode,
  targets = [],
  onClose,
  onCreate,
  onRename,
  onDelete,
  onWatch,
}: {
  mode: ViewDialogMode | null
  /** Where a new view may go; empty when only this browser is possible. */
  targets?: readonly ViewTarget[]
  onClose: () => void
  onCreate: (name: string, target: ViewTarget) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onWatch?: (id: string, threshold: number | null) => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [target, setTarget] = useState<ViewTarget>('local')
  const [threshold, setThreshold] = useState('')
  const [touched, setTouched] = useState(false)
  const formId = useId()

  useEffect(() => {
    if (!mode) return
    if (mode.kind === 'watch') {
      setThreshold(mode.threshold === null ? '1' : String(mode.threshold))
    } else {
      setName(mode.kind === 'create' ? mode.initialName : mode.name)
    }
    if (mode.kind === 'create') setTarget(mode.target ?? targets[0] ?? 'local')
    setTouched(false)
  }, [mode, targets])

  const cleaned = cleanViewName(name)
  const typedThreshold = readThreshold(threshold)
  const invalid =
    touched &&
    (mode?.kind === 'watch' ? typedThreshold === null : cleaned === '')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!mode) return
    if (mode.kind === 'delete') onDelete(mode.id)
    else if (mode.kind === 'watch') {
      if (typedThreshold === null) return setTouched(true)
      onWatch?.(mode.id, typedThreshold)
    } else if (cleaned === '') return setTouched(true)
    else if (mode.kind === 'create') onCreate(cleaned, target)
    else onRename(mode.id, cleaned)
    onClose()
  }

  const title = !mode
    ? ''
    : mode.kind === 'delete' || mode.kind === 'watch'
      ? t(`${T}.${mode.kind}Title`, { name: mode.name })
      : t(mode.kind === 'create' ? `${T}.createTitle` : `${T}.renameTitle`)
  const confirm = !mode
    ? ''
    : t(
        {
          create: `${T}.confirmCreate`,
          rename: `${T}.confirmRename`,
          delete: `${T}.confirmDelete`,
          watch: `${T}.confirmWatch`,
        }[mode.kind]
      )

  return (
    <Dialog.Root
      placement="center"
      open={mode !== null}
      role={mode?.kind === 'delete' ? 'alertdialog' : 'dialog'}
      onOpenChange={(details) => !details.open && onClose()}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <form id={formId} onSubmit={submit}>
                {mode?.kind === 'delete' ? (
                  <Text>{t(`${T}.${mode.bodyKey ?? 'deleteBody'}`)}</Text>
                ) : mode?.kind === 'watch' ? (
                  <Field.Root invalid={invalid}>
                    <Field.Label>{t(`${T}.threshold`)}</Field.Label>
                    <Input
                      inputMode="numeric"
                      value={threshold}
                      onChange={(event) => setThreshold(event.target.value)}
                      onBlur={() => setTouched(true)}
                      data-autofocus
                    />
                    <Field.HelperText>
                      {t(`${T}.thresholdHint`)}
                    </Field.HelperText>
                    <Field.ErrorText>
                      {t(`${T}.thresholdInvalid`, {
                        max: SIGNAL_THRESHOLD_MAX,
                      })}
                    </Field.ErrorText>
                  </Field.Root>
                ) : (
                  <Field.Root invalid={invalid}>
                    <Field.Label>{t(`${T}.name`)}</Field.Label>
                    <Input
                      value={name}
                      maxLength={VIEW_NAME_MAX_LENGTH}
                      onChange={(event) => setName(event.target.value)}
                      onBlur={() => setTouched(true)}
                      data-autofocus
                    />
                    {(mode?.kind !== 'create' || targets.length === 0) && (
                      <Field.HelperText>{t(`${T}.localHint`)}</Field.HelperText>
                    )}
                    <Field.ErrorText>{t(`${T}.nameRequired`)}</Field.ErrorText>
                  </Field.Root>
                )}
                {mode?.kind === 'create' && targets.length > 0 && (
                  <Field.Root mt="4">
                    <Field.Label>{t(`${T}.target`)}</Field.Label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={target}
                        onChange={(event) =>
                          setTarget(event.target.value as ViewTarget)
                        }
                      >
                        {targets.map((option) => (
                          <option key={option} value={option}>
                            {t(`${T}.targets.${option}`)}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                    <Field.HelperText>
                      {t(`${T}.targetHints.${target}`)}
                    </Field.HelperText>
                  </Field.Root>
                )}
              </form>
            </Dialog.Body>
            <Dialog.Footer>
              {mode?.kind === 'watch' && mode.threshold !== null && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    onWatch?.(mode.id, null)
                    onClose()
                  }}
                >
                  {t(`${T}.unwatch`)}
                </Button>
              )}
              <Button type="button" variant="outline" onClick={onClose}>
                {t('global:cancel')}
              </Button>
              <Button
                type="submit"
                form={formId}
                colorPalette={mode?.kind === 'delete' ? 'red' : 'blue'}
              >
                {confirm}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
