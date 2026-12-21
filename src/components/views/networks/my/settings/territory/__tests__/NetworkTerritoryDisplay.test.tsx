import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { population?: string }) =>
      options?.population ? `${key} [${options.population}]` : key,
    i18n: { language: 'en' },
  }),
}))

import { NetworkTerritoryDisplay } from '../NetworkTerritoryDisplay'
import {
  billablePopulationView,
  canReadNetworkTerritory,
  type NetworkTerritoryData,
} from '../networkTerritoryView'

const NONE: NetworkTerritoryData = {
  territorySiret: null,
  territoryName: null,
  territoryPopulation: null,
  territoryPopulationSource: null,
  territoryPopulationValidated: false,
  communitiesPopulation: null,
  billablePopulation: null,
  billablePopulationFromCommunities: false,
  billablePopulationStatus: 'missing',
}

const FROM_BEFFROI: NetworkTerritoryData = {
  ...NONE,
  territorySiret: '20007116500019',
  territoryName: 'La Roche-sur-Yon Agglomération',
  territoryPopulation: 96512,
  territoryPopulationSource: 'beffroi',
  billablePopulation: 96512,
  billablePopulationStatus: 'ready',
}

const show = (network: NetworkTerritoryData) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <NetworkTerritoryDisplay network={network} onEdit={() => {}} />
    </ChakraProvider>
  )

describe('NetworkTerritoryDisplay', () => {
  it('invites to set the local authority when there is none', () => {
    show(NONE)

    expect(
      screen.getByText('networks.edit.territory.empty')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'networks.edit.territory.actions.set',
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByText('networks.edit.territory.billable.label')
    ).not.toBeInTheDocument()
  })

  it('shows a territory from INSEE and the population billed', () => {
    show(FROM_BEFFROI)

    expect(
      screen.getByText('La Roche-sur-Yon Agglomération')
    ).toBeInTheDocument()
    expect(screen.getByText('200 071 165 00019')).toBeInTheDocument()
    expect(screen.getByText('territory.source.beffroi')).toBeInTheDocument()
    expect(
      screen.getByText('networks.edit.territory.billable.label')
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/networks\.edit\.territory\.billable\.fromCommunities/)
    ).not.toBeInTheDocument()
  })

  it('explains the population comes from the communities only when they total more', () => {
    show({
      ...FROM_BEFFROI,
      communitiesPopulation: 150000,
      billablePopulation: 150000,
      billablePopulationFromCommunities: true,
    })

    expect(
      screen.getByText(
        'networks.edit.territory.billable.fromCommunities [150,000]'
      )
    ).toBeInTheDocument()
  })

  it('says a declared population waits for Communo’s validation', () => {
    show({
      ...NONE,
      territoryName: 'Ville de Lausanne',
      territoryPopulation: 140000,
      territoryPopulationSource: 'declared',
      territoryPopulationValidated: false,
      billablePopulationStatus: 'pending_validation',
    })

    expect(
      screen.getByText('territory.source.declaredPending')
    ).toBeInTheDocument()
    expect(
      screen.getByText('networks.edit.territory.declaredPending')
    ).toBeInTheDocument()
    // One explanation is enough.
    expect(
      screen.queryByText('networks.edit.territory.billable.pending')
    ).not.toBeInTheDocument()
  })

  it('shows a validated declaration as billable', () => {
    show({
      ...NONE,
      territoryName: 'Ville de Lausanne',
      territoryPopulation: 140000,
      territoryPopulationSource: 'declared',
      territoryPopulationValidated: true,
      billablePopulation: 140000,
      billablePopulationStatus: 'ready',
    })

    expect(
      screen.getByText('territory.source.declaredValidated')
    ).toBeInTheDocument()
    // In the summary, and as the population billed.
    expect(
      screen.getAllByText('territory.population.inhabitants [140,000]')
    ).toHaveLength(2)
  })

  it('says the population is on its way when the directory has not answered', () => {
    show({ ...NONE, territorySiret: '20007116500019' })

    expect(screen.getByText('territory.source.awaiting')).toBeInTheDocument()
    expect(
      screen.getByText('networks.edit.territory.awaiting')
    ).toBeInTheDocument()
    expect(
      screen.getByText('territory.summary.populationAwaiting')
    ).toBeInTheDocument()
  })
})

describe('networkTerritoryView', () => {
  it('reads the billable population status', () => {
    expect(billablePopulationView(FROM_BEFFROI)).toEqual({
      kind: 'ready',
      population: 96512,
      fromCommunities: false,
    })
    expect(
      billablePopulationView({
        ...NONE,
        billablePopulationStatus: 'pending_validation',
      })
    ).toEqual({ kind: 'pending' })
    expect(
      billablePopulationView({ ...NONE, territorySiret: '20007116500019' })
    ).toEqual({ kind: 'awaiting' })
    expect(billablePopulationView(NONE)).toEqual({ kind: 'none' })
  })

  it('hides the block from a reader the field security nulled everything for', () => {
    expect(canReadNetworkTerritory(NONE)).toBe(true)
    expect(
      canReadNetworkTerritory({ ...NONE, billablePopulationStatus: null })
    ).toBe(false)
    expect(canReadNetworkTerritory(null)).toBe(false)
  })
})
