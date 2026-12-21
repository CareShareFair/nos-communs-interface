import type {
  ContractArticleCondition,
  ContractArticleLock,
  UpdateContractTemplateInput,
} from '@/graphql/api/generated'

/**
 * The editor's working copy of a template. Pure data and pure transitions: the view keeps it
 * in a reducer, the GraphQL layer turns it into the update mutation input. Nothing here knows
 * about React or Apollo, which is what makes it testable in isolation.
 */

export type ArticleDraft = {
  /** Stable client key, so React and dnd-kit survive an article without an id yet. */
  key: string
  /** The API id, null for an article created in this session. */
  id: string | null
  title: string
  /** Sanitised HTML with `span[data-variable]` chips and `div[data-if]` blocks. */
  body: string
  condition: ContractArticleCondition | string
  lock: ContractArticleLock | string | null
}

export type TemplateDraft = {
  name: string
  locale: string
  term: string
  title: string
  subtitle: string | null
  reportTitle: string | null
  showNetworkLogo: boolean
  showCommunityLogo: boolean
  articles: ArticleDraft[]
}

export type DraftAction =
  | { type: 'reset'; draft: TemplateDraft }
  | { type: 'patchDocument'; patch: Partial<Omit<TemplateDraft, 'articles'>> }
  | {
      type: 'patchArticle'
      key: string
      patch: Partial<Omit<ArticleDraft, 'key' | 'id'>>
    }
  | { type: 'move'; from: number; to: number }
  | { type: 'remove'; key: string }
  | { type: 'duplicate'; key: string }
  | { type: 'insert'; article: ArticleDraft }

let keySeed = 0
export const newArticleKey = (): string =>
  `new-${Date.now().toString(36)}-${(keySeed++).toString(36)}`

export const emptyArticle = (title = ''): ArticleDraft => ({
  key: newArticleKey(),
  id: null,
  title,
  body: '<p></p>',
  condition: 'Always',
  lock: null,
})

/** The slice of the editor fragment the draft is built from; nullable the way the API answers. */
type ApiTemplate = {
  name: string
  locale: string
  term: string
  title: string
  subtitle?: string | null
  reportTitle?: string | null
  showNetworkLogo: boolean
  showCommunityLogo: boolean
  articles?: {
    edges?: Array<{
      node?: {
        id: string
        position: number
        title: string
        body: string
        condition: ContractArticleCondition | string
        lock?: ContractArticleLock | string | null
      } | null
    } | null> | null
  } | null
}

export function draftFromTemplate(template: ApiTemplate): TemplateDraft {
  const articles = (template.articles?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => Boolean(node))
    .sort((a, b) => a.position - b.position)
    .map((node): ArticleDraft => ({
      key: node.id,
      id: node.id,
      title: node.title,
      body: node.body,
      condition: node.condition,
      lock: node.lock ?? null,
    }))

  return {
    name: template.name,
    locale: template.locale,
    term: template.term,
    title: template.title,
    subtitle: template.subtitle ?? null,
    reportTitle: template.reportTitle ?? null,
    showNetworkLogo: template.showNetworkLogo,
    showCommunityLogo: template.showCommunityLogo,
    articles,
  }
}

const isParties = (article: ArticleDraft) =>
  article.lock === 'Parties' || article.lock === 'parties'
const isSignatures = (article: ArticleDraft) =>
  article.lock === 'Signatures' || article.lock === 'signatures'

/** Parties first, signatures last, everything else in the order given — the back's rule, applied early. */
const pin = (articles: ArticleDraft[]): ArticleDraft[] => [
  ...articles.filter(isParties),
  ...articles.filter((a) => !isParties(a) && !isSignatures(a)),
  ...articles.filter(isSignatures),
]

