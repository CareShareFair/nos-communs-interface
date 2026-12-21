import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../../list/__tests__/renderWithChakra'
import { answerSegments, refHref } from '../answerSegments'
import { AnswerText } from '../AssistantAnswer'
import type { TurnRefs } from '../turnEvents'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

const refs: TurnRefs = {
  U1: { label: 'Élodie Martin', entity: 'user', id: 'u-1' },
  B2: { label: 'Perceuse du 3 mai', entity: 'booking', id: 'b 2' },
}

describe('refHref', () => {
  it('opens the row preview in its list', () => {
    expect(refHref('user', 'u-1')).toBe('/admin/users?peek=u-1')
    expect(refHref('booking', 'b-9')).toBe('/admin/bookings?peek=b-9')
    expect(refHref('community', 'c-3')).toBe('/admin/communities?peek=c-3')
  })
})

describe('answerSegments', () => {
  it('turns known handles into links and keeps the rest as text', () => {
    expect(answerSegments('Voir [[U1]] et [[B2]], pas [[Z9]].', refs)).toEqual([
      { kind: 'text', text: 'Voir ' },
      {
        kind: 'ref',
        handle: 'U1',
        label: 'Élodie Martin',
        href: '/admin/users?peek=u-1',
      },
      { kind: 'text', text: ' et ' },
      {
        kind: 'ref',
        handle: 'B2',
        label: 'Perceuse du 3 mai',
        href: refHref('booking', 'b 2'),
      },
      { kind: 'text', text: ', pas [[Z9]].' },
    ])
  })

  it('reads **bold** as bold text, around handles too', () => {
    expect(
      answerSegments('**Leny** et [[U1]] : **3** emprunts, a ** b', refs)
    ).toEqual([
      { kind: 'text', text: 'Leny', strong: true },
      { kind: 'text', text: ' et ' },
      {
        kind: 'ref',
        handle: 'U1',
        label: 'Élodie Martin',
        href: '/admin/users?peek=u-1',
      },
      { kind: 'text', text: ' : ' },
      { kind: 'text', text: '3', strong: true },
      { kind: 'text', text: ' emprunts, a ** b' },
    ])
  })

  it('does not take inherited properties for refs', () => {
    expect(answerSegments('[[constructor]]', {})).toEqual([
      { kind: 'text', text: '[[constructor]]' },
    ])
  })
})

describe('AnswerText', () => {
  it('renders server text as text, never as HTML', () => {
    const { container } = renderWithChakra(
      <AnswerText
        text={
          '<img src=x onerror="alert(1)"> [[U1]] **<i>x</i>** <script>bad()</script>'
        }
        refs={{ U1: { label: '<b>Élodie</b>', entity: 'user', id: 'u-1' } }}
      />
    )
    expect(container.querySelector('img, script, b, i')).toBeNull()
    expect(container.querySelector('strong')?.textContent).toBe('<i>x</i>')
    const link = screen.getByRole('link', { name: '<b>Élodie</b>' })
    expect(link.getAttribute('href')).toBe('/admin/users?peek=u-1')
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">')
  })
})
