import { ActionBar, Portal } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FaTrash } from 'react-icons/fa'

import { Button } from '@/components/ui/button'

export interface BulkActionBarProps {
  selectedCount: number
  /** The delete button; left out when the bar only carries `extraActions`. */
  onDelete?: () => void
  isDeleting?: boolean
  onClearSelection?: () => void
  actionLabel?: string
  actionIcon?: React.ReactNode
  /** Rendered after the selection label (e.g. batch assign controls). */
  extraActions?: React.ReactNode
  /** Replaces « N sélectionnés » (e.g. « dont M hors de cette page »). */
  selectionLabel?: React.ReactNode
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  onDelete,
  isDeleting = false,
  onClearSelection,
  actionLabel,
  actionIcon,
  extraActions,
  selectionLabel,
}) => {
  const { t } = useTranslation()

  if (selectedCount === 0) return null

  return (
    <ActionBar.Root open={selectedCount > 0}>
      <Portal>
        <ActionBar.Positioner>
          <ActionBar.Content>
            <ActionBar.SelectionTrigger>
              {selectionLabel ??
                t('global:selected', {
                  count: selectedCount,
                })}
            </ActionBar.SelectionTrigger>
            <ActionBar.Separator />
            {extraActions}
            {onDelete && (
              <Button
                variant="outline"
                size="sm"
                onClick={onDelete}
                loading={isDeleting}
              >
                {actionIcon ?? <FaTrash />} {actionLabel ?? t('global:delete')}
              </Button>
            )}
            {onClearSelection && (
              <Button variant="ghost" size="sm" onClick={onClearSelection}>
                {t('global:cancel')}
              </Button>
            )}
          </ActionBar.Content>
        </ActionBar.Positioner>
      </Portal>
    </ActionBar.Root>
  )
}
