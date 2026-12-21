import { Mark, mergeAttributes } from '@tiptap/core'

/**
 * The text colours the back accepts (ContractArticleSanitizerConfig::TEXT_COLORS), by key:
 * the PDF gives each a print ink, the editor a token readable in both themes.
 */
export const TEXT_COLORS = [
  { key: 'gray', token: 'gray.fg' },
  { key: 'red', token: 'red.fg' },
  { key: 'orange', token: 'orange.fg' },
  { key: 'green', token: 'green.fg' },
  { key: 'blue', token: 'blue.fg' },
  { key: 'purple', token: 'purple.fg' },
] as const

export type TextColorKey = (typeof TEXT_COLORS)[number]['key']

const isTextColor = (value: unknown): value is TextColorKey =>
  TEXT_COLORS.some((color) => color.key === value)

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textColor: {
      setTextColor: (color: TextColorKey) => ReturnType
      unsetTextColor: () => ReturnType
    }
  }
}

/**
 * A colour as `span[data-color="red"]`, never an inline style: the back keeps only this
 * attribute, and only with a palette key. Any other colour reads back as plain text.
 */
export const TextColorMark = Mark.create({
  name: 'textColor',

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-color'),
        renderHTML: (attributes) => ({ 'data-color': attributes.color }),
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-color]',
        getAttrs: (element) =>
          isTextColor(element.getAttribute('data-color')) ? null : false,
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0]
  },

  addCommands() {
    return {
      setTextColor:
        (color) =>
        ({ commands }) =>
          commands.setMark(this.name, { color }),
      unsetTextColor:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    }
  },
})
