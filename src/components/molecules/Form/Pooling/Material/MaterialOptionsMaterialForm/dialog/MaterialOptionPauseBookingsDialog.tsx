import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { format, parseISO } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'

export type PauseBookingRow = {
  id: string
  slug: string
  status: string
  startDate: string
  endDate: string
  applicantLabel: string
  materialName: string
}

type Choice = 'keep' | 'remove'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: PauseBookingRow[]
  choiceByBookingId: Record<string, Choice>
  onChoiceChange: (bookingId: string, choice: Choice) => void
  onConfirm: () => void
  confirming: boolean
}

export function MaterialOptionPauseBookingsDialog({
  open,
  onOpenChange,
  rows,
  choiceByBookingId,
  onChoiceChange,
  onConfirm,
  confirming,
}: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language?.startsWith('fr') ? fr : enUS

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={(e) => onOpenChange(e.open)}
      placement="center"
    >
      <DialogContent maxW="min(96vw, 32rem)">
        <DialogCloseTrigger />
        <DialogHeader>
          <DialogTitle>
            {t('pooling.form.addons.pauseDialog.title')}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Text fontSize="sm" color="fg.muted" mb={4}>
            {t('pooling.form.addons.pauseDialog.description')}
          </Text>
          <VStack align="stretch" gap={3}>
            {rows.map((r) => (
              <PauseBookingRowCard
                key={r.id}
                row={r}
                choice={choiceByBookingId[r.id] ?? 'keep'}
                onChoiceChange={onChoiceChange}
                locale={locale}
                t={t}
              />
            ))}
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            {t('pooling.form.addons.pauseDialog.cancel')}
          </Button>
          <Button loading={confirming} onClick={onConfirm}>
            {t('pooling.form.addons.pauseDialog.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}

function PauseBookingRowCard({
  row,
  choice,
  onChoiceChange,
  locale,
  t,
}: {
  row: PauseBookingRow
  choice: Choice
  onChoiceChange: (bookingId: string, choice: Choice) => void
  locale: typeof fr
  t: TFunction
}) {
  const start = safeFormat(row.startDate, locale)
  const end = safeFormat(row.endDate, locale)

  return (
    <Box
      rounded="md"
      borderWidth="1px"
      borderColor="border.subtle"
      p={3}
      bg="bg.subtle"
    >
      <Text fontSize="sm" fontWeight="medium" lineClamp={2} mb={1}>
        {row.materialName} — {row.applicantLabel}
      </Text>
      <Text fontSize="xs" color="fg.muted" mb={3}>
        {t('pooling.form.addons.pauseDialog.bookingPeriod', {
          start,
          end,
        })}{' '}
        · {row.status}
      </Text>
      <HStack gap={2} flexWrap="wrap">
        <Button
          size="sm"
          variant={choice === 'keep' ? 'solid' : 'outline'}
          onClick={() => onChoiceChange(row.id, 'keep')}
        >
          {t('pooling.form.addons.pauseDialog.keep')}
        </Button>
        <Button
          size="sm"
          variant={choice === 'remove' ? 'solid' : 'outline'}
          colorPalette={choice === 'remove' ? 'red' : undefined}
          onClick={() => onChoiceChange(row.id, 'remove')}
        >
          {t('pooling.form.addons.pauseDialog.remove')}
        </Button>
      </HStack>
    </Box>
  )
}

function safeFormat(iso: string, locale: typeof fr): string {
  try {
    return format(parseISO(iso), 'P', { locale })
  } catch {
    return iso
  }
}
