import { HStack, SegmentGroup, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCalendarRange, LuClock } from 'react-icons/lu'

interface SelectionModeSwitchProps {
  value: 'single' | 'range'
  onChange: (mode: 'single' | 'range') => void
}

const INDICATOR_STYLES = {
  '--segment-indicator-bg': 'var(--chakra-colors-yellow-400)',
  '--segment-indicator-text': 'black',
} as React.CSSProperties

const ITEM_CSS = {
  '&[data-state="checked"]': {
    color: 'var(--segment-indicator-text) !important',
  },
}

export const SelectionModeSwitch = ({
  value,
  onChange,
}: SelectionModeSwitchProps) => {
  const { t } = useTranslation()

  return (
    <SegmentGroup.Root
      value={value}
      onValueChange={(details) => onChange(details.value as 'single' | 'range')}
      width="full"
      bg="bg.subtle"
      p="1"
      borderRadius="l2"
      style={INDICATOR_STYLES}
    >
      <SegmentGroup.Indicator borderRadius="l2" shadow="sm" />

      <SegmentGroup.Item
        value="single"
        flex="1"
        zIndex="1"
        px="4"
        py="1"
        css={ITEM_CSS}
      >
        <SegmentGroup.ItemText
          fontWeight="medium"
          textAlign="center"
          width="full"
          color="inherit"
        >
          <HStack gap={2} justify="center" width="full" color="inherit">
            <LuClock />
            <Text color="inherit">
              {t('pooling.booking.selectionMode.single')}
            </Text>
          </HStack>
        </SegmentGroup.ItemText>
        <SegmentGroup.ItemHiddenInput />
      </SegmentGroup.Item>

      <SegmentGroup.Item
        value="range"
        flex="1"
        zIndex="1"
        px="4"
        py="1"
        css={ITEM_CSS}
      >
        <SegmentGroup.ItemText
          fontWeight="medium"
          textAlign="center"
          width="full"
          color="inherit"
        >
          <HStack gap={2} justify="center" width="full" color="inherit">
            <LuCalendarRange />
            <Text color="inherit">
              {t('pooling.booking.selectionMode.range')}
            </Text>
          </HStack>
        </SegmentGroup.ItemText>
        <SegmentGroup.ItemHiddenInput />
      </SegmentGroup.Item>
    </SegmentGroup.Root>
  )
}
