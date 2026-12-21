import { IconButton } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCopy,
  LuEllipsis,
  LuEyeOff,
  LuFileOutput,
  LuStar,
  LuTrash,
} from 'react-icons/lu'

import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { ContractTemplateStatus } from '@/graphql/api/generated'

import type { ContractTemplateRow } from './useNetworkContractTemplates'

type Props = {
  template: ContractTemplateRow
  onDuplicate: () => void
  onSetDefault: () => void
  onUnpublish: () => void
  onPreviewPdf: () => void
  onDelete: () => void
}

/** The "…" menu of a template row. Deleting a template communities use is refused by the menu, not silently by the API. */
export const ContractTemplateRowMenu = ({
  template,
  onDuplicate,
  onSetDefault,
  onUnpublish,
  onPreviewPdf,
  onDelete,
}: Props) => {
  const { t } = useTranslation()
  const published = template.status === ContractTemplateStatus.Published
  const inUse = template.usedByCirclesCount > 0

  return (
    <MenuRoot positioning={{ placement: 'bottom-end' }}>
      <MenuTrigger asChild>
        <IconButton
          aria-label={t('contracts.templates.actions.more')}
          variant="ghost"
          size="sm"
          borderRadius="full"
          onClick={(event) => event.stopPropagation()}
        >
          <LuEllipsis />
        </IconButton>
      </MenuTrigger>
      <MenuContent onClick={(event) => event.stopPropagation()}>
        <MenuItem value="preview" onClick={onPreviewPdf}>
          <LuFileOutput /> {t('contracts.templates.actions.previewPdf')}
        </MenuItem>
        <MenuItem value="duplicate" onClick={onDuplicate}>
          <LuCopy /> {t('contracts.templates.actions.duplicate')}
        </MenuItem>
        {published && !template.isDefault && (
          <MenuItem value="default" onClick={onSetDefault}>
            <LuStar /> {t('contracts.templates.actions.setDefault')}
          </MenuItem>
        )}
        {published && (
          <MenuItem value="unpublish" onClick={onUnpublish}>
            <LuEyeOff /> {t('contracts.templates.actions.unpublish')}
          </MenuItem>
        )}
        <MenuItem
          value="delete"
          color="fg.error"
          disabled={inUse}
          title={
            inUse ? t('contracts.templates.delete.blockedByUsage') : undefined
          }
          onClick={onDelete}
        >
          <LuTrash /> {t('contracts.templates.actions.delete')}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  )
}
