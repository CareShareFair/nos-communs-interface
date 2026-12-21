import { Box, Flex, Text } from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCode, LuGlobe, LuMail, LuPalette } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

export const WHITE_LABEL_SECTIONS = [
  { id: 'address', icon: LuGlobe, key: 'domains.section.title' },
  { id: 'identity', icon: LuPalette, key: 'branding.identity.title' },
  { id: 'email', icon: LuMail, key: 'branding.email.title' },
  { id: 'css', icon: LuCode, key: 'branding.css.title' },
] as const

/**
 * Where you are on a page that is deliberately long.
 *
 * The three sections are one decision, so they stay on one page rather than becoming tabs —
 * but a page tall enough to hold them needs to say which part of it you are reading. These
 * pills scroll to a section and light up when it reaches the top.
 *
 * The active pill is read from an IntersectionObserver rather than from a click: arriving by
 * scroll is the common case, and a strip that only tracked clicks would lie the moment someone
 * used the wheel.
 */
export const WhiteLabelAnchors = () => {
  const { t } = useTranslation()
  const [active, setActive] = useState<string>(WHITE_LABEL_SECTIONS[0].id)
  const [stuck, setStuck] = useState(false)
  const sentinel = useRef<HTMLDivElement>(null)

  // A one-pixel marker above the bar, watched rather than measured: when it leaves the top of
  // the viewport the bar is pinned. Scroll offsets would need the header's height hard-coded
  // here, which is exactly the sort of number that goes stale without failing.
  useEffect(() => {
    const element = sentinel.current

    if (!element) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      { rootMargin: '-80px 0px 0px 0px', threshold: 0 }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          )[0]

        if (visible) {
          setActive(visible.target.id)
        }
      },
      // A band across the top of the viewport: a section counts as "the one being read" once
      // its heading is near the top, not when its last pixel leaves the bottom.
      { rootMargin: '-88px 0px -70% 0px', threshold: 0 }
    )

    for (const section of WHITE_LABEL_SECTIONS) {
      const element = document.getElementById(section.id)
      if (element) observer.observe(element)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <>
      <Box ref={sentinel} h="1px" />
      <Flex
        align="center"
        gap={1}
        mb={4}
        pt={2}
        pb={3}
        wrap="wrap"
        position="sticky"
        top="5rem"
        zIndex={1}
        // At rest the bar is part of the page: painting a panel colour behind it there put a
        // slab of the wrong shade across the top of a cream page. The background — and the
        // rule under it — belong to the pinned state alone.
        borderBottomWidth={stuck ? '1px' : '0'}
        // Pinned, it spans the whole content area rather than the container's column: a bar
        // that stops at the text's margins reads as a floating card, not as a header. The
        // background is painted by a full-bleed layer so the pills themselves never move.
        _before={
          stuck
            ? {
                content: '""',
                position: 'absolute',
                top: 0,
                bottom: '-1px',
                left: 'calc(50% - 50vw)',
                width: '100vw',
                bg: 'bg',
                borderBottomWidth: '1px',
                borderColor: 'border',
                zIndex: -1,
              }
            : undefined
        }
      >
        {WHITE_LABEL_SECTIONS.map(({ id, icon: Icon, key }) => {
          const on = id === active

          return (
            <Button
              key={id}
              type="button"
              variant="plain"
              size="sm"
              gap={2}
              rounded="full"
              aria-current={on ? 'true' : undefined}
              bg={on ? 'bg.emphasized' : 'transparent'}
              color={on ? 'fg' : 'fg.muted'}
              fontWeight={on ? 'bold' : 'medium'}
              onClick={() =>
                document
                  .getElementById(id)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              <Icon size={14} />
              {t(`networks.settings.${key}`)}
            </Button>
          )
        })}
      </Flex>
    </>
  )
}
