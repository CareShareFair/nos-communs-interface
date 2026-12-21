import { Image } from '@chakra-ui/react'
import { useMemo } from 'react'

import { buildLabelSvg, svgToDataUrl } from './labelSvgUtils'
import type { LabelSpec } from './labelTypes'

type LabelPreviewProps = {
  spec: LabelSpec
  maxW?: string
}

/**
 * On-screen preview of a printable label. Renders the exact SVG string used
 * by the exports inside an <img>, so the preview always matches the artifact
 * and the embedded logo clipPath ids stay isolated per label.
 */
export const LabelPreview = ({ spec, maxW }: LabelPreviewProps) => {
  const src = useMemo(() => svgToDataUrl(buildLabelSvg(spec)), [spec])

  return (
    <Image
      src={src}
      alt={spec.title}
      w="100%"
      maxW={maxW}
      borderWidth="1px"
      borderColor="border.muted"
      borderStyle="dashed"
      borderRadius="lg"
    />
  )
}
