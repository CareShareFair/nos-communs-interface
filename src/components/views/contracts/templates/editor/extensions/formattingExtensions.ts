import StarterKit from '@tiptap/starter-kit'

import { TextColorMark } from './TextColorMark'

/**
 * The formatting an article may use, matching the back's allow-list: paragraphs, two heading
 * levels, bold / italic / underline / strike, lists, quotes, dividers and palette colours.
 * No code, no links (the toolbar has no way to edit them).
 */
export const formattingExtensions = () => [
  StarterKit.configure({
    heading: { levels: [3, 4] },
    codeBlock: false,
    code: false,
    link: false,
  }),
  TextColorMark,
]
