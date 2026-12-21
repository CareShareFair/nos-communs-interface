import { Input } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import { MAX_VALUE_LENGTH } from './useVariantAxes'

/**
 * Dashed "+ Value" chip that turns into an inline input: Enter adds and keeps
 * the input open for the next value, Escape cancels, blur adds what was typed.
 */
export function ValueChipInput({
  onAdd,
}: {
  /** Adds the label; duplicates and blanks are ignored by the caller. */
  onAdd: (label: string) => void
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  // Some browsers blur the input as it unmounts: Escape must not add it.
  const cancelled = useRef(false)

  const commit = () => {
    if (draft.trim() !== '') onAdd(draft)
    setDraft('')
  }

  const close = () => {
    setDraft('')
    setEditing(false)
  }

  if (!editing) {
    return (
      <Button
        size="xs"
        variant="outline"
        borderStyle="dashed"
        borderRadius="full"
        color="fg.muted"
        onClick={() => {
          cancelled.current = false
          setEditing(true)
        }}
      >
        <LuPlus aria-hidden />
        {t('pooling.form.variants.axis.addValue')}
      </Button>
    )
  }

  return (
    <Input
      size="xs"
      w="32"
      borderRadius="full"
      autoFocus
      maxLength={MAX_VALUE_LENGTH}
      value={draft}
      aria-label={t('pooling.form.variants.axis.valuePlaceholder')}
      placeholder={t('pooling.form.variants.axis.valuePlaceholder')}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          // Adds the value instead of submitting the material form.
          event.preventDefault()
          commit()
        } else if (event.key === 'Escape') {
          event.preventDefault()
          cancelled.current = true
          close()
        }
      }}
      onBlur={() => {
        if (!cancelled.current) commit()
        setEditing(false)
      }}
    />
  )
}
