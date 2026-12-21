import {
  Box,
  Flex,
  Group,
  Heading,
  HStack,
  Icon,
  List,
  RadioCard,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import type { ComponentType, KeyboardEvent, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBoxes,
  LuCheck,
  LuLayers,
  LuLink2,
  LuPackagePlus,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import {
  optionKindCardBodyKey,
  optionKindWizardTitleKey,
} from '../lib/materialOptionsUtils'
import type { DraftOptionKind } from '../model/materialOptionsModel'

type Props = {
  onWizardPickKeyDown: (e: KeyboardEvent) => void
  pickedKindForCreate: DraftOptionKind | null
  onPickedKindChange: (k: DraftOptionKind) => void
  kindPickerFirstRadioRef: RefObject<HTMLInputElement | null>
  onGoNext: () => void
  wizardDetailKind: DraftOptionKind
  WizardDetailIco: ComponentType<{ size?: number; strokeWidth?: number }>
  wizardDetailPoints: string[]
}

export const MaterialOptionKindWizardStep = ({
  onWizardPickKeyDown,
  pickedKindForCreate,
  onPickedKindChange,
  kindPickerFirstRadioRef,
  onGoNext,
  wizardDetailKind,
  WizardDetailIco,
  wizardDetailPoints,
}: Props) => {
  const { t } = useTranslation()
  return (
    <Flex
      direction={{ base: 'column', md: 'row' }}
      gap={{ base: 6, md: 8 }}
      align="stretch"
      onKeyDown={onWizardPickKeyDown}
    >
      <Stack
        gap={{ base: 5, md: 6 }}
        flex="1"
        minW={0}
        minH={{
          base: 'min(40vh, 18rem)',
          md: 'min(52vh, 22rem)',
        }}
        align="stretch"
        justify="flex-end"
      >
        <HStack gap={3} align="flex-start">
          <Icon size="lg" color="brand.fg" flexShrink={0} aria-hidden>
            <LuPackagePlus />
          </Icon>
          <Stack gap={1.5} align="start">
            <Heading
              as="h2"
              size="lg"
              fontWeight="semibold"
              lineHeight="shorter"
            >
              {t('pooling.form.addons.wizard.createStepTitle')}
            </Heading>
            <Text color="fg.muted" fontSize="sm" lineHeight="short">
              {t('pooling.form.addons.wizard.createStepSubtitle')}
            </Text>
          </Stack>
        </HStack>
        <RadioCard.Root
          value={pickedKindForCreate ?? 'basic'}
          onValueChange={(e) => {
            const v = e.value
            if (v === 'basic' || v === 'consumable' || v === 'accessory') {
              onPickedKindChange(v)
            }
          }}
          colorPalette="brand"
          size="md"
          width="full"
        >
          <Group attached orientation="vertical" width="full">
            {(
              [
                ['basic', LuLayers, 'basicCardTitle'],
                ['consumable', LuBoxes, 'consumableCardTitle'],
                ['accessory', LuLink2, 'accessoryCardTitle'],
              ] as const
            ).map(([val, Ico, titleKey]) => (
              <RadioCard.Item key={val} value={val} width="full">
                <RadioCard.ItemHiddenInput
                  ref={val === 'basic' ? kindPickerFirstRadioRef : undefined}
                />
                <RadioCard.ItemControl px={3} py={2.5} minH="3.25rem" gap={0}>
                  <HStack gap={3} flex="1" align="center" minW={0}>
                    <Flex
                      align="center"
                      justify="center"
                      w="10"
                      h="10"
                      flexShrink={0}
                      rounded="l2"
                      bg="colorPalette.subtle"
                      color="colorPalette.fg"
                    >
                      <Ico size={20} strokeWidth={2} aria-hidden />
                    </Flex>
                    <RadioCard.ItemContent flex="1" minW={0}>
                      <RadioCard.ItemText fontWeight="semibold" fontSize="sm">
                        {t(`pooling.form.addons.wizard.${titleKey}`)}
                      </RadioCard.ItemText>
                    </RadioCard.ItemContent>
                  </HStack>
                  <RadioCard.ItemIndicator />
                </RadioCard.ItemControl>
              </RadioCard.Item>
            ))}
          </Group>
        </RadioCard.Root>
        <Button w="full" onClick={onGoNext}>
          {t('pooling.form.addons.wizard.next')}
        </Button>
      </Stack>
      <Box
        flex="1"
        minW={0}
        minH={{ base: 'min(40vh, 18rem)', md: 'min(52vh, 22rem)' }}
        rounded="2xl"
        overflow="hidden"
        boxShadow="lg"
        display="flex"
        flexDirection="column"
      >
        <Stack
          flex="1"
          gap={4}
          p={{ base: 5, md: 6 }}
          minH={0}
          overflowY="auto"
          bgGradient="to-br"
          gradientFrom="blue.400"
          gradientTo="purple.500"
          color="white"
        >
          <VStack gap={3} align="center" textAlign="center" w="full">
            <Icon size="2xl" color="brand.fg" aria-hidden>
              <WizardDetailIco size={36} strokeWidth={2} />
            </Icon>
            <Heading
              as="h3"
              size="md"
              fontWeight="bold"
              lineHeight="snug"
              color="white"
              textShadow="0 1px 2px rgba(0,0,0,0.25)"
            >
              {t(optionKindWizardTitleKey(wizardDetailKind))}
            </Heading>
          </VStack>
          <Text
            fontSize="sm"
            fontWeight="medium"
            lineHeight="1.65"
            color="whiteAlpha.950"
            textShadow="0 1px 1px rgba(0,0,0,0.2)"
          >
            {t(optionKindCardBodyKey(wizardDetailKind))}
          </Text>
          <List.Root variant="plain" gap="2" flex="1" pb={0}>
            {wizardDetailPoints.map((line, idx) => (
              <List.Item
                key={idx}
                display="flex"
                alignItems="flex-start"
                gap={2}
              >
                <List.Indicator asChild colorPalette="brand">
                  <LuCheck size={17} strokeWidth={2.5} />
                </List.Indicator>
                <Text
                  as="span"
                  fontSize="sm"
                  lineHeight="1.6"
                  color="whiteAlpha.950"
                >
                  {line}
                </Text>
              </List.Item>
            ))}
          </List.Root>
        </Stack>
      </Box>
    </Flex>
  )
}
