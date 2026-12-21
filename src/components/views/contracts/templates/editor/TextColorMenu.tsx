import { Box, IconButton } from '@chakra-ui/react'
import type { Editor } from '@tiptap/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuBaseline } from 'react-icons/lu'

import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import { TEXT_COLORS } from './extensions/TextColorMark'

const Swatch = ({ color }: { color: string }) => (
  <Box
    as="span"
    boxSize={3}
    flex="none"
    borderRadius="full"
    borderWidth="1px"
    borderColor="border.emphasized"
    bg={color}
  />
)

/** "Couleur du texte": the palette the PDF prints, plus the default ink. */
export const TextColorMenu = ({ editor }: { editor: Editor }) => {
  const { t } = useTranslation()
  const current = TEXT_COLORS.find((color) =>
    editor.isActive('textColor', { color: color.key })
  )

  return (
    <MenuRoot positioning={{ placement: 'bottom-start' }}>
      <MenuTrigger asChild>
        <IconButton
          aria-label={t('contracts.templates.editor.toolbar.textColor')}
          title={t('contracts.templates.editor.toolbar.textColor')}
          variant={current ? 'subtle' : 'ghost'}
          size="sm"
          color={current?.token}
          onMouseDown={(event) => event.preventDefault()}
        >
          <LuBaseline />
        </IconButton>
      </MenuTrigger>
      <MenuContent minW="180px">
        <MenuItem
          value="default"
          onClick={() => editor.chain().focus().unsetTextColor().run()}
        >
          <Swatch color="fg" />
          {t('contracts.templates.editor.toolbar.colors.default')}
        </MenuItem>
        {TEXT_COLORS.map((color) => (
          <MenuItem
            key={color.key}
            value={color.key}
            color={color.token}
            onClick={() => editor.chain().focus().setTextColor(color.key).run()}
          >
            <Swatch color={color.token} />
            {t(`contracts.templates.editor.toolbar.colors.${color.key}`)}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  )
}
