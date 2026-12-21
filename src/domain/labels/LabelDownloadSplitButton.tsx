import { ButtonGroup, Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaChevronDown } from 'react-icons/fa'
import { LuDownload } from 'react-icons/lu'

import { Button, type ButtonProps } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import type { LabelFormat } from './labelTypes'

const FORMATS: LabelFormat[] = ['pdf', 'svg', 'png']

type LabelDownloadSplitButtonProps = {
  onDownload: (format: LabelFormat) => void
  busy?: boolean
  size?: ButtonProps['size']
  /** Main button label key (defaults to "Télécharger"). */
  mainLabelKey?: string
  /** Menu item label keys per format (defaults to the single-label wording). */
  menuLabelKeys?: Partial<Record<LabelFormat, string>>
}

/**
 * Split download button: the main button downloads the default format (PDF),
 * the attached chevron opens a PDF/SVG/PNG menu.
 */
export const LabelDownloadSplitButton = ({
  onDownload,
  busy,
  size = 'sm',
  mainLabelKey = 'pooling.labels.download',
  menuLabelKeys,
}: LabelDownloadSplitButtonProps) => {
  const { t } = useTranslation()

  return (
    <ButtonGroup size={size} attached>
      <Button
        variant="outline"
        loading={busy}
        onClick={() => onDownload('pdf')}
      >
        <LuDownload />
        {t(mainLabelKey)}
      </Button>
      <MenuRoot positioning={{ placement: 'bottom-end' }}>
        <MenuTrigger asChild>
          <Button
            variant="outline"
            roundedLeft="none"
            disabled={busy}
            aria-label={t('pooling.labels.chooseFormat')}
          >
            <FaChevronDown />
          </Button>
        </MenuTrigger>
        <MenuContent>
          {FORMATS.map((format) => (
            <MenuItem
              key={format}
              value={format}
              onClick={() => onDownload(format)}
            >
              <Flex gap={2} alignItems="center">
                {t(menuLabelKeys?.[format] ?? `pooling.labels.menu.${format}`)}
              </Flex>
            </MenuItem>
          ))}
        </MenuContent>
      </MenuRoot>
    </ButtonGroup>
  )
}