export function draftReducer(
  draft: TemplateDraft,
  action: DraftAction
): TemplateDraft {
  switch (action.type) {
    case 'reset':
      return action.draft
    case 'patchDocument':
      return { ...draft, ...action.patch }
    case 'patchArticle':
      return {
        ...draft,
        articles: draft.articles.map((article) =>
          article.key === action.key ? { ...article, ...action.patch } : article
        ),
      }
    case 'move': {
      const articles = [...draft.articles]
      const [moved] = articles.splice(action.from, 1)
      if (!moved) return draft
      articles.splice(action.to, 0, moved)
      return { ...draft, articles: pin(articles) }
    }
    case 'remove': {
      const target = draft.articles.find(
        (article) => article.key === action.key
      )
      // A saved locked article holds mandatory data; an unsaved one is a mistake to undo.
      if (!target || (target.lock && target.id !== null)) return draft
      return {
        ...draft,
        articles: draft.articles.filter(
          (article) => article.key !== action.key
        ),
      }
    }
    case 'duplicate': {
      const index = draft.articles.findIndex(
        (article) => article.key === action.key
      )
      if (index === -1) return draft
      const source = draft.articles[index]
      const copy: ArticleDraft = {
        key: newArticleKey(),
        id: null,
        title: `${source.title} (copie)`,
        body: source.body,
        condition: source.condition,
        lock: null,
      }
      const articles = [...draft.articles]
      articles.splice(index + 1, 0, copy)
      return { ...draft, articles: pin(articles) }
    }
    case 'insert':
      return { ...draft, articles: pin([...draft.articles, action.article]) }
  }
}

const comparable = (draft: TemplateDraft) =>
  JSON.stringify({
    ...draft,
    articles: draft.articles.map(({ key: _key, ...rest }) => rest),
  })

export function isDraftDirty(
  loaded: TemplateDraft,
  current: TemplateDraft
): boolean {
  return comparable(loaded) !== comparable(current)
}

export function toUpdateInput(
  id: string,
  draft: TemplateDraft
): UpdateContractTemplateInput {
  return {
    id,
    name: draft.name,
    locale: draft.locale,
    term: draft.term,
    title: draft.title,
    subtitle: draft.subtitle,
    reportTitle: draft.reportTitle,
    showNetworkLogo: draft.showNetworkLogo,
    showCommunityLogo: draft.showCommunityLogo,
    articles: draft.articles.map((article) => ({
      ...(article.id ? { id: article.id } : {}),
      title: article.title,
      body: article.body,
      condition: article.condition,
      lock: article.lock,
    })),
  }
}

/** The draft as the preview query's `draft` argument (same shape as the update input, without the id). */
export function toDraftPayload(draft: TemplateDraft) {
  const { id: _id, ...rest } = toUpdateInput('', draft)
  return rest
}

/**
 * GraphQL exposes enum case names (`InsuranceRequired`) while some payloads carry the backing
 * values (`insurance_required`, the article library, `data-if`): the draft holds case names.
 */
export function enumCaseName(value: string): string {
  return value
    .split('_')
    .map((part) => (part === '' ? '' : part[0].toUpperCase() + part.slice(1)))
    .join('')
}

/** A library entry as a new draft article; a lock the draft already has is not copied. */
export function libraryArticle(
  entry: {
    title: string
    body: string
    condition: string
    lock?: string | null
  },
  presentLocks: string[]
): ArticleDraft {
  const lock = entry.lock ? enumCaseName(entry.lock) : null
  return {
    key: newArticleKey(),
    id: null,
    title: entry.title,
    body: entry.body,
    condition: enumCaseName(entry.condition),
    lock: lock && !presentLocks.map(enumCaseName).includes(lock) ? lock : null,
  }
}

/** The parties variables, as the back looks for them to stop drawing its automatic table. */
const PARTIES_VARIABLE = /data-variable="(owner|borrower)_/

/**
 * A parties article written before it held the parties variables is empty, or holds only the
 * author's text: the back then draws an automatic table the author cannot edit, and the
 * required variables read as missing. Puts the standard parties (from the article library)
 * first, so they show and can be edited; the author's text follows.
 */
export function withPartiesVariables(
  draft: TemplateDraft,
  standardPartiesBody: string
): TemplateDraft {
  const index = draft.articles.findIndex(isParties)
  const parties = draft.articles[index]
  if (!parties || PARTIES_VARIABLE.test(parties.body)) return draft
  const ownText = parties.body.replace(/<p>\s*<\/p>/g, '').trim()
  const articles = [...draft.articles]
  articles[index] = { ...parties, body: standardPartiesBody + ownText }
  return { ...draft, articles }
}
