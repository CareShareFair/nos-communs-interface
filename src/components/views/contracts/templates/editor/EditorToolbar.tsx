import { HStack, IconButton, Separator } from '@chakra-ui/react'
import type { Editor } from '@tiptap/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBold,
  LuHeading3,
  LuHeading4,
  LuItalic,
  LuList,
  LuListOrdered,
  LuRedo2,
  LuSeparatorHorizontal,
  LuStrikethrough,
  LuTextQuote,
  LuUnderline,
  LuUndo2,
} from 'react-icons/lu'

import { InsertConditionalPopover } from './InsertConditionalPopover'
import { InsertVariableMenu } from './InsertVariableMenu'
import { TextColorMenu } from './TextColorMenu'
import type { TemplateVariable } from './useContractTemplateVariables'

type Props = { editor: Editor; variables: TemplateVariable[] }

/**
 * Headings, B / I / U / S and colour, lists, quote and divider, then the two template tools
 * ("Insérer une variable", "Bloc conditionnel") in the same quiet style, and undo / redo.
 */
export const EditorToolbar = ({ editor, variables }: Props) => {
  const { t } = useTranslation()
  const button = (
    label: string,
    icon: React.ReactNode,
    active: boolean,
    run: () => void
  ) => (
    <IconButton
      aria-label={label}
      title={label}
      aria-pressed={active}
      variant={active ? 'subtle' : 'ghost'}
      size="sm"
      onMouseDown={(event) => event.preventDefault()}
      onClick={run}
    >
      {icon}
    </IconButton>
  )

  return (
    <HStack
      gap={1}
      px={2}
      py={1.5}
      borderBottomWidth="1px"
      flexWrap="wrap"
      role="toolbar"
      aria-label={t('contracts.templates.editor.toolbar.label')}
    >
      {button(
        t('contracts.templates.editor.toolbar.heading'),
        <LuHeading3 />,
        editor.isActive('heading', { level: 3 }),
        () => editor.chain().focus().toggleHeading({ level: 3 }).run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.subheading'),
        <LuHeading4 />,
        editor.isActive('heading', { level: 4 }),
        () => editor.chain().focus().toggleHeading({ level: 4 }).run()
      )}
      <Separator orientation="vertical" h={5} mx={1} />
      {button(
        t('contracts.templates.editor.toolbar.bold'),
        <LuBold />,
        editor.isActive('bold'),
        () => editor.chain().focus().toggleBold().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.italic'),
        <LuItalic />,
        editor.isActive('italic'),
        () => editor.chain().focus().toggleItalic().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.underline'),
        <LuUnderline />,
        editor.isActive('underline'),
        () => editor.chain().focus().toggleUnderline().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.strike'),
        <LuStrikethrough />,
        editor.isActive('strike'),
        () => editor.chain().focus().toggleStrike().run()
      )}
      <TextColorMenu editor={editor} />
      <Separator orientation="vertical" h={5} mx={1} />
      {button(
        t('contracts.templates.editor.toolbar.bulletList'),
        <LuList />,
        editor.isActive('bulletList'),
        () => editor.chain().focus().toggleBulletList().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.orderedList'),
        <LuListOrdered />,
        editor.isActive('orderedList'),
        () => editor.chain().focus().toggleOrderedList().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.quote'),
        <LuTextQuote />,
        editor.isActive('blockquote'),
        () => editor.chain().focus().toggleBlockquote().run()
      )}
      {button(
        t('contracts.templates.editor.toolbar.divider'),
        <LuSeparatorHorizontal />,
        false,
        () => editor.chain().focus().setHorizontalRule().run()
      )}
      <Separator orientation="vertical" h={5} mx={1} />
      <InsertVariableMenu editor={editor} variables={variables} />
      <InsertConditionalPopover editor={editor} />
      <HStack gap={1} ml="auto">
        {button(
          t('contracts.templates.editor.toolbar.undo'),
          <LuUndo2 />,
          false,
          () => editor.chain().focus().undo().run()
        )}
        {button(
          t('contracts.templates.editor.toolbar.redo'),
          <LuRedo2 />,
          false,
          () => editor.chain().focus().redo().run()
        )}
      </HStack>
    </HStack>
  )
}
