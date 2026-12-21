import {
  Box,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'

import { PdfPageCanvas } from './PdfPageCanvas'
import { SignatureZonesToolbar } from './SignatureZonesToolbar'
import type { PartyKey, PercentPoint, ZoneId } from './signatureZonesUtils'
import type { UsePdfDocumentResult } from './usePdfDocument'
import type { UseSignatureZonesResult } from './useSignatureZones'
import { useZoneAnnouncements } from './useZoneAnnouncements'
import { useZonesViewport } from './useZonesViewport'
import { ZoneOverlay } from './ZoneOverlay'
import { ZonesPanel } from './ZonesPanel'

type Props = {
  pdf: UsePdfDocumentResult
  zones: UseSignatureZonesResult
  /** Who signs each side, shown in the panel under each zone. */
  partyNames?: Partial<Record<PartyKey, string>>
  /** The validate button, owned by the dialog (it runs the mutation). */
  footer?: ReactNode
  /** Fallback when pdf.js cannot show the file (CORS, damaged PDF). */
  originalUrl?: string | null
}

const KEY = 'pooling.booking.externalDocument.zones'

/** The uploaded document, page by page, with the signature zones to place over it. */
export const SignatureZonesStep = ({
  pdf,
  zones,
  partyNames,
  footer,
  originalUrl,
}: Props) => {
  const { t } = useTranslation()
  const helpId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const { announcement, announce } = useZoneAnnouncements(zones.zones)
  const viewport = useZonesViewport({
    getPage: pdf.getPage,
    numPages: pdf.numPages,
    page: zones.page,
    setPage: zones.setPage,
    announce,
  })

  useEffect(() => titleRef.current?.focus(), [])

  const onPlace = (page: number, point: PercentPoint) => {
    zones.setPage(page)
    zones.placeAt(point)
  }
  // Named, not the current tab stop: a removal has not re-rendered the panel yet.
  const focusPanel = (removed?: ZoneId) =>
    panelRef.current
      ?.querySelector<HTMLElement>(
        removed
          ? `[data-zone-radio="${removed}"]`
          : '[role="radio"][tabindex="0"]'
      )
      ?.focus()
  const pageNumbers = Array.from({ length: pdf.numPages }, (_, i) => i + 1)

  return (
    <Flex direction="column" h="full" minH={0} gap={3}>
      <Stack gap={1}>
        <Heading ref={titleRef} tabIndex={-1} size="md" outline="none">
          {t(`${KEY}.title`)}
        </Heading>
        <Text fontSize="sm" color="fg.muted">
          {t(`${KEY}.hint`)}
        </Text>
        <VisuallyHidden id={helpId}>{t(`${KEY}.keyboardHelp`)}</VisuallyHidden>
      </Stack>
      <SignatureZonesToolbar
        page={zones.page}
        numPages={pdf.numPages}
        zoom={viewport.zoom}
        onGoToPage={viewport.goToPage}
        onZoom={viewport.zoomBy}
        onFitWidth={viewport.fitWidth}
      />
      <Flex direction={{ base: 'column', md: 'row' }} flex="1" minH={0} gap={4}>
        <Box
          ref={viewport.setBody}
          flex="1"
          minH="60vh"
          overflow="auto"
          position="relative"
          bg="bg.muted"
          borderRadius="md"
          p={4}
          onScroll={viewport.onScroll}
          onKeyDown={viewport.onKeyDown}
        >
          {pdf.error ? (
            <Alert status="error" title={t(`${KEY}.error.${pdf.error}`)}>
              <Flex gap={2} mt={2} wrap="wrap">
                <Button size="sm" onClick={pdf.reload}>
                  {t(`${KEY}.error.retry`)}
                </Button>
                {originalUrl ? (
                  <LinkButton
                    size="sm"
                    variant="outline"
                    href={originalUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    {t(`${KEY}.error.downloadOriginal`)}
                  </LinkButton>
                ) : null}
              </Flex>
            </Alert>
          ) : pdf.loading ? (
            <Flex
              align="center"
              justify="center"
              gap={2}
              h="full"
              color="fg.muted"
            >
              <Spinner size="sm" />
              <Text>{t(`${KEY}.loading`)}</Text>
            </Flex>
          ) : (
            // Centred while narrower than the body, scrollable both ways once zoomed in.
            <Stack align="safe center" gap={4} minW="fit-content">
              {pageNumbers.map((pageNumber) => (
                <PdfPageCanvas
                  key={pageNumber}
                  getPage={pdf.getPage}
                  pageNumber={pageNumber}
                  zoom={viewport.zoom}
                  root={viewport.body}
                >
                  <ZoneOverlay
                    pageNumber={pageNumber}
                    numPages={pdf.numPages}
                    zones={zones.zones}
                    active={zones.active}
                    announcement={
                      announcement?.page === pageNumber ? announcement.text : ''
                    }
                    describedBy={helpId}
                    onPlace={onPlace}
                    onMove={zones.move}
                    onResizeTo={zones.resizeTo}
                    onNudge={zones.nudge}
                    onResize={zones.resize}
                    onRemove={zones.remove}
                    onEscape={focusPanel}
                  />
                </PdfPageCanvas>
              ))}
            </Stack>
          )}
        </Box>
        <Box
          as="aside"
          ref={panelRef}
          w={{ base: 'full', md: '72' }}
          flexShrink={0}
          overflowY="auto"
        >
          <ZonesPanel
            required={zones.required}
            zones={zones.zones}
            active={zones.active}
            partyNames={partyNames}
            onSelect={zones.select}
            onGoToPage={viewport.goToPage}
            onRemove={zones.remove}
          />
        </Box>
      </Flex>
      {footer ? (
        <Flex justify="flex-end" gap={2}>
          {footer}
        </Flex>
      ) : null}
    </Flex>
  )
}
