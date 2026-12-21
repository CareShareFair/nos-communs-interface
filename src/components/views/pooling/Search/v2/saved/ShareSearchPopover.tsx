import { HStack, Input, Popover, Stack, Text } from '@chakra-ui/react'
import { type ReactElement, useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuCopy } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import {
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverRoot,
} from '@/components/ui/popover'

import { useSearchTracking } from '../tracking'

type Props = {
  /** What the popover points at: it is opened from elsewhere (a menu item). */
  children: ReactElement
  /** Number of criteria of the shared search, for the telemetry. */
  filterCount: number
  open: boolean
  onClose: () => void
  /** Where the focus goes back once the popover closes (the control that opened it). */
  finalFocusEl?: () => HTMLElement | null
}

const KEY = 'pooling.search.v2.share'

/** The URL of the page as the browser shows it: the whole search, nothing else. */
const currentUrl = (): string =>
  typeof window === 'undefined' ? '' : window.location.href

/**
 * The body, mounted on each opening (the popover unmounts it when closed): the URL of the
 * moment and the copy button afresh.
 */
const ShareSearchBody = ({ filterCount }: { filterCount: number }) => {
  const { t } = useTranslation()
  const track = useSearchTracking()
  const [url] = useState(currentUrl)
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      track('search_shared', { filter_count: filterCount })
      toast.success(t('toasts:pooling.search.v2.share.copied'))
    } catch {
      input.current?.select()
      toast.error(t('toasts:pooling.search.v2.share.error'))
    }
  }, [url, filterCount, track, t])

  return (
    <Stack gap={3}>
      <Stack gap={0.5}>
        <Text fontFamily="heading" fontWeight="bold">
          {t(`${KEY}.title`)}
        </Text>
        <Text textStyle="sm" color="fg.muted">
          {t(`${KEY}.description`)}
        </Text>
      </Stack>
      <HStack gap={2}>
        <Input
          ref={input}
          value={url}
          readOnly
          size="sm"
          aria-label={t(`${KEY}.url`)}
          onFocus={(event) => event.target.select()}
        />
        <Button
          size="sm"
          colorPalette="brand"
          rounded="full"
          flexShrink={0}
          onClick={copy}
        >
          {copied ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}
          {t(copied ? 'global:clipboard.copied' : 'global:clipboard.copy')}
        </Button>
      </HStack>
    </Stack>
  )
}

/**
 * "Share this search": the current URL — the search itself — ready to copy, pointing at its
 * children and opened from elsewhere (the menu of the save split button). The copy uses the
 * clipboard API and says so with a toast; when the browser refuses, the field stays
 * selectable.
 */
export const ShareSearchPopover = ({
  children,
  filterCount,
  open,
  onClose,
  finalFocusEl,
}: Props) => (
  <PopoverRoot
    open={open}
    onOpenChange={({ open: next }) => {
      if (!next) {
        onClose()
      }
    }}
    positioning={{ placement: 'bottom-end' }}
    finalFocusEl={finalFocusEl}
    lazyMount
    unmountOnExit
  >
    <Popover.Anchor asChild>{children}</Popover.Anchor>
    <PopoverContent rounded="2xl" w="min(26rem, calc(100vw - 2rem))">
      <PopoverArrow />
      <PopoverBody>
        <ShareSearchBody filterCount={filterCount} />
      </PopoverBody>
    </PopoverContent>
  </PopoverRoot>
)
