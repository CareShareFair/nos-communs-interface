import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { vi } from 'vitest'

import { renderWithForm } from '../../__tests__/formTestUtils'
import { MAX_VALUES_PER_AXIS } from '../useVariantAxes'
import { VariantAxesEditor } from '../VariantAxesEditor'
import { VariantAxisCard } from '../VariantAxisCard'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: { label?: string; index?: number }) =>
      opts?.label != null
        ? `${k}:${opts.label}`
        : opts?.index != null
          ? `${k}:${opts.index}`
          : k,
  }),
}))

beforeAll(() => {
  // The colour picker measures its square; jsdom has no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const color = { name: 'Couleur', values: [{ label: 'Rouge' }] }

const REMOVE_PREFIX = 'pooling.form.variants.axis.removeValue:'

/** Chip labels, read from their remove buttons' accessible names. */
const chipLabels = () =>
  within(screen.getByRole('list'))
    .queryAllByRole('button', { name: new RegExp(`^${REMOVE_PREFIX}`) })
    .map((button) =>
      button.getAttribute('aria-label')?.slice(REMOVE_PREFIX.length)
    )

/** The menu takes the focus a frame after it opens. */
const menuFocused = () =>
  waitFor(() => expect(screen.getByRole('menu')).toHaveFocus())

/**
 * Picks `item` in the open menu by keyboard (jsdom pointer events do not highlight menu
 * items): one arrow at a time until it is highlighted. Counting the arrows blindly picked
 * the wrong item on a slow CI runner, when an arrow went in before the menu was ready.
 */
async function pickFromMenu(user: UserEvent, item: HTMLElement) {
  await menuFocused()
  const menu = screen.getByRole('menu')
  const highlighted = () => menu.querySelector('[data-highlighted]')
  for (let press = 0; !item.hasAttribute('data-highlighted'); press++) {
    if (press === 8) {
      throw new Error(`"${item.textContent}" was never highlighted`)
    }
    const before = highlighted()
    await user.keyboard('{ArrowDown}')
    // An arrow the menu missed moves nothing: the next one is pressed after a moment.
    await waitFor(() => expect(highlighted()).not.toBe(before), {
      timeout: 300,
    }).catch(() => undefined)
  }
  await user.keyboard('{Enter}')
}

async function typeValue(value: string) {
  const user = userEvent.setup()
  await user.click(
    screen.getByRole('button', { name: 'pooling.form.variants.axis.addValue' })
  )
  const input = screen.getByRole('textbox', {
    name: 'pooling.form.variants.axis.valuePlaceholder',
  })
  await user.type(input, `${value}{Enter}`)
  return { user, input }
}

describe('VariantAxisCard', () => {
  it('adds a chip on Enter without submitting the form', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    renderWithForm(
      <form onSubmit={onSubmit}>
        <VariantAxisCard index={0} />
        <button type="submit">submit</button>
      </form>,
      { variantAxes: [color] }
    )

    await typeValue('Bleu')

    expect(chipLabels()).toEqual(['Rouge', 'Bleu'])
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('does not submit the form on Enter in the axis name', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    renderWithForm(
      <form onSubmit={onSubmit}>
        <VariantAxisCard index={0} />
        <button type="submit">submit</button>
      </form>,
      { variantAxes: [color] }
    )

    await user.type(
      screen.getByPlaceholderText('pooling.form.variants.axis.namePlaceholder'),
      's{Enter}'
    )

    expect(onSubmit).not.toHaveBeenCalled()
    expect(
      screen.getByPlaceholderText('pooling.form.variants.axis.namePlaceholder')
    ).toHaveValue('Couleurs')
  })

  it('flags an axis name equal to the other axis', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxesEditor />, {
      variantAxes: [color, { name: 'Taille', values: [{ label: 'M' }] }],
    })
    const [first] = screen.getAllByPlaceholderText(
      'pooling.form.variants.axis.namePlaceholder'
    )

    await user.clear(first)
    await user.type(first, 'taille')

    // Both axes carry the error: either can be renamed to fix it.
    expect(
      screen.getAllByText('pooling.form.variants.axis.duplicateName')
    ).toHaveLength(2)
    expect(first).toHaveAttribute('aria-invalid', 'true')

    await user.type(first, 's')

    expect(
      screen.queryByText('pooling.form.variants.axis.duplicateName')
    ).not.toBeInTheDocument()
  })

  it('ignores a case-insensitive duplicate', async () => {
    renderWithForm(<VariantAxisCard index={0} />, { variantAxes: [color] })

    await typeValue('rouge')

    expect(chipLabels()).toEqual(['Rouge'])
  })

  it('cancels the typed value on Escape', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxisCard index={0} />, { variantAxes: [color] })

    await user.click(
      screen.getByRole('button', {
        name: 'pooling.form.variants.axis.addValue',
      })
    )
    await user.type(
      screen.getByRole('textbox', {
        name: 'pooling.form.variants.axis.valuePlaceholder',
      }),
      'Vert{Escape}'
    )

    expect(chipLabels()).toEqual(['Rouge'])
    expect(
      screen.getByRole('button', {
        name: 'pooling.form.variants.axis.addValue',
      })
    ).toBeInTheDocument()
  })

  it('removes the value when its chip is closed', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxisCard index={0} />, {
      variantAxes: [
        { name: 'Couleur', values: [{ label: 'Rouge' }, { label: 'Bleu' }] },
      ],
    })

    await user.click(
      screen.getByRole('button', {
        name: 'pooling.form.variants.axis.removeValue:Rouge',
      })
    )

    expect(chipLabels()).toEqual(['Bleu'])
  })

  it('hides the second-axis placeholder once two axes exist', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxesEditor />, { variantAxes: [color] })

    await user.click(
      screen.getByRole('button', {
        name: 'pooling.form.variants.axis.addSecond',
      })
    )

    expect(
      screen.queryByRole('button', {
        name: 'pooling.form.variants.axis.addSecond',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getAllByPlaceholderText(
        'pooling.form.variants.axis.namePlaceholder'
      )
    ).toHaveLength(2)
  })

  it('replaces the add-value chip by a hint once the axis is full', () => {
    renderWithForm(<VariantAxisCard index={0} />, {
      variantAxes: [
        {
          name: 'Taille',
          values: Array.from({ length: MAX_VALUES_PER_AXIS }, (_, i) => ({
            label: `V${i}`,
          })),
        },
      ],
    })

    expect(
      screen.queryByRole('button', {
        name: 'pooling.form.variants.axis.addValue',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('pooling.form.variants.axis.valuesLimit')
    ).toBeInTheDocument()
  })

  it('turns the colour badges on from the axis menu', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxisCard index={0} />, {
      variantAxes: [
        { name: 'Couleur', values: [{ label: 'Rouge' }, { label: 'Bleu' }] },
      ],
    })
    const pick = (label: string) =>
      screen.queryByRole('button', {
        name: `pooling.form.variants.colors.pick:${label}`,
      })
    expect(pick('Rouge')).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'pooling.form.variants.axis.actions' })
    )
    const toggle = await screen.findByRole('menuitemcheckbox', {
      name: 'pooling.form.variants.colors.toggle',
    })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await pickFromMenu(user, toggle)

    await waitFor(() => expect(pick('Rouge')).toBeInTheDocument())
    expect(pick('Bleu')).toBeInTheDocument()
    // The value's remove button stays.
    expect(chipLabels()).toEqual(['Rouge', 'Bleu'])

    await user.click(
      screen.getByRole('button', { name: 'pooling.form.variants.axis.actions' })
    )
    expect(
      await screen.findByRole('menuitemcheckbox', {
        name: 'pooling.form.variants.colors.toggle',
      })
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('deletes the axis from its menu', async () => {
    const user = userEvent.setup()
    renderWithForm(<VariantAxesEditor />, {
      variantAxes: [color, { name: 'Taille', values: [{ label: 'M' }] }],
    })
    const [, second] = screen.getAllByRole('button', {
      name: 'pooling.form.variants.axis.actions',
    })

    await user.click(second)
    const remove = await screen.findByRole('menuitem', {
      name: 'pooling.form.variants.axis.remove',
    })
    await pickFromMenu(user, remove)

    await waitFor(() =>
      expect(
        screen.getAllByPlaceholderText(
          'pooling.form.variants.axis.namePlaceholder'
        )
      ).toHaveLength(1)
    )
  })
})
