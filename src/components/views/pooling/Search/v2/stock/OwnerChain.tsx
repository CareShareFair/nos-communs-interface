import { Box, Flex, Text, VisuallyHidden } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { OwnerAvatar } from './OwnerAvatar'
import type { StockLine } from './stockCombination'
import type { OwnerOf } from './stockOwners'
import { STOCK_KEY, type StockChainText } from './stockText'

type Props = {
  lines: StockLine[]
  ownerOf: OwnerOf
  chain: StockChainText
  /** The background of the banner: the rings of the avatars are cut from it. */
  ring: string
}

/**
 * The lines to combine, as a row of avatars with the units taken over each, "+" between them,
 * then what they add up to: "→ 40 units · 3 pickups · free" (COM-279). The row wraps on a
 * narrow screen. A list for assistive technologies: each item names its lender and its count,
 * which the picture and its counter only show.
 */
export const OwnerChain = ({ lines, ownerOf, chain, ring }: Props) => {
  const { t } = useTranslation()

  return (
    <Flex
      align="center"
      wrap="wrap"
      rowGap={2}
      columnGap={2}
      data-testid="stock-chain"
    >
      {chain.prefix && (
        <Text as="span" textStyle="sm">
          {chain.prefix}
        </Text>
      )}
      <Flex
        as="ul"
        role="list"
        align="center"
        wrap="wrap"
        rowGap={2}
        columnGap={1.5}
        listStyleType="none"
        m={0}
        p={0}
        // Room for the counters, which stand out of the avatars.
        pt={1.5}
        pe={1.5}
        aria-label={t(`${STOCK_KEY}.banner.chainLabel`)}
      >
        {lines.map((line, index) => {
          const owner = ownerOf(line)
          const label = t(`${STOCK_KEY}.banner.chainItem`, {
            name: owner.label,
            count: line.take,
          })

          return (
            <Flex as="li" key={line.materialId} align="center" gap={1.5}>
              {index > 0 && (
                <Text
                  as="span"
                  aria-hidden
                  fontWeight="bold"
                  color="fg.muted"
                  lineHeight="1"
                >
                  +
                </Text>
              )}
              <OwnerAvatar
                owner={owner}
                count={line.take}
                ring={ring}
                title={label}
              />
              <VisuallyHidden>{label}</VisuallyHidden>
            </Flex>
          )
        })}
      </Flex>
      <Text as="span" textStyle="sm" fontWeight="semibold">
        <Box as="span" aria-hidden>
          {'→ '}
        </Box>
        {chain.summary}
      </Text>
    </Flex>
  )
}
