import { render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Crisp } from '@/nosCommuns/sansSuivi/crisp'
import { posthog } from '@/nosCommuns/sansSuivi/posthog'
import {
  PostHogProvider,
  useFeatureFlagEnabled,
  usePostHog,
} from '@/nosCommuns/sansSuivi/posthogReact'

describe('remplaçants des outils de suivi éteints', () => {
  it('posthog ne fait rien et se dit non chargé', () => {
    expect(posthog.__loaded).toBe(false)
    expect(posthog.capture('x')).toBeUndefined()
    expect(posthog.getGroups()).toEqual({})
    expect(posthog.featureFlags).toBeUndefined()
  })

  it('les hooks PostHog répondent comme sans drapeaux chargés', () => {
    expect(renderHook(() => useFeatureFlagEnabled('x')).result.current).toBe(
      undefined
    )
    expect(
      renderHook(() => useFeatureFlagEnabled('x', true)).result.current
    ).toBe(true)
    expect(renderHook(() => usePostHog()).result.current).toBe(posthog)
  })

  it('PostHogProvider affiche ses enfants', () => {
    render(
      <PostHogProvider>
        <p>contenu</p>
      </PostHogProvider>
    )
    expect(screen.getByText('contenu')).toBeTruthy()
  })

  it('crisp ne fait rien, même pour une méthode inconnue', () => {
    expect(Crisp.chat.isChatOpened()).toBe(false)
    expect(Crisp.user.setEmail('a@exemple.test')).toBeUndefined()
    expect(Crisp.configure('x')).toBeUndefined()
    expect((Crisp as unknown as { load: () => unknown }).load()).toBeUndefined()
  })
})
