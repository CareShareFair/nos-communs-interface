import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  type ChildCollectivityCandidate,
  fetchChildCollectivities,
  toggleBranchWithHierarchy,
  toggleChildWithHierarchy,
} from '../childCollectivities'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('fetchChildCollectivities', () => {
  it('returns null for a standalone commune', async () => {
    const result = await fetchChildCollectivities({
      siren: '214400434',
      territoryType: 'commune',
    })
    expect(result).toBeNull()
  })

  it('returns sorted communes with SIREN and GPS coordinates for an EPCI (maxDepth 1)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            code: '44063',
            nom: 'Gétigné',
            siren: '214400632',
            population: 3800,
            codesPostaux: ['44190'],
            centre: { coordinates: [-1.249, 47.075] },
          },
          {
            code: '44043',
            nom: 'Clisson',
            siren: '214400434',
            population: 7500,
            codesPostaux: ['44190'],
            centre: { coordinates: [-1.283, 47.087] },
          },
        ]),
        { status: 200 }
      )
    )

    const result = await fetchChildCollectivities({
      siren: '200067635',
      territoryType: 'epci',
    })

    expect(result?.kind).toBe('communes')
    expect(result?.parentLevel).toBe('epci')
    expect(result?.maxDepth).toBe(1)
    expect(result?.items).toHaveLength(2)
    expect(result?.items[0]).toEqual({
      key: 'commune:44043',
      name: 'Clisson',
      siren: '214400434',
      population: 7500,
      postalCode: '44190',
      address: '44190 Clisson',
      latitude: '47.087',
      longitude: '-1.283',
      kindLabel: 'Commune',
      depth: 1,
      parentKey: null,
      parentName: null,
    })
  })

  it('supports depth 3 (Departments -> EPCIs -> Communes) for a region', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    // 1. EPCI direct check -> 404
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))
    // 2. SIRENE registry lookup -> région 52
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              siren: '234400034',
              complements: {
                collectivite_territoriale: {
                  niveau: 'région',
                  code_insee: '52',
                },
              },
            },
          ],
        }),
        { status: 200 }
      )
    )
    // 3. Departments of region 52
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ code: '44', nom: 'Loire-Atlantique' }]),
        { status: 200 }
      )
    )
    // 4. EPCIs of department 44
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            code: '244400404',
            nom: 'Nantes Métropole',
            type: 'ME',
            population: 680000,
          },
        ]),
        { status: 200 }
      )
    )
    // 5. Communes of department 44
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            code: '44109',
            nom: 'Nantes',
            siren: '214401093',
            population: 325000,
            codesPostaux: ['44000'],
            codeEpci: '244400404',
            centre: { coordinates: [-1.553, 47.218] },
          },
        ]),
        { status: 200 }
      )
    )

    const result = await fetchChildCollectivities({
      siren: '234400034',
      territoryType: 'region',
      depth: 3,
    })

    expect(result?.parentLevel).toBe('region')
    expect(result?.maxDepth).toBe(3)
    expect(result?.depth).toBe(3)
    expect(result?.items.map((i) => [i.key, i.depth, i.parentKey])).toEqual([
      ['department:44', 1, null],
      ['epci:244400404', 2, 'department:44'],
      ['commune:44109', 3, 'epci:244400404'],
    ])
  })
})

describe('hierarchy selection helpers (3 levels)', () => {
  const dept: ChildCollectivityCandidate = {
    key: 'department:44',
    name: 'Département Loire-Atlantique',
    siren: null,
    population: null,
    postalCode: null,
    address: 'Loire-Atlantique',
    latitude: null,
    longitude: null,
    kindLabel: 'Département',
    depth: 1,
    parentKey: null,
    parentName: null,
  }
  const epci: ChildCollectivityCandidate = {
    key: 'epci:244400404',
    name: 'Nantes Métropole',
    siren: '244400404',
    population: 680000,
    postalCode: null,
    address: 'Nantes Métropole',
    latitude: null,
    longitude: null,
    kindLabel: 'ME',
    depth: 2,
    parentKey: 'department:44',
    parentName: 'Département Loire-Atlantique',
  }
  const commune: ChildCollectivityCandidate = {
    key: 'commune:44109',
    name: 'Nantes',
    siren: '214401093',
    population: 325000,
    postalCode: '44000',
    address: '44000 Nantes',
    latitude: '47.218',
    longitude: '-1.553',
    kindLabel: 'Commune',
    depth: 3,
    parentKey: 'epci:244400404',
    parentName: 'Nantes Métropole',
  }
  const all = [dept, epci, commune]

  it('auto-selects all ancestors when picking a depth-3 node and cascades deselection down', () => {
    const selected = toggleChildWithHierarchy([], commune, all)
    expect(selected.map((c) => c.key).sort()).toEqual([
      'commune:44109',
      'department:44',
      'epci:244400404',
    ])

    const afterDeptDeselect = toggleChildWithHierarchy(selected, dept, all)
    expect(afterDeptDeselect).toEqual([])
  })

  it('toggles an entire branch cleanly', () => {
    const branchSelected = toggleBranchWithHierarchy([], 'epci:244400404', all)
    expect(branchSelected.map((c) => c.key).sort()).toEqual([
      'commune:44109',
      'department:44',
      'epci:244400404',
    ])

    const branchCleared = toggleBranchWithHierarchy(
      branchSelected,
      'epci:244400404',
      all
    )
    expect(branchCleared.map((c) => c.key).sort()).toEqual([
      'department:44',
      'epci:244400404',
    ])
  })
})
