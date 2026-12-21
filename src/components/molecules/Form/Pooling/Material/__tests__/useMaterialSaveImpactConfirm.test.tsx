import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { act, renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('react-toastify', () => ({ toast: { error: vi.fn() } }))

import { EditMaterialFormFormValues } from '../types'
import {
  pendingUnitReduction,
  type SaveImpactFlags,
  useMaterialSaveImpactConfirm,
} from '../useMaterialSaveImpactConfirm'

const MATERIAL_IRI = '/materials/drill'

const turnedOff = {
  instanceManagementEnabled: false,
} as EditMaterialFormFormValues

const units = (...statuses: string[]) => ({
  edges: statuses.map((status) => ({ node: { status } })),
})

describe('pendingUnitReduction', () => {
  const stockOf = (stockQuantity: number) =>
    ({
      instanceManagementEnabled: true,
      stockOnlyMode: true,
      stockQuantity,
      variantAxes: [],
    }) as unknown as EditMaterialFormFormValues

  it('keeps one unit when unit management is turned off', () => {
    expect(
      pendingUnitReduction(
        { instanceManagementEnabled: true, instances: units('active') },
        turnedOff
      )
    ).toEqual({ kind: 'disable', keptUnits: 1 })
  })

  it('compares a lowered stock with the bookable units only', () => {
    const material = {
      instanceManagementEnabled: true,
      instances: units('active', 'active', 'active', 'inactive', 'maintenance'),
    }
    expect(pendingUnitReduction(material, stockOf(2))).toEqual({
      kind: 'stock',
      keptUnits: 2,
    })
    expect(pendingUnitReduction(material, stockOf(3))).toBeNull()
    expect(pendingUnitReduction(material, stockOf(4))).toBeNull()
  })
})

/** Answers the unit reduction impact query and records the operations sent. */
const impactClient = (sent: string[], count: number, reassignedCount = 0) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sent.push(operation.operationName ?? '')
          observer.next({
            data: {
              pendingCountUnitReductionBookings: {
                __typename: 'UnitReductionBookings',
                id: 'pending-count',
                count,
                reassignedCount,
              },
            },
          })
          observer.complete()
        })
    ),
  })

const renderImpactHook = (
  client: ApolloClient,
  material = { id: MATERIAL_IRI, instanceManagementEnabled: true }
) =>
  renderHook(() => useMaterialSaveImpactConfirm(material, () => []), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <ApolloProvider client={client}>{children}</ApolloProvider>
    ),
  })

describe('useMaterialSaveImpactConfirm', () => {
  it('does not ask anything while unit management stays on', async () => {
    const sent: string[] = []
    const { result } = renderImpactHook(impactClient(sent, 3))

    await expect(
      result.current.confirmSaveImpacts({
        instanceManagementEnabled: true,
      } as EditMaterialFormFormValues)
    ).resolves.toEqual({ confirmBookingCancellations: false })
    expect(sent).toEqual([])
  })

  it('saves without a dialog when no booking would be canceled', async () => {
    const sent: string[] = []
    const { result } = renderImpactHook(impactClient(sent, 0, 2))

    let confirmed: SaveImpactFlags | null = null
    await act(async () => {
      confirmed = await result.current.confirmSaveImpacts(turnedOff)
    })
    expect(confirmed).toEqual({ confirmBookingCancellations: false })
    expect(sent).toEqual(['unitReductionPendingBookingsCount'])
    expect(result.current.dialog.open).toBe(false)
  })

  it('waits for the owner when bookings would be canceled', async () => {
    const { result } = renderImpactHook(impactClient([], 2, 1))

    let confirmed: Promise<SaveImpactFlags | null> = Promise.resolve(null)
    act(() => {
      confirmed = result.current.confirmSaveImpacts(turnedOff)
    })
    await waitFor(() => expect(result.current.dialog.open).toBe(true))
    expect(result.current.dialog.confirmColorPalette).toBe('red')
    expect(result.current.dialog.description).toContain(
      'pooling.form.options.unitReductionConfirm.reassigned'
    )

    act(() => result.current.dialog.setOpen(false))

    await expect(confirmed).resolves.toBeNull()
    expect(result.current.dialog.open).toBe(false)
  })

  it('goes on with the save once the owner confirms', async () => {
    const { result } = renderImpactHook(impactClient([], 1))

    let confirmed: Promise<SaveImpactFlags | null> = Promise.resolve(null)
    act(() => {
      confirmed = result.current.confirmSaveImpacts(turnedOff)
    })
    await waitFor(() => expect(result.current.dialog.open).toBe(true))
    expect(result.current.dialog.description).not.toContain('reassigned')

    act(() => result.current.dialog.onConfirm())

    await expect(confirmed).resolves.toEqual({
      confirmBookingCancellations: true,
    })
  })
})
