'use client'

import {
  Command as ChakraCommand,
  type CommandItem,
  type CommandSource,
  Portal,
} from '@chakra-ui/react'
import type { ReactNode, Ref } from 'react'

export interface CommandDialogProps<T extends CommandItem> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The value of `useCommandCollection`; group its items with `groupBy`. */
  source: CommandSource<T>
  /**
   * The dialog's accessible name and description, visually hidden. Required: Chakra's defaults
   * are English.
   */
  title: string
  description: string
  placeholder: string
  /** Shown when no item matches. */
  emptyText: ReactNode
  /** Shown while `load` runs. */
  loadingText?: ReactNode
  /** The heading of a group of items; null leaves the group unlabelled. */
  groupLabel: (group: string) => ReactNode
  /** The inside of an item: icon, `Command.ItemText`, `Command.ItemCommand`. */
  renderItem: (item: T) => ReactNode
  /** Between the input and the list (a hint, a timer). */
  banner?: ReactNode
  footer?: ReactNode
  inputRef?: Ref<HTMLInputElement>
  /** Once the dialog has left the screen (its exit animation is over). */
  onExitComplete?: () => void
}

/**
 * A command palette in a dialog: Chakra's `Command` (Ark combobox in a dialog, fuzzy search,
 * nested pages, async `load`), with the strings it needs passed in. The dialog mounts on open
 * and unmounts on close; the collection is reset once its exit animation is over.
 */
export function CommandDialog<T extends CommandItem>({
  open,
  onOpenChange,
  source,
  title,
  description,
  placeholder,
  emptyText,
  loadingText,
  groupLabel,
  renderItem,
  banner,
  footer,
  inputRef,
  onExitComplete,
}: CommandDialogProps<T>) {
  const valueOf = (item: T) => source.collection.getItemValue(item) ?? ''

  return (
    <ChakraCommand.Provider value={source}>
      <ChakraCommand.Dialog
        open={open}
        onOpenChange={(details) => onOpenChange(details.open)}
        onExitComplete={onExitComplete}
      >
        <Portal>
          <ChakraCommand.DialogBackdrop />
          <ChakraCommand.DialogContent
            title={title}
            description={description}
            maxW="xl"
            mx="4"
          >
            <ChakraCommand.Root>
              <ChakraCommand.Control>
                <ChakraCommand.Indicator />
                <ChakraCommand.Input ref={inputRef} placeholder={placeholder} />
              </ChakraCommand.Control>
              {banner}
              <ChakraCommand.List maxH="min(60vh, 28rem)">
                <ChakraCommand.Empty>{emptyText}</ChakraCommand.Empty>
                {source.collection.group().map(([group, items]) => {
                  const label = groupLabel(group)
                  return (
                    <ChakraCommand.ItemGroup key={group || 'default'}>
                      {label !== null && (
                        <ChakraCommand.ItemGroupLabel>
                          {label}
                        </ChakraCommand.ItemGroupLabel>
                      )}
                      {items.map((item) => (
                        <ChakraCommand.Item key={valueOf(item)} item={item}>
                          {renderItem(item)}
                        </ChakraCommand.Item>
                      ))}
                    </ChakraCommand.ItemGroup>
                  )
                })}
                {loadingText && (
                  <ChakraCommand.Loading py="3">
                    {loadingText}
                  </ChakraCommand.Loading>
                )}
              </ChakraCommand.List>
              {footer && <ChakraCommand.Footer>{footer}</ChakraCommand.Footer>}
            </ChakraCommand.Root>
          </ChakraCommand.DialogContent>
        </Portal>
      </ChakraCommand.Dialog>
    </ChakraCommand.Provider>
  )
}

export { ChakraCommand as Command }
