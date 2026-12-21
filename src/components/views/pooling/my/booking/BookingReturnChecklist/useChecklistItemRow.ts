import { useState } from 'react'

import { ChecklistItemType } from '@/graphql/api/generated'

import { ChecklistItemRowProps, isLocalMode } from './ChecklistItemRow.types'

export function useChecklistItemRow(props: ChecklistItemRowProps) {
  const { item, index, compact } = props
  const [textInputPersisted, setTextInputPersisted] = useState('')

  const itemType = item.itemType ?? ChecklistItemType.Checkbox
  const isLocalMode_ = isLocalMode(props)

  const isChecked = isLocalMode_
    ? props.localState.checked
    : item.checkedByBorrower
  const isValidated = !isLocalMode_ && item.validatedByOwner
  const canCheck = isLocalMode_ ? (props.canCheck ?? true) : props.canCheck
  const canValidate = isLocalMode_ ? false : props.canValidate

  const existingPersistedFiles = !isLocalMode_ ? (item.files ?? []) : []
  const localFiles = isLocalMode_ ? props.localState.files : []

  const maxAdditionalFiles = isLocalMode_
    ? Math.max(0, 5 - localFiles.length)
    : Math.max(0, 5 - existingPersistedFiles.length)

  const interacted = isLocalMode_
    ? (() => {
        if (itemType === ChecklistItemType.Checkbox) return isChecked
        if (itemType === ChecklistItemType.Text)
          return props.localState.textValue.trim().length > 0
        if (itemType === ChecklistItemType.File) return localFiles.length > 0
        return false
      })()
    : isChecked || isValidated

  const handleCheckboxToggle = () => {
    if (isLocalMode_) {
      props.onLocalChange({ checked: !props.localState.checked })
    } else {
      if (canCheck || canValidate) props.onToggle()
    }
  }

  const handleTextSubmit = (value: string) => {
    if (isLocalMode_) {
      props.onLocalChange({ textValue: value })
    } else {
      if (props.mode === 'persisted' && props.onSubmitText) {
        props.onSubmitText(value)
      }
      setTextInputPersisted('')
    }
  }

  const textInputValue = isLocalMode_
    ? props.localState.textValue
    : textInputPersisted

  const setTextInput = (val: string) => {
    if (isLocalMode_) {
      props.onLocalChange({ textValue: val })
    } else {
      setTextInputPersisted(val)
    }
  }

  const handleLocalFileRemove = (fileIndex: number) => {
    if (isLocalMode_) {
      props.onLocalChange({
        files: localFiles.filter((_, i) => i !== fileIndex),
      })
    }
  }

  const handleFilesSelected = (picked: File[]) => {
    if (isLocalMode_) {
      props.onLocalChange({
        files: [...localFiles, ...picked].slice(0, 5),
      })
    } else {
      if (props.mode === 'persisted' && props.onUploadFile) {
        for (const f of picked) {
          void props.onUploadFile(f)
        }
      }
    }
  }

  return {
    item,
    index,
    compact,
    itemType,
    isLocalMode: isLocalMode_,
    isChecked,
    isValidated,
    canCheck,
    canValidate,
    interacted,
    existingPersistedFiles,
    localFiles,
    maxAdditionalFiles,
    textInputValue,
    setTextInput,
    handleCheckboxToggle,
    handleTextSubmit,
    handleLocalFileRemove,
    handleFilesSelected,
  }
}
