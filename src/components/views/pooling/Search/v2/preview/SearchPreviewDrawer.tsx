import { Drawer, HStack, Portal, Skeleton, Stack, Text } from '@chakra-ui/react'
import { litePriceText } from '@utils/priceText'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'

import { materialLink, useMaterialLinkCriteria } from '../materialLink'
import { PreviewBody } from './PreviewBody'
import { PreviewFooter } from './PreviewFooter'
import { PreviewToolbar } from './PreviewToolbar'
import {
  type PickupInstance,
  previewCta,
  type PreviewMaterial,
  previewStock,
} from './previewUtils'
import { useMaterialPreview } from './useMaterialPreview'
import type { SearchPreviewControls } from './useSearchPreview'

type Props = {
  preview: SearchPreviewControls
  /** The app's global context the search runs in (COM-269): it decides the action offered. */
  requestContextIri: string | null
  /** Name of the community in context, null in my own or a network's context. */
  forCircleName: string | null
  /** Distance of the result in the search (the material query computes none). */
  distance?: number | null
  isMobile: boolean
}

/**
 * Quick preview of a result (`?preview=<slug>`, COM-285): a side panel on desktop, a bottom
 * sheet on phones. A Chakra drawer: `role=dialog`, focus trapped, Escape and the backdrop
 * close it, and the focus goes back to the result that opened it. Its toolbar closes it or
 * expands it into the material page, pushed in the history so that Back returns here.
 *
 * Its queries carry the same context as the results: the app's global one, which the Apollo
 * middleware sends with every request (COM-269).
 */
export const SearchPreviewDrawer = ({
  preview,
  requestContextIri,
  forCircleName,
  distance,
  isMobile,
}: Props) => {
  const { t } = useTranslation()
  // The last slug stays queried while the drawer animates out, so its content does not blink.
  const [shownSlug, setShownSlug] = useState(preview.slug)
  if (preview.slug && preview.slug !== shownSlug) {
    setShownSlug(preview.slug)
  }
  const { material, pickupInstances, loading, failed } =
    useMaterialPreview(shownSlug)
  const linkCriteria = useMaterialLinkCriteria()

  return (
    <Drawer.Root
      open={!!preview.slug}
      onOpenChange={({ open }) => {
        if (!open) {
          preview.close()
        }
      }}
      placement={isMobile ? 'bottom' : 'end'}
      finalFocusEl={preview.finalFocusEl}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content
            data-testid="search-preview"
            bg="bg.panel"
            color="fg"
            width="full"
            maxW={isMobile ? 'full' : '440px'}
            // A strip of the search stays above the sheet, enough to tell it is a layer.
            h={isMobile ? 'calc(100dvh - 3rem)' : undefined}
            roundedTop={isMobile ? '3xl' : undefined}
            overflow="hidden"
          >
            {material ? (
              <PreviewLoaded
                key={material.id}
                material={material}
                pickupInstances={pickupInstances}
                requestContextIri={requestContextIri}
                forCircleName={forCircleName}
                distance={distance}
                onClose={preview.close}
                isMobile={isMobile}
              />
            ) : (
              <>
                {shownSlug && (
                  <PreviewToolbar
                    slug={shownSlug}
                    href={materialLink(shownSlug, linkCriteria)}
                    onClose={preview.close}
                    isMobile={isMobile}
                  />
                )}
                <Drawer.Body px={6} py={6}>
                  <Drawer.Title srOnly>
                    {t('pooling.search.v2.preview.title')}
                  </Drawer.Title>
                  {loading && (
                    <Stack gap={4} aria-busy="true">
                      <HStack gap={4} align="flex-start">
                        <Skeleton boxSize="24" rounded="xl" flexShrink={0} />
                        <Stack gap={2} flex="1">
                          <Skeleton h="7" w="80%" />
                          <Skeleton h="4" w="60%" />
                        </Stack>
                      </HStack>
                      <Skeleton h="80" rounded="2xl" />
                    </Stack>
                  )}
                  {failed && (
                    <Text role="alert" textStyle="md">
                      {t('pooling.search.v2.preview.unavailable')}
                    </Text>
                  )}
                </Drawer.Body>
              </>
            )}
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}

const PreviewLoaded = ({
  material,
  pickupInstances,
  requestContextIri,
  forCircleName,
  distance,
  onClose,
  isMobile,
}: {
  material: PreviewMaterial
  pickupInstances: ReadonlyArray<PickupInstance | undefined>
  requestContextIri: string | null
  forCircleName: string | null
  distance?: number | null
  onClose: () => void
  isMobile: boolean
}) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const stock = previewStock(material)
  const linkCriteria = useMaterialLinkCriteria()
  // The quantity searched for, within the stock: it goes on to the page.
  const quantity = Math.min(stock, Math.max(1, linkCriteria.qty ?? 1))
  const pageHref = materialLink(material.slug, linkCriteria, { quantity })
  const cta = previewCta(material, {
    userIri: user?.id,
    contextIri: requestContextIri,
    forCircleName,
  })
  const price = parseBestPriceForUser(material.bestPriceForUser)
  const priceLabel =
    price === undefined
      ? null
      : price === 0
        ? t('pooling.search.v2.result.free')
        : litePriceText(price, user, t)

  return (
    <>
      <PreviewToolbar
        slug={material.slug}
        href={pageHref}
        onClose={onClose}
        isMobile={isMobile}
      />
      {/* The body scrolls under the footer: what unfolds never pushes the footer down. */}
      <Drawer.Body p={0} minH={0}>
        <PreviewBody
          material={material}
          cta={cta}
          pickupInstances={pickupInstances}
          distance={material.distance ?? distance}
          forCircleName={forCircleName}
          priceLabel={priceLabel}
          stock={stock}
          quantity={quantity}
          dates={linkCriteria}
        />
      </Drawer.Body>
      <Drawer.Footer
        flexShrink={0}
        borderTopWidth="2px"
        borderColor="border.muted"
        px={{ base: 5, md: 6 }}
        pt={{ base: 2, md: 3 }}
        pb={{
          base: 'calc(var(--chakra-spacing-2) + env(safe-area-inset-bottom))',
          md: 'calc(var(--chakra-spacing-3) + env(safe-area-inset-bottom))',
        }}
      >
        <PreviewFooter
          slug={material.slug}
          href={
            cta.kind === 'manage'
              ? pageHref
              : materialLink(material.slug, linkCriteria, {
                  book: true,
                  quantity,
                })
          }
          cta={cta}
          priceLabel={priceLabel}
        />
      </Drawer.Footer>
    </>
  )
}
