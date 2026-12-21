import { Input, Stack, Text } from '@chakra-ui/react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import type { SearchAlertFragment } from '@/graphql/api/generated'

import { SavedSearchChips } from './SavedSearchChips'
import type { SavedSearchDraft } from './useSavedSearchDraft'
import { useSaveSearch } from './useSaveSearch'

type Props = {
  open: boolean
  onClose: () => void
  draft: SavedSearchDraft
  /** Default of the "alert me" box: on from the empty state, off from the toolbar. */
  defaultAlertEnabled?: boolean
  /** Where the dialog was opened from, for the telemetry. */
  source: 'toolbar' | 'empty_state' | 'stock_need'
  onSaved?: (alert: SearchAlertFragment) => void
}

const KEY = 'pooling.search.v2.save'

/**
 * "Save this search": a name proposed from the criteria, the recap of what is saved, and
 * whether to be alerted when a matching material is published. The alert is the saved search
 * itself (`alertEnabled`), not a second object.
 */
export const SaveSearchDialog = ({
  open,
  onClose,
  draft,
  defaultAlertEnabled = false,
  source,
  onSaved,
}: Props) => {
  const { t } = useTranslation()
  const { save, saving } = useSaveSearch()
  const nameInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(draft.defaultName)
  const [alertEnabled, setAlertEnabled] = useState(defaultAlertEnabled)
  const [touched, setTouched] = useState(false)

  // Each opening starts from the current search, not from what was typed last time.
  useEffect(() => {
    if (open) {
      setName(draft.defaultName)
      setAlertEnabled(defaultAlertEnabled)
      setTouched(false)
    }
  }, [open, draft.defaultName, defaultAlertEnabled])

  const trimmed = name.trim()
  const nameError = touched && trimmed === '' ? t(`${KEY}.name.required`) : null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (trimmed === '' || saving) {
      return
    }
    const alert = await save({
      name: trimmed,
      criteriaJson: draft.criteriaJson,
      contextIri: draft.contextIri,
      alertEnabled,
      filterCount: draft.filterCount,
      source,
    })
    if (alert) {
      onSaved?.(alert)
      onClose()
    }
  }

  return (
    <DialogRoot
      lazyMount
      unmountOnExit
      open={open}
      onOpenChange={({ open: next }) => {
        if (!next) {
          onClose()
        }
      }}
      // A bottom sheet on phones (the prototype's "alerte enrichie"), centred above.
      placement={{ base: 'bottom', md: 'center' }}
      size="md"
      initialFocusEl={() => nameInput.current}
    >
      <DialogContent as="form" onSubmit={submit} rounded="3xl">
        <DialogHeader flexDirection="column" alignItems="start" gap={2}>
          <DialogTitle fontFamily="heading" textStyle="2xl">
            {t(`${KEY}.title`)}
          </DialogTitle>
          <DialogDescription>{t(`${KEY}.description`)}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Stack gap={5}>
            <Field
              label={t(`${KEY}.name.label`)}
              required
              errorText={nameError}
            >
              <Input
                ref={nameInput}
                value={name}
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
                onBlur={() => setTouched(true)}
                autoComplete="off"
              />
            </Field>
            <Stack gap={2} p={4} rounded="2xl" bg="bg.muted">
              <Text textStyle="sm" fontWeight="bold">
                {t(`${KEY}.recap.title`)}
              </Text>
              <SavedSearchChips recap={draft.recap} size="sm" />
            </Stack>
            <Checkbox
              checked={alertEnabled}
              onCheckedChange={({ checked }) =>
                setAlertEnabled(checked === true)
              }
              colorPalette="brand"
            >
              <Text as="span" fontWeight="bold">
                {t(`${KEY}.alert.label`)}
              </Text>
              <Text as="span" display="block" textStyle="sm" color="fg.muted">
                {t(`${KEY}.alert.help`)}
              </Text>
            </Checkbox>
          </Stack>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" rounded="full" onClick={onClose}>
            {t('global:cancel')}
          </Button>
          <Button
            type="submit"
            colorPalette="brand"
            rounded="full"
            loading={saving}
          >
            {t(`${KEY}.submit`)}
          </Button>
        </DialogFooter>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
