import { renderHook } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  effacerBrouillon,
  garderBrouillon,
  reprendreBrouillon,
} from './brouillonEtapes'

type Valeurs = { id: string; name: string; description: string; price: number }

const formulaire = () =>
  renderHook(() =>
    useForm<Valeurs>({
      defaultValues: { id: 'm1', name: 'Perceuse', description: '', price: 5 },
    })
  ).result.current

describe('brouillonEtapes', () => {
  beforeEach(() => window.sessionStorage.clear())

  it('garde les champs modifiés et les reprend, marqués modifiés, à l’étape suivante', () => {
    const avant = formulaire()
    avant.setValue('name', 'Perceuse à percussion')
    avant.setValue('price', 9)
    garderBrouillon('m1', avant, { name: true, price: true, id: true })

    const apres = formulaire()
    expect(reprendreBrouillon('m1', apres)).toBe(1)
    expect(apres.getValues('name')).toBe('Perceuse à percussion')
    expect(apres.getValues('price')).toBe(5)
    expect(apres.getFieldState('name').isDirty).toBe(true)
  })

  it('n’a plus rien à reprendre après effacement ou après une minute', () => {
    const avant = formulaire()
    avant.setValue('name', 'Escabeau')
    garderBrouillon('m1', avant, { name: true }, 0)
    expect(reprendreBrouillon('m1', formulaire(), 2 * 60 * 1000)).toBe(0)

    garderBrouillon('m1', avant, { name: true })
    effacerBrouillon('m1')
    expect(reprendreBrouillon('m1', formulaire())).toBe(0)
  })
})
