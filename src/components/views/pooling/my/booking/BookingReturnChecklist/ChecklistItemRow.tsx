import { ChecklistItemType } from '@/graphql/api/generated'

import { ChecklistItemActionsCheckbox } from './ChecklistItemActionsCheckbox'
import { ChecklistItemActionsFile } from './ChecklistItemActionsFile'
import { ChecklistItemActionsText } from './ChecklistItemActionsText'
import type { ChecklistItemRowProps } from './ChecklistItemRow.types'
import { isLocalMode as isLocalModeProps } from './ChecklistItemRow.types'
import { ChecklistItemRowLayout } from './ChecklistItemRowLayout'
import { useChecklistItemRow } from './useChecklistItemRow'

export function ChecklistItemRow(props: ChecklistItemRowProps) {
  const {
    item,
    index,
    compact,
    itemType,
    isLocalMode,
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
  } = useChecklistItemRow(props)

  return (
    <ChecklistItemRowLayout
      item={item}
      index={index}
      compact={compact}
      isLocalMode={isLocalMode}
      isChecked={isChecked}
      isValidated={isValidated}
      interacted={interacted}
      canValidate={canValidate}
      handleCheckboxToggle={handleCheckboxToggle}
    >
      {itemType === ChecklistItemType.Checkbox && (
        <ChecklistItemActionsCheckbox
          isChecked={isChecked}
          canCheck={canCheck}
          canValidate={canValidate}
          isLocalMode={isLocalMode}
          onToggle={handleCheckboxToggle}
          onLocalUncheck={() => {
            if (isLocalModeProps(props)) {
              props.onLocalChange({ checked: false })
            }
          }}
        />
      )}

      {itemType === ChecklistItemType.Text && (
        <ChecklistItemActionsText
          isLocalMode={isLocalMode}
          canCheck={canCheck}
          isChecked={isChecked}
          textValue={item.textValue ?? ''}
          textInputValue={textInputValue}
          onTextChange={setTextInput}
          onSubmit={() => handleTextSubmit(textInputValue)}
        />
      )}

      {itemType === ChecklistItemType.File && (
        <ChecklistItemActionsFile
          isLocalMode={isLocalMode}
          canCheck={canCheck}
          isValidated={isValidated}
          localFiles={localFiles}
          existingPersistedFiles={existingPersistedFiles}
          maxAdditionalFiles={maxAdditionalFiles}
          onLocalFileRemove={handleLocalFileRemove}
          onFilesSelected={handleFilesSelected}
        />
      )}
    </ChecklistItemRowLayout>
  )
}

export type { ChecklistItem } from './ChecklistItemRow.types'
