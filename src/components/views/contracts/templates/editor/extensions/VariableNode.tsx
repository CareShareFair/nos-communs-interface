import { Tag } from '@chakra-ui/react'
import { mergeAttributes, Node } from '@tiptap/core'
import {
  NodeViewWrapper,
  type NodeViewProps,
  ReactNodeViewRenderer,
} from '@tiptap/react'
import React from 'react'

import { useVariableLabel } from './variablesContext'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    variable: {
      /** Inserts a variable chip at the cursor. */
      insertVariable: (key: string) => ReturnType
    }
  }
}

const VariableChip = ({ node }: NodeViewProps) => {
  const key = String(node.attrs.key ?? '')
  const label = useVariableLabel(key)

  return (
    <NodeViewWrapper as="span" style={{ display: 'inline' }}>
      <Tag.Root
        size="sm"
        colorPalette="brand"
        variant="subtle"
        borderRadius="md"
        verticalAlign="middle"
        contentEditable={false}
        aria-label={label}
      >
        <Tag.Label>{label}</Tag.Label>
      </Tag.Root>
    </NodeViewWrapper>
  )
}

/**
 * `span[data-variable="key"]` — an inline atom the renderer replaces with the booking's value.
 * The chip's text is never stored: the label comes from the catalogue, the HTML only keeps the key.
 */
export const VariableNode = Node.create({
  name: 'variable',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-variable') ?? '',
        renderHTML: (attributes) => ({ 'data-variable': attributes.key }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-variable]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'var' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(VariableChip)
  },

  addCommands() {
    return {
      insertVariable:
        (key: string) =>
        ({ chain }) =>
          chain()
            .insertContent({ type: this.name, attrs: { key } })
            .insertContent(' ')
            .run(),
    }
  },
})
