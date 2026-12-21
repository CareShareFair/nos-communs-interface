import { describe, expect, it } from 'vitest'

import { getContextSwitchTargetPath } from './contextSwitchNavigation'

describe('getContextSwitchTargetPath', () => {
  it('maps network members route to community members route', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/n/le-cadran/members',
      targetContextIri: '/circles/vega',
    })

    expect(target).toBe('/c/vega/members')
  })

  it('drops optional network community slug when mapping to community members', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/n/le-cadran/members/child-community',
      targetContextIri: '/circles/vega',
    })

    expect(target).toBe('/c/vega/members')
  })

  it('maps community members route to network members route', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/c/le-cadran/members',
      targetContextIri: '/networks/vega',
    })

    expect(target).toBe('/n/vega/members')
  })

  it('keeps equivalent booking route between network and community', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/n/le-cadran/bookings/requests',
      targetContextIri: '/circles/vega',
    })

    expect(target).toBe('/c/vega/bookings/requests')
  })

  it.each([
    ['a community', '/circles/vega'],
    ['a network', '/networks/vega'],
    ['my own context', null],
  ])('keeps the material search where it is when switching to %s', (_, iri) => {
    expect(
      getContextSwitchTargetPath({
        currentPathname: '/pooling',
        targetContextIri: iri,
      })
    ).toBe('/pooling')
  })

  it('maps /my route to contextual equivalent', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/my/materials',
      targetContextIri: '/networks/vega',
    })

    expect(target).toBe('/n/vega/materials')
  })

  it('keeps /my/alerts when stored context is a circle', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/my/alerts',
      targetContextIri: '/circles/vega',
    })

    expect(target).toBe('/my/alerts')
  })

  it('keeps /my/alerts when stored context is a network', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/my/alerts',
      targetContextIri: '/networks/vega',
    })

    expect(target).toBe('/my/alerts')
  })

  it('falls back to home when switching contextual members route to user context', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/n/le-cadran/members',
      targetContextIri: null,
    })

    expect(target).toBe('/my/networks')
  })

  it('maps contextual settings route to profile in user context', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/n/le-cadran/settings',
      targetContextIri: null,
    })

    expect(target).toBe('/my/profile')
  })

  it('maps /pooling/:slug/edit to contextual material edit (network)', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/pooling/video-projecteur-10/edit',
      targetContextIri: '/networks/le-cadran',
    })

    expect(target).toBe('/n/le-cadran/materials/video-projecteur-10/edit')
  })

  it('maps contextual material edit to pooling URL in user context', () => {
    const target = getContextSwitchTargetPath({
      currentPathname:
        '/c/vega/materials/video-projecteur-10/edit/informations',
      targetContextIri: null,
    })

    expect(target).toBe('/pooling/video-projecteur-10/edit/informations')
  })

  it('keeps pooling material edit URL when already in user context', () => {
    const target = getContextSwitchTargetPath({
      currentPathname: '/pooling/foo/edit/options',
      targetContextIri: null,
    })

    expect(target).toBe('/pooling/foo/edit/options')
  })

  it('maps a material log book from the user space to the community one', () => {
    expect(
      getContextSwitchTargetPath({
        currentPathname: '/my/materials/poussette/log-book',
        targetContextIri: '/circles/vega',
      })
    ).toBe('/c/vega/materials/poussette/log-book')
  })

  it('maps a material calendar from the user space to the network one', () => {
    expect(
      getContextSwitchTargetPath({
        currentPathname: '/my/materials/poussette/calendar',
        targetContextIri: '/networks/le-cadran',
      })
    ).toBe('/n/le-cadran/materials/poussette/calendar')
  })

  it('maps a contextual material log book back to the user space', () => {
    expect(
      getContextSwitchTargetPath({
        currentPathname: '/c/vega/materials/poussette/log-book',
        targetContextIri: null,
      })
    ).toBe('/my/materials/poussette/log-book')
  })
})
