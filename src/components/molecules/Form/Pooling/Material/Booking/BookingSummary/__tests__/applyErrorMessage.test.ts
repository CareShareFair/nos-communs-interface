import { CombinedGraphQLErrors } from '@apollo/client/errors'
import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import { getApplyErrorMessage } from '../applyErrorMessage'

const t = ((key: string) => `t:${key}`) as unknown as TFunction

const apolloError = (message: string) =>
  new CombinedGraphQLErrors({ errors: [{ message }] })

describe('getApplyErrorMessage', () => {
  it('translates the insurance code of an Apollo 4 error', () => {
    expect(
      getApplyErrorMessage(apolloError('BOOKING_REQUIRES_VALID_INSURANCE'), t)
    ).toBe('t:pooling.booking.insuranceRequired.description')
  })

  it('translates the price code of an Apollo 4 error', () => {
    expect(
      getApplyErrorMessage(apolloError('BOOKING_PRICE_ABOVE_ESTIMATE'), t)
    ).toBe('t:pooling.show.booking.summary.owner.price.tooHigh')
  })

  it('keeps a message the API already wrote as a sentence', () => {
    expect(
      getApplyErrorMessage(apolloError('Plus de place ce jour-là.'), t)
    ).toBe('Plus de place ce jour-là.')
  })

  it('still reads the Apollo 3 shape', () => {
    expect(
      getApplyErrorMessage(
        {
          graphQLErrors: [{ message: 'BOOKING_REQUIRES_VALID_INSURANCE' }],
          message: 'x',
        },
        t
      )
    ).toBe('t:pooling.booking.insuranceRequired.description')
  })

  it('translates the code carried by a plain error', () => {
    expect(
      getApplyErrorMessage(new Error('BOOKING_REQUIRES_VALID_INSURANCE'), t)
    ).toBe('t:pooling.booking.insuranceRequired.description')
  })

  it('falls back on a generic message', () => {
    expect(getApplyErrorMessage(null, t)).toBe(
      't:pooling.booking.create.notEnoughInstances'
    )
  })
})
