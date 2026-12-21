import { Badge, IconButton } from '@chakra-ui/react'
import type { Editor } from '@tiptap/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuBraces } from 'react-icons/lu'

import {
  MenuContent,
  MenuItem,
  MenuItemGroup,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import {
  type TemplateVariable,
  VARIABLE_GROUPS,
} from './useContractTemplateVariables'

/** "Insérer une variable": the catalogue grouped, inserted as a chip at the cursor. */
export const InsertVariableMenu = ({
  editor,
  variables,
}: {
  editor: Editor
  variables: TemplateVariable[]
}) => {
  const { t } = useTranslation()

  return (
    <MenuRoot positioning={{ placement: 'bottom-start' }}>
      <MenuTrigger asChild>
        <IconButton
          aria-label={t('contracts.templates.editor.toolbar.insertVariable')}
          title={t('contracts.templates.editor.toolbar.insertVariable')}
          variant="ghost"
          size="sm"
          onMouseDown={(event) => event.preventDefault()}
        >
          <LuBraces />
        </IconButton>
      </MenuTrigger>
      <MenuContent maxH="360px" overflowY="auto">
        {VARIABLE_GROUPS.map((group) => {
          const items = variables.filter((v) => v.group === group)
          if (items.length === 0) return null

          return (
            <MenuItemGroup
              key={group}
              title={t(`contracts.templates.editor.variables.groups.${group}`)}
            >
              {items.map((variable) => (
                <MenuItem
                  key={variable.key}
                  value={variable.key}
                  onClick={() =>
                    editor.chain().focus().insertVariable(variable.key).run()
                  }
                >
                  {variable.label}
                  {variable.isRequired && (
                    <Badge
                      size="xs"
                      variant="subtle"
                      colorPalette="orange"
                      ms="auto"
                    >
                      {t('contracts.templates.editor.required.tag')}
                    </Badge>
                  )}
                </MenuItem>
              ))}
            </MenuItemGroup>
          )
        })}
      </MenuContent>
    </MenuRoot>
  )
}
