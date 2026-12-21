import { useMutation } from '@apollo/client/react'
import {
  Box,
  Field,
  HStack,
  Switch,
  Text,
  visuallyHiddenStyle,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClipboardList } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogActionTrigger,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import {
  UpdateMaterialOptionBasicItemDocument,
  UpdateMaterialOptionConsumableItemDocument,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link as RouterLink } from '@/routing'
import { graphqlErrorMessages } from '@/utils/graphqlErrorMessages'
import { materialOptionStockDraftToApiValue } from '@/utils/materialOptionStockDraft'

export type MaterialOptionStockSettingsRow = {
  id: string
  title: string
  /** GraphQL `__typename` (row from material options list). */
  typename?: string
  stockQuantity?: number | null
  stockAlertThreshold?: number | null
  /** Consumable: allow line qty above projected stock for the period. */
  allowBookingBeyondProjectedStock?: boolean | null
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: MaterialOptionStockSettingsRow | null
  materialSlug?: string | null
  onSaved: () => void
}

export const MaterialOptionStockSettingsDialog = ({
  open,
  onOpenChange,
  row,
  materialSlug,
  onSaved,
}: Props) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const dialogBg = useColorModeValue('white', 'gray.900')
  const linkColor = useColorModeValue('blue.600', 'blue.300')

  const [stock, setStock] = useState('')
  const [threshold, setThreshold] = useState('')
  const [adjustQty, setAdjustQty] = useState('')
  const [allowBeyondProjected, setAllowBeyondProjected] = useState(true)

  const alertsEnabled = row?.typename === 'MaterialOptionConsumable'

  useEffect(() => {
    if (!row || !open) {
      return
    }
    setStock(row.stockQuantity != null ? String(row.stockQuantity) : '')
    setThreshold(
      alertsEnabled && row.stockAlertThreshold != null
        ? String(row.stockAlertThreshold)
        : ''
    )
    setAdjustQty('')
    setAllowBeyondProjected(row.allowBookingBeyondProjectedStock !== false)
  }, [
    open,
    alertsEnabled,
    row?.id,
    row?.stockQuantity,
    row?.stockAlertThreshold,
    row?.allowBookingBeyondProjectedStock,
  ])

  const showGraphQLError = useCallback(
    (err: unknown) => {
      const msg =
        graphqlErrorMessages(err)[0] ?? t('pooling.form.addons.toast.error')
      toast.error(msg)
    },
    [t]
  )

  const [updateConsumable, { loading: loadingConsumable }] = useMutation(
    UpdateMaterialOptionConsumableItemDocument,
    {
      onCompleted: () => {
        toast.success(t('pooling.form.addons.stockDialog.toastSavedConsumable'))
        onSaved()
        onOpenChange(false)
      },
      onError: showGraphQLError,
    }
  )
  const [updateBasic, { loading: loadingBasic }] = useMutation(
    UpdateMaterialOptionBasicItemDocument,
    {
      onCompleted: () => {
        toast.success(t('pooling.form.addons.stockDialog.toastSavedBasic'))
        onSaved()
        onOpenChange(false)
      },
      onError: showGraphQLError,
    }
  )
  const loading = loadingConsumable || loadingBasic

  const parseSignedInt = (raw: string): number | null => {
    const s = raw.trim()
    if (s === '' || s === '+' || s === '-') {
      return null
    }
    if (!/^[-+]?\d+$/.test(s)) {
      return null
    }
    const n = Number.parseInt(s, 10)
    return Number.isNaN(n) ? null : n
  }

  /** Base units for +/- : current finite stock field, else initial row stock, else 0. */
  const getAdjustmentBase = (
    r: MaterialOptionStockSettingsRow
  ): { n: number; isUnlimitedDraft: boolean } => {
    const parsed = materialOptionStockDraftToApiValue(stock)
    if (parsed.ok && parsed.value !== null) {
      return { n: parsed.value, isUnlimitedDraft: false }
    }
    if (parsed.ok && parsed.value === null) {
      return {
        n: r.stockQuantity ?? 0,
        isUnlimitedDraft: true,
      }
    }
    return {
      n: r.stockQuantity ?? 0,
      isUnlimitedDraft: false,
    }
  }

  const deltaMin = row
    ? (() => {
        const { n, isUnlimitedDraft } = getAdjustmentBase(row)
        if (isUnlimitedDraft && row.stockQuantity == null) {
          return 0
        }
        return -n
      })()
    : 0

  const applyStockDelta = () => {
    if (!row) {
      return
    }
    const delta = parseSignedInt(adjustQty)
    if (delta == null || delta === 0) {
      toast.error(t('pooling.form.addons.stockDialog.validationAdjustment'))
      return
    }
    const { n: base, isUnlimitedDraft } = getAdjustmentBase(row)
    if (delta < 0 && isUnlimitedDraft && row.stockQuantity == null) {
      toast.error(
        t('pooling.form.addons.stockDialog.validationAdjustmentUnlimited')
      )
      return
    }
    if (base + delta < 0) {
      toast.error(
        t('pooling.form.addons.stockDialog.validationDeltaTooNegative')
      )
      return
    }
    setStock(String(base + delta))
    setAdjustQty('')
  }

  const onSave = () => {
    if (!row) {
      return
    }
    const stockParsed = materialOptionStockDraftToApiValue(stock)
    if (!stockParsed.ok) {
      toast.error(t('pooling.form.addons.validation.stock'))
      return
    }
    if (row.typename === 'MaterialOptionBasic') {
      void updateBasic({
        variables: {
          input: {
            id: row.id,
            stockQuantity: stockParsed.value,
          },
        },
      })
      return
    }

    const th = threshold.trim()
    let stockAlertThreshold: number | null = null
    if (th !== '') {
      if (!/^\d+$/.test(th)) {
        toast.error(t('pooling.form.addons.stockDialog.validationThreshold'))
        return
      }
      const n = Number.parseInt(th, 10)
      if (Number.isNaN(n) || n < 0) {
        toast.error(t('pooling.form.addons.stockDialog.validationThreshold'))
        return
      }
      stockAlertThreshold = n
    } else {
      stockAlertThreshold = null
    }

    void updateConsumable({
      variables: {
        input: {
          id: row.id,
          stockQuantity: stockParsed.value,
          stockAlertThreshold,
          allowBookingBeyondProjectedStock: allowBeyondProjected,
        },
      },
    })
  }

  if (!row) {
    return null
  }

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={(e: { open: boolean }) => onOpenChange(e.open)}
      placement="center"
      closeOnEscape
    >
      <DialogContent bg={dialogBg} maxW="min(96vw, 40rem)" zIndex={1700}>
        <DialogHeader flexShrink={0}>
          <DialogTitle fontSize="md" fontWeight="bold">
            {t(
              alertsEnabled
                ? 'pooling.form.addons.stockDialog.titleConsumable'
                : 'pooling.form.addons.stockDialog.titleBasic',
              { title: row.title }
            )}
          </DialogTitle>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <VStack align="stretch" gap={4}>
            {materialSlug ? (
              <RouterLink
                to={generateContextualPath('materialLogBook', {
                  materialSlug,
                })}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <HStack gap={2} fontSize="sm" color={linkColor}>
                  <LuClipboardList size={16} aria-hidden />
                  <Text as="span" textDecoration="underline">
                    {t('pooling.form.addons.stockDialog.linkLogbook')}
                  </Text>
                </HStack>
              </RouterLink>
            ) : null}

            <Text fontSize="xs" color="fg.muted">
              {t(
                alertsEnabled
                  ? 'pooling.form.addons.stockDialog.introConsumable'
                  : 'pooling.form.addons.stockDialog.introBasic'
              )}
            </Text>

            <Box>
              <Text fontWeight="semibold" mb={1} fontSize="sm">
                {t('pooling.form.addons.fields.stock')}
              </Text>
              <Text fontSize="xs" color="fg.muted" mb={2}>
                {t('pooling.form.addons.fields.stockHint')}
              </Text>
              <HStack
                align="flex-end"
                gap={2}
                flexWrap={{ base: 'wrap', md: 'nowrap' }}
              >
                <Field.Root flex="1" minW={{ base: 'full', md: '0' }}>
                  <Field.Label css={visuallyHiddenStyle}>
                    {t('pooling.form.addons.fields.stock')}
                  </Field.Label>
                  <NumberInputRoot
                    w="full"
                    size="sm"
                    min={0}
                    step={1}
                    clampValueOnBlur={false}
                    value={stock}
                    onValueChange={(details) => setStock(details.value)}
                  >
                    <NumberInputField
                      placeholder={t(
                        'pooling.form.addons.fields.stockPlaceholder'
                      )}
                    />
                  </NumberInputRoot>
                </Field.Root>
                <NumberInputRoot
                  w={{ base: 'full', md: '5.5rem' }}
                  maxW={{ base: 'full', md: '5.5rem' }}
                  flexShrink={0}
                  size="sm"
                  min={deltaMin}
                  step={1}
                  clampValueOnBlur={false}
                  value={adjustQty}
                  onValueChange={(details) => setAdjustQty(details.value)}
                >
                  <NumberInputField
                    placeholder={t(
                      'pooling.form.addons.stockDialog.adjustmentDeltaPlaceholder'
                    )}
                    aria-label={t(
                      'pooling.form.addons.stockDialog.adjustmentDeltaAria'
                    )}
                  />
                </NumberInputRoot>
                <Button
                  variant="outline"
                  size="sm"
                  flexShrink={0}
                  onClick={() => applyStockDelta()}
                >
                  {t('pooling.form.addons.stockDialog.adjustmentApply')}
                </Button>
              </HStack>
            </Box>

            {alertsEnabled ? (
              <Box>
                <HStack
                  justify="space-between"
                  align="flex-start"
                  gap={3}
                  w="full"
                >
                  <VStack align="start" gap={1} flex="1" minW={0}>
                    <Text fontSize="sm" fontWeight="medium">
                      {t(
                        'pooling.form.addons.stockDialog.allowBeyondProjectedLabel'
                      )}
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      {t(
                        'pooling.form.addons.stockDialog.allowBeyondProjectedHint'
                      )}
                    </Text>
                  </VStack>
                  <Switch.Root
                    checked={allowBeyondProjected}
                    onCheckedChange={(e) => setAllowBeyondProjected(e.checked)}
                    colorPalette="green"
                  >
                    <Switch.HiddenInput />
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>
                </HStack>
              </Box>
            ) : null}

            {alertsEnabled ? (
              <>
                <Field.Root>
                  <Field.Label>
                    {t('pooling.form.addons.stockDialog.thresholdLabel')}
                  </Field.Label>
                  <Text fontSize="xs" color="fg.muted" mb={1}>
                    {t('pooling.form.addons.stockDialog.thresholdHint')}
                  </Text>
                  <NumberInputRoot
                    w="full"
                    size="sm"
                    min={0}
                    step={1}
                    clampValueOnBlur={false}
                    value={threshold}
                    onValueChange={(details) => setThreshold(details.value)}
                  >
                    <NumberInputField
                      placeholder={t(
                        'pooling.form.addons.stockDialog.thresholdPlaceholder'
                      )}
                    />
                  </NumberInputRoot>
                </Field.Root>

                <Text fontSize="xs" color="fg.muted">
                  {t('pooling.form.addons.stockDialog.helpAlerts')}
                </Text>
              </>
            ) : null}
          </VStack>
        </DialogBody>
        <DialogFooter flexShrink={0}>
          <HStack gap={3} w="full" justify="flex-end" flexWrap="wrap">
            <DialogActionTrigger asChild>
              <Button variant="outline">{t('global:cancel')}</Button>
            </DialogActionTrigger>
            <Button loading={loading} onClick={onSave}>
              {t('global:save')}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
