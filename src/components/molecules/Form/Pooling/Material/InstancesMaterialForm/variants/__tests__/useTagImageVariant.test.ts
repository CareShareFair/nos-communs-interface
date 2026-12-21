import { act, renderHook } from '@testing-library/react'
import { vi } from 'vitest'

import { useTagImageVariant } from '../useTagImageVariant'
import type { ImageNode } from '../variantImagesUtils'
import type { VariantAxisDraft } from '../variantsFormUtils'

const mutate = vi.fn()

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [mutate, { loading: false }],
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock('react-toastify', () => ({ toast: { error: vi.fn() } }))

const axes: VariantAxisDraft[] = [
  {
    axisId: 'color',
    name: 'Couleur',
    values: [
      { valueId: 'red', label: 'Rouge' },
      { valueId: 'blue', label: 'Bleu' },
    ],
  },
  { axisId: 'size', name: 'Taille', values: [{ valueId: 's', label: 'S' }] },
]

const image = (id: string, valueIds: string[]): ImageNode => ({
  id,
  variantValues: {
    edges: valueIds.map((valueId) => ({ node: { id: valueId } })),
  },
})

const images = [image('a', ['red', 's']), image('b', ['red']), image('c', [])]

const sent = () =>
  mutate.mock.calls.map(([options]) => options.variables as unknown)

beforeEach(() => mutate.mockReset().mockResolvedValue({}))

describe('useTagImageVariant', () => {
  it('adds the value to one photo, keeping its other axis', async () => {
    const { result } = renderHook(() => useTagImageVariant(images, axes))
    await act(() => result.current.setValueOnImage('c', 'color', 'blue'))
    expect(sent()).toEqual([{ id: 'c', variantValueIds: ['blue'] }])

    mutate.mockClear()
    await act(() => result.current.setValueOnImage('a', 'color', 'blue'))
    expect(sent()).toEqual([{ id: 'a', variantValueIds: ['s', 'blue'] }])
  })

  it('removes the value from that photo only', async () => {
    const { result } = renderHook(() => useTagImageVariant(images, axes))
    await act(() => result.current.removeValueFromImage('a', 'red'))
    expect(sent()).toEqual([{ id: 'a', variantValueIds: ['s'] }])
  })

  it('reports a failed mutation', async () => {
    mutate.mockRejectedValueOnce(new Error('boom'))
    const { result } = renderHook(() => useTagImageVariant(images, axes))
    let ok = true
    await act(async () => {
      ok = await result.current.removeValueFromImage('b', 'red')
    })
    expect(ok).toBe(false)
  })
})
