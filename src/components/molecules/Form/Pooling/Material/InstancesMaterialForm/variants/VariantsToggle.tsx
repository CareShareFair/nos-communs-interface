import { Box, Span, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Switch } from '@/components/ui/switch'

import { useVariantAxes } from './useVariantAxes'

const NO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/** Turns variants on (one empty axis) or off (asks before losing data). */
export function VariantsToggle() {
  const { t } = useTranslation()
  const { enabled, enable, disable, hasData } = useVariantAxes()
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <Box>
      <Switch
        checked={enabled}
        onCheckedChange={({ checked }) => {
          if (checked) enable()
          else if (hasData()) setConfirmOpen(true)
          else disable()
        }}
        colorPalette="brand"
        size="sm"
      >
        {t('pooling.form.variants.toggle.label')}
      </Switch>
      <Text mt={1} fontSize="xs" color="fg.muted" ml="36px">
        <Trans
          i18nKey="pooling.form.variants.toggle.hint"
          components={{ strong: <Span fontWeight="semibold" color="fg" /> }}
        />
      </Text>

      <ConfirmDialog
        open={confirmOpen}
        setOpen={setConfirmOpen}
        title={t('pooling.form.variants.disable.title')}
        description={t('pooling.form.variants.disable.body')}
        confirmLabelKey="pooling.form.variants.disable.confirm"
        isActive={false}
        progress={NO_PROGRESS}
        onConfirm={() => {
          disable()
          setConfirmOpen(false)
        }}
      />
    </Box>
  )
}
