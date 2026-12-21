export type ChecklistItemFile = {
  id: string
  contentUrl?: string | null
  mime?: string | null
  originalName?: string | null
}

export type ChecklistItem = {
  id: string
  label: string
  description?: string | null
  position: number
  checkedByBorrower: boolean
  validatedByOwner: boolean
  checklistType?: string | null
  itemType?: string | null
  required?: boolean | null
  textValue?: string | null
  files?: ChecklistItemFile[] | null
}

export type LocalItemState = {
  checked: boolean
  textValue: string
  files: File[]
}

export type PersistedModeProps = {
  mode?: 'persisted'
  onToggle: () => void
  onSubmitText?: (textValue: string) => void
  onUploadFile?: (file: File) => Promise<void>
  canCheck: boolean
  canValidate: boolean
  borderColorDefault: string
}

export type LocalModeProps = {
  mode: 'local'
  localState: LocalItemState
  onLocalChange: (updated: Partial<LocalItemState>) => void
  canCheck?: boolean
  canValidate?: false
  borderColorDefault?: string
}

export type ChecklistItemRowProps = {
  item: ChecklistItem
  index?: number
  compact?: boolean
} & (PersistedModeProps | LocalModeProps)

export function isLocalMode(
  props: ChecklistItemRowProps
): props is { item: ChecklistItem; index?: number } & LocalModeProps {
  return (props as LocalModeProps).mode === 'local'
}
