import { render } from '@testing-library/react'
import i18next from 'i18next'
import React from 'react'
import { describe, expect, it } from 'vitest'

import fr from '@/translations/fr/messages.json'

import { MessageMarkdown, messageText } from '../MessageMarkdown'

const i18n = i18next.createInstance()
void i18n.init({
  lng: 'fr',
  resources: { fr: { translation: fr } },
  initAsync: false,
  showSupportNotice: false,
  interpolation: { escapeValue: false },
})

const htmlOf = (
  content: string,
  parameters = '[]',
  author: { id: string } | null = null
) =>
  render(
    <MessageMarkdown>
      {messageText({ content, parameters, author }, i18n)}
    </MessageMarkdown>
  ).container

describe('chat message rendering', () => {
  it('neutralises scripts, event handlers, iframes and javascript: links', () => {
    const container = htmlOf(
      [
        '<img src="x" onerror="alert(1)">',
        '<iframe srcdoc="<script>alert(2)</script>"></iframe>',
        '<script>alert(3)</script>',
        '<a href="javascript:alert(4)">a</a>',
        '[b](javascript:alert(5))',
        '<div onclick="alert(6)" style="position:fixed">c</div>',
      ].join('\n')
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
    expect(container.querySelector('[onclick]')).toBeNull()
    expect(container.querySelector('[style]')).toBeNull()
    for (const link of container.querySelectorAll('a'))
      expect(link.getAttribute('href') ?? '').not.toMatch(/javascript:/i)
    expect(container.innerHTML).not.toMatch(
      /alert\(\d\)<\/script>|onerror|srcdoc/
    )
  })

  it('drops images and media that load remote resources (tracking pixels)', () => {
    const container = htmlOf(
      [
        '<img src="https://tracker.example/p.gif">',
        '![pixel](https://tracker.example/q.gif)',
        '<picture><source srcset="https://tracker.example/r.png"></picture>',
        '<video src="https://tracker.example/v.mp4" poster="https://tracker.example/p.png"></video>',
        '<audio src="https://tracker.example/a.mp3"></audio>',
      ].join('\n')
    )
    for (const tag of ['img', 'picture', 'source', 'video', 'audio'])
      expect(container.querySelector(tag)).toBeNull()
    expect(container.innerHTML).not.toContain('tracker.example')
  })

  it('keeps http, https and mailto links only', () => {
    const container = htmlOf(
      [
        '[web](https://communo.app)',
        '[plain](http://communo.app)',
        '[mail](mailto:hello@communo.app)',
        '<a href="ftp://communo.app/f">ftp</a>',
        '<a href="irc://irc.example/x">irc</a>',
      ].join('\n')
    )
    const hrefs = [...container.querySelectorAll('a')].map((link) =>
      link.getAttribute('href')
    )
    expect(hrefs).toContain('https://communo.app')
    expect(hrefs).toContain('http://communo.app')
    expect(hrefs).toContain('mailto:hello@communo.app')
    expect(container.innerHTML).not.toMatch(/ftp:|irc:/)
  })

  it('drops an image interpolated from a parameter into an automatic message', () => {
    const container = htmlOf(
      'pooling.booking.discussion.automaticMessages.ownerReminderByCommunoTeam',
      JSON.stringify({
        userName: 'Alice',
        materialName: 'Tente<img src="https://tracker.example/p.gif">',
      })
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.innerHTML).not.toContain('tracker.example')
  })

  it('keeps <strong> and line breaks', () => {
    const container = htmlOf('Bonjour <strong>à tous</strong>\nà demain')
    expect(container.querySelector('strong')?.textContent).toBe('à tous')
    expect(container.querySelector('br')).not.toBeNull()
  })

  it('translates a key with its parameters, the HTML sanitized', () => {
    const container = htmlOf(
      'pooling.booking.discussion.automaticMessages.ownerReminderByCommunoTeam',
      JSON.stringify({
        userName: 'Alice',
        materialName: 'Tente<img src=x onerror="alert(1)">',
      })
    )
    expect(container.textContent).toContain('Alice')
    expect(container.querySelector('strong')?.textContent).toBe('Tente')
    expect(container.querySelector('[onerror]')).toBeNull()
  })

  it('shows a typed message as is: never translated nor interpolated', () => {
    expect(
      messageText(
        {
          content:
            'Salut {{userName}} $t(pooling.booking.discussion.automaticMessages.returned)',
          parameters: JSON.stringify({ userName: 'Alice' }),
        },
        i18n
      )
    ).toBe(
      'Salut {{userName}} $t(pooling.booking.discussion.automaticMessages.returned)'
    )
    const container = htmlOf('Salut {{x}} et $t(a.b)')
    expect(container.textContent).toBe('Salut {{x}} et $t(a.b)')
  })

  it('never translates the content of an authored message, even a known key', () => {
    const key =
      'pooling.booking.discussion.automaticMessages.messageFromCommunoTeam'
    expect(i18n.exists(key)).toBe(true)
    expect(
      messageText(
        { content: key, parameters: '[]', author: { id: 'u1' } },
        i18n
      )
    ).toBe(key)
    expect(htmlOf(key, '[]', { id: 'u1' }).textContent).toBe(key)
    expect(htmlOf(key).textContent).toBe("Message de l'équipe Communo :")
  })

  it('survives malformed parameters', () => {
    expect(
      messageText(
        {
          content:
            'pooling.booking.discussion.automaticMessages.messageFromCommunoTeam',
          parameters: 'not json',
        },
        i18n
      )
    ).toBe("Message de l'équipe Communo :")
  })
})
