import { describe, expect, it } from 'vitest'

import en from '@/translations/en/messages.json'
import fr from '@/translations/fr/messages.json'

import { ARTICLE_CONDITIONS } from '../ArticleVisibilitySelect'
import { conditionalBlockLabelKey } from '../extensions/conditionalBlockLabel'

const at = (messages: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      messages
    )

describe('conditionalBlockLabelKey', () => {
  it('says plainly when a block shows, for every condition and its opposite, in French and English', () => {
    for (const condition of ARTICLE_CONDITIONS) {
      for (const negated of [false, true]) {
        const key = conditionalBlockLabelKey(condition, negated)
        expect(at(fr, key), `fr ${key}`).toEqual(expect.any(String))
        expect(at(en, key), `en ${key}`).toEqual(expect.any(String))
      }
    }
  })

  it('reads the stored data-if value and states the opposite when negated', () => {
    expect(at(fr, conditionalBlockLabelKey('has_security_deposit', true))).toBe(
      'Si aucune caution n’est demandée'
    )
    expect(
      at(en, conditionalBlockLabelKey('has_security_deposit', false))
    ).toBe('If a deposit is asked')
  })
})
