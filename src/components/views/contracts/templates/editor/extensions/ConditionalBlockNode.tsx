import { Box, HStack, Text } from '@chakra-ui/react'
import { mergeAttributes, Node } from '@tiptap/core'
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from '@tiptap/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuGitBranch } from 'react-icons/lu'

import { conditionalBlockLabelKey } from './conditionalBlockLabel'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    conditional: {
      /** Wraps the selection (or inserts an empty block) shown only when the condition holds. */
      insertConditional: (condition: string, negated?: boolean) => ReturnType
      /** Removes the wrapper, keeping its content. */
      unwrapConditional: () => ReturnType
    }
  }
}

const ConditionalBlockView = ({ node }: NodeViewProps) => {
  const { t } = useTranslation()
  const condition = String(node.attrs.condition ?? '')
  const negated = Boolean(node.attrs.negated)

  return (
    <NodeViewWrapper>
      <Box
        borderLeftWidth="3px"
        borderColor="brand.400"
        bg="bg.subtle"
        borderRadius="0 md md 0"
        px={4}
        py={3}
        my={2}
      >
        <HStack
          gap={2}
          fontSize="xs"
          fontWeight="bold"
          textTransform="uppercase"
          letterSpacing="wider"
          color="brand.fg"
          contentEditable={false}
          mb={2}
        >
          <LuGitBranch aria-hidden />
          <Text>
            {t(conditionalBlockLabelKey(condition, negated), {
              defaultValue: condition,
            })}
          </Text>
        </HStack>
        <NodeViewContent />
      </Box>
    </NodeViewWrapper>
  )
}

/**
 * `div[data-if="condition"]` / `div[data-if-not="condition"]` — a block the renderer keeps or
 * drops for a booking. Stored as the attribute the back evaluates; the editor shows the box.
 */
export const ConditionalBlockNode = Node.create({
  name: 'conditional',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      condition: {
        default: 'insurance_required',
        parseHTML: (element) =>
          element.getAttribute('data-if') ??
          element.getAttribute('data-if-not') ??
          '',
      },
      negated: {
        default: false,
        parseHTML: (element) => element.hasAttribute('data-if-not'),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-if]' }, { tag: 'div[data-if-not]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const { condition: _condition, negated: _negated, ...rest } = HTMLAttributes
    const attribute = node.attrs.negated ? 'data-if-not' : 'data-if'

    return [
      'div',
      mergeAttributes(rest, { [attribute]: node.attrs.condition, class: 'if' }),
      0,
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ConditionalBlockView)
  },

  addCommands() {
    return {
      insertConditional:
        (condition: string, negated = false) =>
        ({ chain, state }) => {
          const { empty } = state.selection
          if (empty) {
            return chain()
              .insertContent({
                type: this.name,
                attrs: { condition, negated },
                content: [{ type: 'paragraph' }],
              })
              .run()
          }

          return chain().wrapIn(this.name, { condition, negated }).run()
        },
      unwrapConditional:
        () =>
        ({ chain }) =>
          chain().lift(this.name).run(),
    }
  },
})
