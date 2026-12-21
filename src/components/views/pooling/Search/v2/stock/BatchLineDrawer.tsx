import { Box, Drawer, Portal, Stack, Text } from '@chakra-ui/react'
import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { CloseButton } from '@/components/ui/close-button'
import { VariantGridComposer } from '@/components/views/pooling/show/variants/composer/VariantGridComposer'
import {
  type VariantLineDraft,
  variantLinesTotal,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import { useMaterialVariantAvailability } from '@/components/views/pooling/show/variants/useMaterialVariantAvailability'
import { buildVariantGrid } from '@/components/views/pooling/show/variants/variantGridUtils'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import {
  BATCH_KEY,
  type BatchBookingLine,
  type BatchBookingRequest,
  batchPeriod,
  manualBookingLink,
} from './batchBooking'
import { type BatchLineDetails, lineNeedsVariants } from './batchLineDetails'

type Props = {
  /** The line whose panel is open; null: closed. */
  line: BatchBookingLine | null
  details: BatchLineDetails | undefined
  request: BatchBookingRequest
  onClose: () => void
  /** The composition chosen for the line. */
  onChange: (materialId: string, variantLines: VariantLineDraft[]) => void
}

/**
 * The panel of a line of the batch (COM-281), from the side: the material's variants as the
 * material page composes them — how many of each combination, free units over the period —
 * and, when the material offers options, where they are chosen: on its page, since the batch
 * does not take them. "Done" keeps the composition on the line.
 */
export const BatchLineDrawer = ({
  line,
  details,
  request,
  onClose,
  onChange,
}: Props) => (
  <Drawer.Root
    open={line !== null}
    onOpenChange={({ open }) => {
      if (!open) {
        onClose()
      }
    }}
    placement="end"
    lazyMount
    unmountOnExit
  >
    <Portal>
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content
          bg="bg.panel"
          color="fg"
          width="full"
          maxW={{ base: 'full', md: '480px' }}
          data-testid="batch-line-panel"
        >
          {line && (
            <LinePanel
              key={line.materialId}
              line={line}
              details={details}
              request={request}
              onClose={onClose}
              onChange={onChange}
            />
          )}
        </Drawer.Content>
      </Drawer.Positioner>
    </Portal>
  </Drawer.Root>
)

type PanelProps = Omit<Props, 'line'> & { line: BatchBookingLine }

const LinePanel = ({
  line,
  details,
  request,
  onClose,
  onChange,
}: PanelProps) => {
  const { t, i18n } = useTranslation()
  const locale = i18n?.language ?? 'fr'
  const headingId = useId()
  const needsVariants = lineNeedsVariants(details)
  const [draft, setDraft] = useState<VariantLineDraft[]>(line.variantLines)
  const total = variantLinesTotal(draft)
  const { combinations, loading } = useMaterialVariantAvailability(
    needsVariants
      ? generatePath(PoolingRoutes.IRI, { slug: line.slug })
      : undefined,
    request.from,
    request.to
  )
  const grid = useMemo(
    () => buildVariantGrid(details?.axes ?? [], combinations),
    [details?.axes, combinations]
  )
  const empty = needsVariants && !loading && grid.rows.length === 0
  const title = t(
    `${BATCH_KEY}.panel.${needsVariants ? 'variantsTitle' : 'optionsTitle'}`,
    { name: line.name }
  )

  return (
    <>
      <Drawer.Header px={6} pt={6} pb={2}>
        <Stack gap={1} pe={12}>
          {/* The title keeps the id the drawer names itself by; the grid gets its own. */}
          <Drawer.Title
            fontFamily="heading"
            textStyle={{ base: 'xl', md: '2xl' }}
          >
            <span id={headingId}>{title}</span>
          </Drawer.Title>
          <Drawer.Description textStyle="sm" color="fg.muted">
            {needsVariants
              ? t(`${BATCH_KEY}.panel.variantsDescription`, {
                  period: batchPeriod(request, { t, locale }),
                })
              : t(`${BATCH_KEY}.panel.optionsDescription`)}
          </Drawer.Description>
        </Stack>
      </Drawer.Header>
      <Drawer.CloseTrigger asChild top={5} insetEnd={5}>
        <CloseButton
          size="md"
          minW="11"
          minH="11"
          rounded="full"
          borderWidth="2px"
          borderColor="fg"
          color="fg"
          aria-label={t(`${BATCH_KEY}.panel.close`)}
        />
      </Drawer.CloseTrigger>
      <Drawer.Body px={6} py={3}>
        <Stack gap={5}>
          {needsVariants && (
            <Stack gap={3}>
              <VariantGridComposer
                grid={grid}
                lines={draft}
                onChange={setDraft}
                hasDates
                loading={loading}
                labelledBy={headingId}
              />
              {empty && (
                <Text textStyle="sm" color="fg.muted" role="status">
                  {t(`${BATCH_KEY}.panel.noCombination`)}
                </Text>
              )}
              <Text
                textStyle="sm"
                fontWeight="bold"
                aria-live="polite"
                data-testid="batch-line-total"
              >
                {t(`${BATCH_KEY}.panel.total`, { count: total })}
              </Text>
            </Stack>
          )}
          {details?.hasOptions && (
            <Box
              px={4}
              py={3}
              rounded="xl"
              borderWidth="2px"
              borderColor="brand.emphasized"
              bg="brand.subtle"
              color="fg"
              data-testid="batch-line-options"
            >
              <Stack direction="row" gap={2} align="flex-start">
                <Box as="span" pt={0.5} color="brand.fg" flexShrink={0}>
                  <LuInfo aria-hidden />
                </Box>
                <Stack gap={1} textStyle="sm">
                  <Text>{t(`${BATCH_KEY}.panel.options`)}</Text>
                  <Link
                    to={manualBookingLink(line, request)}
                    style={{
                      fontWeight: 600,
                      textDecoration: 'underline',
                      textUnderlineOffset: 3,
                    }}
                  >
                    {t(`${BATCH_KEY}.panel.optionsLink`)}
                  </Link>
                </Stack>
              </Stack>
            </Box>
          )}
        </Stack>
      </Drawer.Body>
      <Drawer.Footer
        px={6}
        pt={2}
        pb="calc(var(--chakra-spacing-6) + env(safe-area-inset-bottom))"
      >
        <Button
          minH="11"
          rounded="full"
          borderWidth="2px"
          fontWeight="bold"
          bg="brand.solid"
          color="brand.contrast"
          borderColor="fg"
          width={{ base: 'full', md: 'auto' }}
          disabled={needsVariants && total === 0}
          onClick={() => {
            if (needsVariants) {
              onChange(line.materialId, draft)
            }
            onClose()
          }}
        >
          {t(`${BATCH_KEY}.panel.done`)}
        </Button>
      </Drawer.Footer>
    </>
  )
}
