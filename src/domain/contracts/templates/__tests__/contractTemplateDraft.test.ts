import { describe, expect, it } from 'vitest'

import {
  type ArticleDraft,
  type TemplateDraft,
  draftFromTemplate,
  draftReducer,
  emptyArticle,
  enumCaseName,
  isDraftDirty,
  libraryArticle,
  toUpdateInput,
  withPartiesVariables,
} from '../contractTemplateDraft'

const article = (
  id: string,
  title: string,
  lock: ArticleDraft['lock'] = null
): ArticleDraft => ({
  key: id,
  id,
  title,
  body: `<p>${title}</p>`,
  condition: 'Always',
  lock,
})

const base = (): TemplateDraft => ({
  name: 'Convention',
  locale: 'fr',
  term: 'Convention',
  title: 'Convention de mise à disposition',
  subtitle: null,
  reportTitle: null,
  showNetworkLogo: true,
  showCommunityLogo: false,
  articles: [
    article('a', 'Parties', 'Parties'),
    article('b', 'Objet'),
    article('c', 'Caution'),
    article('d', 'Signatures', 'Signatures'),
  ],
})

describe('contractTemplateDraft', () => {
  it('builds a draft from the API shape, keeping the article ids', () => {
    const draft = draftFromTemplate({
      name: 'X',
      locale: 'fr',
      term: 'Contrat',
      title: 'T',
      subtitle: 's',
      reportTitle: null,
      showNetworkLogo: true,
      showCommunityLogo: true,
      articles: {
        edges: [
          {
            node: {
              id: '/contract_template_articles/2',
              position: 1,
              title: 'B',
              body: '',
              condition: 'Always',
              lock: null,
            },
          },
          {
            node: {
              id: '/contract_template_articles/1',
              position: 0,
              title: 'A',
              body: '',
              condition: 'Always',
              lock: 'Parties',
            },
          },
        ],
      },
    })
    expect(draft.articles.map((a) => a.title)).toEqual(['A', 'B'])
    expect(draft.articles[0].id).toBe('/contract_template_articles/1')
  })

  it('moves an article but keeps the parties block first and the signatures block last', () => {
    const moved = draftReducer(base(), { type: 'move', from: 2, to: 0 })
    expect(moved.articles.map((a) => a.title)).toEqual([
      'Parties',
      'Caution',
      'Objet',
      'Signatures',
    ])

    const pinned = draftReducer(base(), { type: 'move', from: 1, to: 3 })
    expect(pinned.articles.map((a) => a.title)).toEqual([
      'Parties',
      'Caution',
      'Objet',
      'Signatures',
    ])
  })

  it('refuses to remove a locked article', () => {
    const removed = draftReducer(base(), { type: 'remove', key: 'a' })
    expect(removed.articles).toHaveLength(4)
    expect(
      draftReducer(base(), { type: 'remove', key: 'b' }).articles.map(
        (a) => a.title
      )
    ).toEqual(['Parties', 'Caution', 'Signatures'])
  })

  it('duplicates an article right after the original, without its id or lock', () => {
    const next = draftReducer(base(), { type: 'duplicate', key: 'a' })
    expect(next.articles.map((a) => a.title)).toEqual([
      'Parties',
      'Parties (copie)',
      'Objet',
      'Caution',
      'Signatures',
    ])
    expect(next.articles[1].id).toBeNull()
    expect(next.articles[1].lock).toBeNull()
    expect(next.articles[1].key).not.toBe('a')
  })

  it('inserts a new empty article before the signatures block', () => {
    const next = draftReducer(base(), {
      type: 'insert',
      article: emptyArticle('État des lieux'),
    })
    expect(next.articles.map((a) => a.title)).toEqual([
      'Parties',
      'Objet',
      'Caution',
      'État des lieux',
      'Signatures',
    ])
  })

  it('patches an article and the document fields', () => {
    const next = draftReducer(
      draftReducer(base(), {
        type: 'patchArticle',
        key: 'b',
        patch: { body: '<p>x</p>', condition: 'HasSecurityDeposit' },
      }),
      { type: 'patchDocument', patch: { term: 'Accord de prêt' } }
    )
    expect(next.articles[1].body).toBe('<p>x</p>')
    expect(next.articles[1].condition).toBe('HasSecurityDeposit')
    expect(next.term).toBe('Accord de prêt')
  })

  it('knows when the draft differs from what was loaded', () => {
    expect(isDraftDirty(base(), base())).toBe(false)
    expect(
      isDraftDirty(
        base(),
        draftReducer(base(), {
          type: 'patchDocument',
          patch: { title: 'Autre' },
        })
      )
    ).toBe(true)
  })

  it('serialises to the update mutation input, articles in order with their ids', () => {
    const input = toUpdateInput(
      '/contract_templates/1',
      draftReducer(base(), { type: 'insert', article: emptyArticle('Nouveau') })
    )
    expect(input.id).toBe('/contract_templates/1')
    expect(input.term).toBe('Convention')
    expect(
      input.articles?.map((a) => [a.id ?? null, a.title, a.lock ?? null])
    ).toEqual([
      ['a', 'Parties', 'Parties'],
      ['b', 'Objet', null],
      ['c', 'Caution', null],
      [null, 'Nouveau', null],
      ['d', 'Signatures', 'Signatures'],
    ])
  })

  it('reads back enum values as the case names the draft holds', () => {
    expect(enumCaseName('insurance_required')).toBe('InsuranceRequired')
    expect(enumCaseName('parties')).toBe('Parties')
    expect(enumCaseName('HasConsumables')).toBe('HasConsumables')
  })

  it('adds a library article without a second copy of a lock the draft already has', () => {
    const article = libraryArticle(
      {
        title: 'Signatures',
        body: '<p>Fait le …</p>',
        condition: 'is_contract',
        lock: 'signatures',
      },
      ['Parties', 'Signatures']
    )
    expect(article).toMatchObject({
      id: null,
      condition: 'IsContract',
      lock: null,
    })
  })

  it('keeps the lock of a library article the draft lacks', () => {
    const article = libraryArticle(
      { title: 'Parties', body: '', condition: 'always', lock: 'parties' },
      ['Signatures']
    )
    expect(article).toMatchObject({ condition: 'Always', lock: 'Parties' })
  })

  it('lets an unsaved locked article be removed', () => {
    const withExtra = draftReducer(base(), {
      type: 'insert',
      article: { ...emptyArticle('Parties bis'), lock: 'Parties' },
    })
    const extra = withExtra.articles.find((a) => a.title === 'Parties bis')
    expect(extra).toBeDefined()
    const after = draftReducer(withExtra, {
      type: 'remove',
      key: extra?.key ?? '',
    })
    expect(after.articles.some((a) => a.title === 'Parties bis')).toBe(false)
  })

  describe('withPartiesVariables', () => {
    const standard =
      '<p><strong>LE PRÊTEUR</strong><br />Nom : <span data-variable="owner_name"></span></p>'

    it('fills a parties article written before it held the parties variables', () => {
      const next = withPartiesVariables(
        draftReducer(base(), {
          type: 'patchArticle',
          key: 'a',
          patch: { body: '' },
        }),
        standard
      )
      expect(next.articles[0].body).toBe(standard)
    })

    it('keeps the text the author wrote, after the parties', () => {
      const next = withPartiesVariables(
        draftReducer(base(), {
          type: 'patchArticle',
          key: 'a',
          patch: { body: '<p>Entre les soussignés :</p>' },
        }),
        standard
      )
      expect(next.articles[0].body).toBe(
        `${standard}<p>Entre les soussignés :</p>`
      )
    })

    it('leaves a parties article that already prints the parties', () => {
      const draft = draftReducer(base(), {
        type: 'patchArticle',
        key: 'a',
        patch: { body: '<p><span data-variable="borrower_name"></span></p>' },
      })
      expect(withPartiesVariables(draft, standard)).toBe(draft)
    })

    it('leaves a draft without a parties article', () => {
      const draft = draftReducer(base(), {
        type: 'patchArticle',
        key: 'a',
        patch: { lock: null },
      })
      expect(withPartiesVariables(draft, standard)).toBe(draft)
    })
  })
})
