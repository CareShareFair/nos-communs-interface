import { Flex } from '@chakra-ui/react'
import { useEffect } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'

import { DarkModeIcon } from '@/components/atoms/Icon/DarkModeIcon'
import { LightModeIcon } from '@/components/atoms/Icon/LightModeIcon'
import { SystemModeIcon } from '@/components/atoms/Icon/SystemModeIcon'
import { ChoiceCard } from '@/components/ui/choice-card'
import { useColorMode } from '@/components/ui/color-mode'
import { RadioCardRoot } from '@/components/ui/radio-card'
import { ThemeMode } from '@/graphql/api/generated'

export const ThemeModeForm = ({
  name = 'themeMode',
  width = 'full',
  onValueChange,
}: {
  name?: string
  width?: string
  onValueChange?: (themeMode: ThemeMode) => void
}) => {
  const { colorMode, setColorMode } = useColorMode()
  const { control } = useFormContext()
  const watchThemeMode = useWatch({ name })
  useEffect(() => {
    if (!watchThemeMode || colorMode === watchThemeMode) {
      return
    }
    setColorMode(watchThemeMode.toLowerCase())
  }, [setColorMode, watchThemeMode, colorMode])

  return (
    <Controller
      name={name}
      control={control}
      defaultValue={colorMode}
      render={({ field }) => (
        <RadioCardRoot
          size="lg"
          defaultValue={field.value || colorMode}
          width={width}
          name={field.name}
          value={field.value}
          onValueChange={(e: { value: string | null }) => {
            field.onChange(e.value)
            if (onValueChange && e.value) {
              onValueChange(e.value as ThemeMode)
            }
          }}
        >
          <Flex gap={{ base: 2, md: 4 }}>
            <ChoiceCard
              icon={<SystemModeIcon />}
              label="Automatique"
              value={ThemeMode.System}
            />
            <ChoiceCard
              icon={<LightModeIcon />}
              label="Clair"
              value={ThemeMode.Light}
            />
            <ChoiceCard
              icon={<DarkModeIcon />}
              label="Sombre"
              value={ThemeMode.Dark}
            />
          </Flex>
        </RadioCardRoot>
      )}
    />
  )
}
