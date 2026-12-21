import { describe, expect, it, vi } from 'vitest'

import { CommandRegistry } from '../commandRegistry'
import type { Command } from '../types'

const command = (id: string, extra: Partial<Command> = {}): Command => ({
  id,
  title: id,
  group: 'list',
  scope: 'list',
  run: vi.fn(),
  ...extra,
})

describe('CommandRegistry', () => {
  it('removes only the commands of the registration it hands back', () => {
    const registry = new CommandRegistry()
    const removeA = registry.register([command('a'), command('b')])
    registry.register([command('c')])

    removeA()
    expect(registry.getSnapshot().map(({ id }) => id)).toEqual(['c'])
    // Removing twice changes nothing.
    removeA()
    expect(registry.getSnapshot()).toHaveLength(1)
  })

  it('gives an id to its latest registration, and back to the older one once it leaves', () => {
    const registry = new CommandRegistry()
    const older = command('list.export', { title: 'older' })
    const newer = command('list.export', { title: 'newer' })
    registry.register([older])
    const removeNewer = registry.register([newer])

    expect(registry.getSnapshot()).toEqual([newer])
    removeNewer()
    expect(registry.getSnapshot()).toEqual([older])
  })

  it('keeps only the commands whose `when` holds in `getActive`', () => {
    const registry = new CommandRegistry()
    let enabled = false
    registry.register([
      command('always'),
      command('sometimes', { when: () => enabled }),
      command('broken', {
        when: () => {
          throw new Error('stale')
        },
      }),
    ])

    expect(registry.getActive().map(({ id }) => id)).toEqual(['always'])
    enabled = true
    expect(registry.getActive().map(({ id }) => id)).toEqual([
      'always',
      'sometimes',
    ])
  })

  it('never keeps a hotkey or a letter on a dangerous command', () => {
    const registry = new CommandRegistry()
    registry.register([
      command('users.disable', { danger: true, hotkey: 'd', leaderKey: 'd' }),
    ])

    const [stored] = registry.getSnapshot()
    expect(stored.hotkey).toBeUndefined()
    expect(stored.leaderKey).toBeUndefined()
  })

  it('returns a stable snapshot and notifies on change', () => {
    const registry = new CommandRegistry()
    const listener = vi.fn()
    registry.subscribe(listener)
    const first = registry.getSnapshot()
    expect(registry.getSnapshot()).toBe(first)

    const remove = registry.register([command('a')])
    expect(listener).toHaveBeenCalledTimes(1)
    expect(registry.getSnapshot()).not.toBe(first)
    remove()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
