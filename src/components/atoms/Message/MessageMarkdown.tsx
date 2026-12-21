import type { i18n as I18n } from 'i18next'
import React from 'react'
import ReactMarkdown, { type Options } from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, {
  defaultSchema,
  type Options as SanitizeSchema,
} from 'rehype-sanitize'

/** Elements that load a remote resource when rendered (tracking pixels, media). */
const REMOTE_RESOURCE_TAGS = new Set([
  'audio',
  'embed',
  'iframe',
  'img',
  'object',
  'picture',
  'source',
  'track',
  'video',
])

/**
 * The default (GitHub-like) schema, minus every element that loads a remote resource: an
 * `<img src="https://…">` typed in a message, or interpolated from a parameter into an
 * automatic message, would otherwise leak the reader's IP and reading time. Links stay, with
 * http, https and mailto only.
 */
export const MESSAGE_SANITIZE_SCHEMA: SanitizeSchema = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter(
    (tag) => !REMOTE_RESOURCE_TAGS.has(tag)
  ),
  attributes: Object.fromEntries(
    Object.entries(defaultSchema.attributes ?? {}).filter(
      ([tag]) => !REMOTE_RESOURCE_TAGS.has(tag)
    )
  ),
  protocols: { href: ['http', 'https', 'mailto'] },
}

/**
 * Raw HTML is parsed (the translated automatic messages carry `<strong>`, newlines become
 * `<br />`, older stored messages may hold tags), then sanitized: scripts, event handlers,
 * iframes, images and `javascript:` links never reach the page.
 */
const REHYPE_PLUGINS: Options['rehypePlugins'] = [
  rehypeRaw,
  [rehypeSanitize, MESSAGE_SANITIZE_SCHEMA],
]

/** A chat message's content as Markdown with sanitized HTML. */
export const MessageMarkdown = ({ children }: { children: string }) => (
  <ReactMarkdown rehypePlugins={REHYPE_PLUGINS}>{children}</ReactMarkdown>
)

const parametersOf = (
  json: string | null | undefined
): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(json ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

/**
 * The text of a message. Only a message without an author (an automatic message posted by
 * Communo) has its content translated, when it is a known key, with its parameters. Authored
 * content (what a member or an admin typed) is always shown as is, never translated nor
 * interpolated: a member typing a key must not pass for the Communo team, and `{{x}}` and
 * `$t(…)` stay literal.
 */
export function messageText(
  message: {
    content: string
    parameters?: string | null
    author?: unknown
  },
  i18n: Pick<I18n, 'exists' | 't'>
): string {
  const { content, parameters, author } = message
  if (!author && content !== '' && i18n.exists(content))
    return String(i18n.t(content, parametersOf(parameters)))
  return content.replaceAll(/\n/g, '<br />')
}
