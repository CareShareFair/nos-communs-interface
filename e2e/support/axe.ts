import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

/** The impacts that fail a page: WCAG AA barriers, not best-practice hints. */
const BLOCKING_IMPACTS = new Set(['critical', 'serious'])

/** WCAG 2.x levels A and AA, the bar of the app (front/CLAUDE.md, a11y initiative). */
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Never ours to fix: the Next.js dev overlay (absent from builds) and the toasts' container,
 * whose transient messages are audited where they are raised.
 */
const ALWAYS_EXCLUDED = ['nextjs-portal', '.Toastify']

type AuditOptions = {
  /** Names the screen in the failure message and in the report attachment. */
  screen: string
  /** CSS selectors of the parts to audit (default: the whole page). */
  include?: string[]
  /** CSS selectors left out on top of `ALWAYS_EXCLUDED`. */
  exclude?: string[]
}

/**
 * Runs axe-core on the page as it stands and fails on any critical or serious violation of
 * WCAG A/AA, listing each rule with the first nodes it found. The full list (minor ones too)
 * is attached to the test report, to follow the rest without blocking on it.
 */
export async function expectNoBlockingA11yViolations(
  page: Page,
  { screen, include = [], exclude = [] }: AuditOptions
): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_AA_TAGS)
  for (const selector of include) {
    builder = builder.include(selector)
  }
  for (const selector of [...ALWAYS_EXCLUDED, ...exclude]) {
    builder = builder.exclude(selector)
  }
  // A colour caught mid-transition (a pressed toggle turning dark) is no contrast to judge:
  // let the finite animations end — loops (skeletons, spinners) never do.
  await page
    .waitForFunction(
      () =>
        document
          .getAnimations()
          .every(
            (animation) =>
              animation.playState !== 'running' ||
              animation.effect?.getTiming().iterations === Infinity
          ),
      undefined,
      { timeout: 5_000 }
    )
    .catch(() => undefined)
  const { violations } = await builder.analyze()

  await test.info().attach(`axe-${screen}`, {
    body: JSON.stringify(violations, null, 2),
    contentType: 'application/json',
  })
  const blocking = violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ''))
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help} — ${violation.nodes
          .slice(0, 5)
          .map(
            (node) =>
              // The markup tells the element; the summary, what to change (a ratio, a role).
              `${node.html.slice(0, 160)} → ${(node.failureSummary ?? '')
                .split('\n')
                .slice(1)
                .join(' ')
                .trim()
                .slice(0, 200)}`
          )
          .join(' | ')}`
    )
  expect(blocking, `Accessibility violations on ${screen}`).toEqual([])
}
