import { type ButtonProps } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuGlobe } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuRadioItem,
  MenuRadioItemGroup,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

/** Each language is named in itself, so a reader lost in the wrong one still finds theirs. */
export const LANGUAGES = [
  { code: 'fr', name: 'Français' },
  { code: 'en', name: 'English' },
] as const

const currentLanguage = (language: string | undefined) =>
  LANGUAGES.find(({ code }) => language?.startsWith(code)) ?? LANGUAGES[0]

/**
 * The header's language picker for visitors who are not signed in.
 *
 * A signed-in member picks their language in their preferences, where it is saved on their
 * account; a visitor has no account, so the choice is made here and kept by i18next's detector
 * (localStorage and cookie), exactly as the footer's selector used to.
 *
 * The trigger shows the short code to stay narrow on a phone; its accessible name spells the
 * language out and still contains the visible code ("Fr" in "Français").
 */
export const LanguageMenu = (props: ButtonProps) => {
  const { t, i18n } = useTranslation()
  const current = currentLanguage(i18n.language)

  return (
    <MenuRoot positioning={{ placement: 'bottom-end' }}>
      <MenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          px={2}
          gap={1.5}
          aria-label={t('layout.head.language.label', {
            language: current.name,
          })}
          {...props}
        >
          <LuGlobe aria-hidden />
          {current.code.toUpperCase()}
        </Button>
      </MenuTrigger>
      <MenuContent minW="10rem" zIndex={1100}>
        <MenuRadioItemGroup
          value={current.code}
          onValueChange={({ value }) => {
            if (value !== current.code) void i18n.changeLanguage(value)
          }}
        >
          {LANGUAGES.map(({ code, name }) => (
            <MenuRadioItem key={code} value={code} lang={code}>
              {name}
            </MenuRadioItem>
          ))}
        </MenuRadioItemGroup>
      </MenuContent>
    </MenuRoot>
  )
}
