'use client'

import {
  Box,
  Button,
  Collapsible,
  Flex,
  HStack,
  Input,
  Menu,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react'
import {
  endOfDay,
  format,
  isBefore,
  isValid,
  parse,
  startOfDay,
} from 'date-fns'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuChevronDown, LuX } from 'react-icons/lu'

import { PeriodOption, usePeriodFilter } from '@/contexts/PeriodFilterContext'

export const PeriodFilterSelector = () => {
  const { t } = useTranslation()
  const {
    selectedPeriod,
    setSelectedPeriod,
    getCurrentPeriodRange,
    periodOptions,
    customPeriod,
    setCustomPeriod,
  } = usePeriodFilter()

  const [showCustomPicker, setShowCustomPicker] = useState(false)
  const [tempStartDate, setTempStartDate] = useState(
    customPeriod.start ? format(customPeriod.start, 'yyyy-MM-dd') : ''
  )
  const [tempEndDate, setTempEndDate] = useState(
    customPeriod.end ? format(customPeriod.end, 'yyyy-MM-dd') : ''
  )

  const currentRange = getCurrentPeriodRange()

  const handlePeriodChange = (period: PeriodOption) => {
    setSelectedPeriod(period)
    if (period === 'custom') {
      setShowCustomPicker(true)
      setTempStartDate(format(currentRange.start, 'yyyy-MM-dd'))
      setTempEndDate(format(currentRange.end, 'yyyy-MM-dd'))
    } else {
      setShowCustomPicker(false)
    }
  }

  const handleCurrentRangeClick = () => {
    setShowCustomPicker(!showCustomPicker)
    if (!showCustomPicker) {
      setSelectedPeriod('custom')
      setTempStartDate(format(currentRange.start, 'yyyy-MM-dd'))
      setTempEndDate(format(currentRange.end, 'yyyy-MM-dd'))
    }
  }

  const handleDateChange = (field: 'start' | 'end', value: string) => {
    if (field === 'start') {
      setTempStartDate(value)
    } else {
      setTempEndDate(value)
    }

    if (selectedPeriod !== 'custom') {
      setSelectedPeriod('custom')
    }
  }

  const handleCustomPeriodApply = () => {
    if (tempStartDate && tempEndDate) {
      // Parse 'yyyy-MM-dd' in LOCAL time. `new Date('yyyy-MM-dd')` would parse
      // as UTC midnight and shift the day back in negative-offset timezones.
      const start = startOfDay(parse(tempStartDate, 'yyyy-MM-dd', new Date()))
      const end = endOfDay(parse(tempEndDate, 'yyyy-MM-dd', new Date()))

      if (isValid(start) && isValid(end) && isBefore(start, end)) {
        setCustomPeriod(start, end)
        setShowCustomPicker(false)
      }
    }
  }

  const handleCustomPeriodClear = () => {
    setCustomPeriod(null, null)
    setTempStartDate('')
    setTempEndDate('')
    setShowCustomPicker(false)
    setSelectedPeriod('last30days')
  }

  const handleCustomPeriodCancel = () => {
    setTempStartDate(
      customPeriod.start ? format(customPeriod.start, 'yyyy-MM-dd') : ''
    )
    setTempEndDate(
      customPeriod.end ? format(customPeriod.end, 'yyyy-MM-dd') : ''
    )
    setShowCustomPicker(false)
  }

  return (
    <VStack gap="3" alignItems="flex-end" w="full">
      <HStack
        gap="3"
        alignItems="center"
        flexWrap="wrap"
        justifyContent="flex-end"
      >
        <HStack gap="2" alignItems="center" flexShrink={0}>
          <LuCalendar size={16} />
          <Text fontSize="sm" fontWeight="medium" whiteSpace="nowrap">
            {t('admin:dashboard.periodFilter.title')}
          </Text>
        </HStack>

        <Menu.Root>
          <Menu.Trigger asChild>
            <HStack
              gap="2"
              px="3"
              py="2"
              fontSize="sm"
              border="1px solid"
              borderColor="border"
              borderRadius="md"
              bg="bg"
              cursor="pointer"
              transition="all 0.2s"
              _hover={{
                borderColor: 'border.emphasized',
              }}
              minW="fit-content"
            >
              <Text>
                {t(
                  `admin:dashboard.periodFilter.periods.${currentRange.label}`
                )}
              </Text>
              <LuChevronDown size={14} />
            </HStack>
          </Menu.Trigger>

          <Portal>
            <Menu.Positioner>
              <Menu.Content minW="200px">
                {periodOptions.map((option) => (
                  <Menu.Item
                    key={option.value}
                    value={option.value}
                    onSelect={() => handlePeriodChange(option.value)}
                    bg={
                      selectedPeriod === option.value
                        ? 'blue.subtle'
                        : 'transparent'
                    }
                    color={
                      selectedPeriod === option.value ? 'blue.fg' : 'inherit'
                    }
                    _hover={{
                      bg:
                        selectedPeriod === option.value
                          ? 'blue.muted'
                          : 'gray.subtle',
                    }}
                  >
                    {t(`admin:dashboard.periodFilter.periods.${option.label}`)}
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>

        <Text
          fontSize="xs"
          color="fg.muted"
          whiteSpace="nowrap"
          cursor="pointer"
          textDecoration="dotted underline"
          _hover={{
            color: 'fg.emphasized',
          }}
          onClick={handleCurrentRangeClick}
        >
          ({format(currentRange.start, 'dd/MM')} -{' '}
          {format(currentRange.end, 'dd/MM')})
        </Text>
      </HStack>

      <Collapsible.Root
        open={showCustomPicker}
        onOpenChange={(details) => setShowCustomPicker(details.open)}
      >
        <Collapsible.Content>
          <Box
            p="4"
            border="1px solid"
            borderColor="border"
            borderRadius="md"
            bg="bg"
            minW="400px"
          >
            <VStack gap="4" alignItems="stretch">
              <Text fontSize="sm" fontWeight="medium">
                {t('admin:dashboard.periodFilter.customPeriod.title')}
              </Text>

              <HStack gap="3" alignItems="center">
                <VStack gap="1" alignItems="flex-start" flex="1">
                  <Text fontSize="xs" color="fg.muted">
                    {t('admin:dashboard.periodFilter.customPeriod.startDate')}
                  </Text>
                  <Input
                    type="date"
                    value={tempStartDate}
                    onChange={(e) => handleDateChange('start', e.target.value)}
                    size="sm"
                  />
                </VStack>

                <VStack gap="1" alignItems="flex-start" flex="1">
                  <Text fontSize="xs" color="fg.muted">
                    {t('admin:dashboard.periodFilter.customPeriod.endDate')}
                  </Text>
                  <Input
                    type="date"
                    value={tempEndDate}
                    onChange={(e) => handleDateChange('end', e.target.value)}
                    size="sm"
                  />
                </VStack>
              </HStack>

              <Flex gap="2" justifyContent="flex-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCustomPeriodCancel}
                >
                  {t('admin:actions.cancel')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCustomPeriodClear}
                  colorPalette="red"
                >
                  <LuX size={14} />
                  {t('admin:dashboard.periodFilter.customPeriod.clear')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleCustomPeriodApply}
                  colorPalette="brand"
                >
                  {t('admin:dashboard.periodFilter.customPeriod.apply')}
                </Button>
              </Flex>
            </VStack>
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </VStack>
  )
}
