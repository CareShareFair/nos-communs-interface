import { Box, List, Stack, Text, VisuallyHidden } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Switch } from '@/components/ui/switch'
import { Link } from '@/routing'

import { materialLink, type MaterialLinkCriteria } from '../materialLink'
import { rememberSearchReturn } from '../preview/searchReturn'
import { CombinationRecap } from './CombinationRecap'
import { OwnerAvatar } from './OwnerAvatar'
import { StockAlternativeNote } from './StockAlternativeNote'
import type { StockCombination } from './stockCombination'
import { noOwners, type OwnerOf } from './stockOwners'
import { lineDetails, lineSubtotal, STOCK_KEY } from './stockText'

type Props = {
  /** The combination as the API gave it: every line is listed, left out or not. */
  combination: StockCombination
  /** The same without the lines left out (`withoutLines`): what the recap counts. */
  effective: StockCombination
  /** Materials left out of the booking. */
  excluded: ReadonlySet<string>
  /** Null when the lines cannot be booked here (the need is not covered): no switch then. */
  onToggle: ((materialId: string, included: boolean) => void) | null
  ownerOf?: OwnerOf
  /** The search's dates: each line links to its material page with them and its quantity. */
  linkCriteria: MaterialLinkCriteria
}

/**
 * The lines of a combination (an ordered list): who lends it, as a logo or avatar with the
 * units taken over it, the material — a link to its page, period step open with the dates and
 * that quantity — distance and availability, the line's daily subtotal, and "Include", a switch
 * that leaves the line out of the booking (COM-279); the last line kept cannot be left out.
 * The lines come in the order of the loop, numbered. Then the recap of the lines kept, and the
 * single pickup the combination beats, if any, linked to its page.
 */
export const CombinationLines = ({
  combination,
  effective,
  excluded,
  onToggle,
  ownerOf = noOwners,
  linkCriteria,
}: Props) => {
  const { t, i18n } = useTranslation()
  const locale = i18n?.language ?? 'fr'
  const dated = combination.computedOn.from !== null
  const lastKept = effective.lines.length === 1
  // The lines come in the order of the loop: numbered when there is one to follow.
  const numbered = combination.tourKm !== null && combination.lines.length > 1
  const { alternative } = combination

  return (
    <Stack gap={4}>
      <List.Root
        as="ol"
        listStyleType="none"
        gap={2}
        aria-label={t(`${STOCK_KEY}.dialog.lines`)}
      >
        {combination.lines.map((line, index) => {
          const included = !excluded.has(line.materialId)
          const owner = ownerOf(line)
          const ownerLabel = t(`${STOCK_KEY}.banner.chainItem`, {
            name: owner.label,
            count: line.take,
          })
          const locked = included && lastKept

          return (
            <List.Item
              key={line.materialId}
              display="flex"
              alignItems="center"
              gap={3}
              px={4}
              py={3}
              rounded="xl"
              borderWidth="2px"
              borderColor={included ? 'border' : 'border.muted'}
              bg={included ? 'bg.panel' : 'bg.muted'}
              data-included={included}
            >
              {numbered && (
                <Text
                  as="span"
                  aria-hidden
                  data-testid="stock-line-step"
                  flexShrink={0}
                  minW="6"
                  h="6"
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  rounded="full"
                  bg="fg"
                  color="bg"
                  textStyle="xs"
                  fontWeight="bold"
                >
                  {index + 1}
                </Text>
              )}
              <OwnerAvatar
                owner={owner}
                count={line.take}
                ring={included ? 'bg.panel' : 'bg.muted'}
                muted={!included}
                title={ownerLabel}
              />
              <Stack
                gap={0}
                flex="1"
                minW={0}
                opacity={included ? 1 : 0.6}
                transition="opacity 0.15s"
              >
                <Text fontWeight="bold" textStyle="sm" lineClamp={2}>
                  <Link
                    to={materialLink(line.slug, linkCriteria, {
                      book: true,
                      quantity: line.take,
                    })}
                    onClick={(event) => rememberSearchReturn(line.slug, event)}
                    style={{
                      textDecoration: 'underline',
                      textUnderlineOffset: 3,
                    }}
                  >
                    <Box as="span" srOnly>
                      {t(`${STOCK_KEY}.line.take`, { count: line.take })}{' '}
                    </Box>
                    {line.name}
                  </Link>
                </Text>
                <Text textStyle="xs" color="fg.muted">
                  {lineDetails(line, { t, locale, dated })}
                </Text>
              </Stack>
              <Stack flexShrink={0} align="flex-end" gap={1.5} textAlign="end">
                <Text
                  textStyle="sm"
                  fontWeight="bold"
                  color={line.isFree && included ? 'brand.fg' : 'fg'}
                  opacity={included ? 1 : 0.6}
                >
                  {lineSubtotal(line, { t, locale })}
                </Text>
                {onToggle && (
                  <Switch
                    size="sm"
                    colorPalette="brand"
                    checked={included}
                    disabled={locked}
                    // A checkbox by Chakra; said as the switch it looks like.
                    inputProps={{ role: 'switch' }}
                    onCheckedChange={({ checked }) =>
                      onToggle(line.materialId, checked)
                    }
                  >
                    <VisuallyHidden>
                      {t(`${STOCK_KEY}.dialog.includeName`, {
                        name: line.name,
                      })}
                      {locked && ` ${t(`${STOCK_KEY}.dialog.includeLast`)}`}
                    </VisuallyHidden>
                    <Box
                      as="span"
                      aria-hidden
                      display={{ base: 'none', md: 'inline' }}
                      textStyle="xs"
                      fontWeight="semibold"
                    >
                      {t(`${STOCK_KEY}.dialog.include`)}
                    </Box>
                  </Switch>
                )}
              </Stack>
            </List.Item>
          )
        })}
      </List.Root>

      {combination.lines.length > 0 && (
        <CombinationRecap combination={combination} effective={effective} />
      )}
      {alternative && combination.covered && (
        <StockAlternativeNote
          alternative={alternative}
          renderName={(name) => (
            <Link
              to={materialLink(alternative.slug, linkCriteria, {
                book: true,
                quantity: alternative.take,
              })}
              onClick={(event) => rememberSearchReturn(alternative.slug, event)}
              style={{
                color: 'var(--chakra-colors-fg)',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: 3,
              }}
            >
              {name}
            </Link>
          )}
        />
      )}
    </Stack>
  )
}
