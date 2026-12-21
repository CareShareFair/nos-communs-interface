import { Box, chakra } from '@chakra-ui/react'
import { EditorContent, EditorContext, useEditor } from '@tiptap/react'
import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { EditorToolbar } from './EditorToolbar'
import { formattingExtensions } from './extensions/formattingExtensions'
import { TEXT_COLORS } from './extensions/TextColorMark'
import { ConditionalBlockNode } from './extensions/ConditionalBlockNode'
import { VariableNode } from './extensions/VariableNode'
import { VariablesProvider } from './extensions/variablesContext'
import type { TemplateVariable } from './useContractTemplateVariables'

type Props = {
  value: string
  variables: TemplateVariable[]
  onChange: (html: string) => void
  /** Rendered above the editor, inside its TipTap context (insertions land at the cursor). */
  before?: React.ReactNode
  children?: React.ReactNode
}

/** The ProseMirror surface styled with the app's tokens, so it reads right in both colour modes. */
const Surface = chakra('div', {
  base: {
    px: 6,
    py: 5,
    // Fills what the column leaves, so a click anywhere below the text lands in the editor.
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    minH: '320px',
    fontSize: 'md',
    lineHeight: 'tall',
    '& > div': { flex: '1', display: 'flex', flexDirection: 'column' },
    '& .ProseMirror': { outline: 'none', flex: '1' },
    '& .ProseMirror p': { marginBottom: '0.75em' },
    '& .ProseMirror ul, & .ProseMirror ol': {
      paddingLeft: '1.5em',
      marginBottom: '0.75em',
    },
    '& .ProseMirror li': { marginBottom: '0.25em' },
    '& .ProseMirror strong': { fontWeight: 'bold' },
    '& .ProseMirror h3': {
      fontSize: 'lg',
      fontWeight: 'bold',
      marginTop: '1em',
      marginBottom: '0.5em',
    },
    '& .ProseMirror h4': {
      fontSize: 'md',
      fontWeight: 'bold',
      marginTop: '0.75em',
      marginBottom: '0.5em',
    },
    '& .ProseMirror blockquote': {
      borderLeftWidth: '3px',
      borderColor: 'border.emphasized',
      paddingLeft: '1em',
      color: 'fg.muted',
      marginBottom: '0.75em',
    },
    '& .ProseMirror hr': {
      borderTopWidth: '1px',
      borderColor: 'border.emphasized',
      marginBlock: '1em',
    },
    '& .ProseMirror hr.ProseMirror-selectednode': { borderColor: 'brand.400' },
    ...Object.fromEntries(
      TEXT_COLORS.map(({ key, token }) => [
        `& .ProseMirror [data-color="${key}"]`,
        { color: token },
      ])
    ),
    '& .ProseMirror p.is-editor-empty:first-of-type::before': {
      content: 'attr(data-placeholder)',
      color: 'fg.muted',
      float: 'left',
      pointerEvents: 'none',
      height: 0,
    },
  },
})

/**
 * One article's body: TipTap with the StarterKit marks and lists, plus the two template nodes
 * (variable chips, conditional blocks). HTML in, HTML out; the back sanitises on save.
 */
export const ContractArticleEditor = ({
  value,
  variables,
  onChange,
  before,
  children,
}: Props) => {
  const { t } = useTranslation()
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const editor = useEditor({
    extensions: [...formattingExtensions(), VariableNode, ConditionalBlockNode],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': t('contracts.templates.editor.body.label'),
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
    onUpdate: ({ editor: current }) => onChangeRef.current(current.getHTML()),
  })

  // Only an external reset (another article, a reload) pushes content in; typing never loops back.
  useEffect(() => {
    if (!editor) return
    if (editor.getHTML() !== value && !editor.isFocused) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [editor, value])

  if (!editor) return null

  return (
    <VariablesProvider variables={variables}>
      <EditorContext.Provider value={{ editor }}>
        {before}
        <Box
          borderWidth="1px"
          borderRadius="xl"
          bg="bg.panel"
          overflow="hidden"
          flex="1"
          display="flex"
          flexDirection="column"
        >
          <EditorToolbar editor={editor} variables={variables} />
          <Surface>
            <EditorContent editor={editor} />
          </Surface>
        </Box>
        {children}
      </EditorContext.Provider>
    </VariablesProvider>
  )
}
