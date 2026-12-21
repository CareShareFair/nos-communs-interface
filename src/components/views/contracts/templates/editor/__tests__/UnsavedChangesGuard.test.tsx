import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { UnsavedChangesGuard } from '../UnsavedChangesGuard'

const renderWithLinks = (dirty: boolean, onLeaveRequest = vi.fn()) => {
  render(
    <>
      <UnsavedChangesGuard dirty={dirty} onLeaveRequest={onLeaveRequest} />
      <nav>
        <a href="/n/vega/settings/webhooks">
          <span>Webhooks</span>
        </a>
        <a href="https://communo.app/aide">Aide</a>
        <a href="/n/vega/settings" target="_blank" rel="noreferrer">
          Nouvel onglet
        </a>
      </nav>
    </>
  )
  return onLeaveRequest
}

describe('UnsavedChangesGuard', () => {
  it('asks before following an in-app link away from an unsaved draft', () => {
    const onLeaveRequest = renderWithLinks(true)
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    screen.getByText('Webhooks').dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(onLeaveRequest).toHaveBeenCalledWith('/n/vega/settings/webhooks')
  })

  it('lets links through when nothing is unsaved', () => {
    const onLeaveRequest = renderWithLinks(false)
    fireEvent.click(screen.getByText('Webhooks'))
    expect(onLeaveRequest).not.toHaveBeenCalled()
  })

  it('leaves external links and new tabs alone, the draft stays open', () => {
    const onLeaveRequest = renderWithLinks(true)
    fireEvent.click(screen.getByText('Aide'))
    fireEvent.click(screen.getByText('Nouvel onglet'))
    expect(onLeaveRequest).not.toHaveBeenCalled()
  })
})
