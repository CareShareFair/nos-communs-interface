import { useColorModeValue } from '@/components/ui/color-mode'

export type Dimensions = {
  width: number
  height: number
}

type Props = {
  initialDimensions: Dimensions
  maxWidth: number
  maxHeight: number
  allowScaleUp?: boolean
}

/**
 * Scales down an image while maintaining its aspect ratio, given the initial
 * dimension, and the maximum width and height. If the dimensions of the
 * image are smaller than the maximum dimensions and scale up is not allowed,
 * the function returns the original dimensions of the image.
 *
 * @param {number, number} initialDimensions - The initial dimension of the image.
 * @param {number} maxWidth - The maximum width of the image.
 * @param {number} maxHeight - The maximum height of the image.
 * @param {boolean} allowScaleUp - Whether to allow scaling up of the image if
 *     its dimensions are smaller than the maximum dimensions. Defaults to false.
 * @return {{width: number, height: number}} The new width and height of the image
 *     after scaling down, while maintaining its aspect ratio.
 */
export const scaleDownImage = ({
  initialDimensions,
  maxWidth,
  maxHeight,
  allowScaleUp = false,
}: Props): Dimensions => {
  let { width: initialWidth, height: initialHeight } = initialDimensions
  if (!allowScaleUp && initialWidth <= maxWidth && initialHeight <= maxHeight) {
    return initialDimensions
  }

  const ratio = initialWidth / initialHeight

  if (initialWidth > maxWidth) {
    initialWidth = maxWidth
    initialHeight = initialWidth / ratio
  }
  if (initialHeight > maxHeight) {
    initialHeight = maxHeight
    initialWidth = initialHeight * ratio
  }

  return { width: initialWidth, height: initialHeight }
}

export const fileCookiePrefix = (type: string, id?: string | null) =>
  `${id ?? 'new'}_${type}_`

/** Shared transparent PNG when a material has no uploaded images. */
export const IMAGE_PLACEHOLDER_SRC = '/images/no-image-placeholder.png' as const

export function isImagePlaceholderSrc(src: string | undefined | null): boolean {
  if (src == null || src === '') {
    return false
  }
  const s = src.trim()
  return s === IMAGE_PLACEHOLDER_SRC || s.endsWith('/no-image-placeholder.png')
}

/**
 * Placeholder image URL (same in light and dark). The `layout` parameter is ignored (API stability).
 */
export function useImagePlaceholder(_layout?: 'square' | 'landscape'): string {
  return IMAGE_PLACEHOLDER_SRC
}

/**
 * Background for the slot that wraps the material thumbnail when showing the placeholder:
 * white → very light gray in light mode; dark neutrals in dark mode.
 */
export function useImagePlaceholderBackdropGradient(): string {
  return useColorModeValue(
    'linear(to-br, white, gray.50, gray.100)',
    'linear(to-br, gray.900, gray.800)'
  )
}

export type MaterialThumbnailContainerChakraProps = {
  bgGradient?: string
}

/**
 * Apply on the thumbnail wrapper (Box, Card.Body, etc.) when `src` is the material placeholder.
 */
export function getMaterialThumbnailContainerProps(
  src: string | undefined | null,
  backdropGradient: string
): MaterialThumbnailContainerChakraProps {
  if (!isImagePlaceholderSrc(src)) {
    return {}
  }
  return { bgGradient: backdropGradient }
}

/** `Image` inside the thumbnail slot: contain for placeholder, cover for real photos. */
export function getMaterialThumbnailImageFitProps(
  src: string | undefined | null
): { objectFit: 'contain' | 'cover' } {
  return { objectFit: isImagePlaceholderSrc(src) ? 'contain' : 'cover' }
}

export const materialmainPicture = (
  material: {
    /** Nos Communs (lot C2) : la photo de couverture seule, demandée par les cartes. */
    coverImage?: {
      contentUrl?: string | null
      thumbnailContentUrl?: string | null
    } | null
    images?: {
      edges?:
        | ({
            node?: {
              contentUrl?: string | null
            } | null
          } | null)[]
        | null
    } | null
  },
  placeholderImage: string
) => {
  return (
    // Nos Communs (miniatures) : la petite version d'abord ; l'API donne la photo normale tant
    // que la miniature n'existe pas.
    material.coverImage?.thumbnailContentUrl ||
    material.coverImage?.contentUrl ||
    (material.images?.edges && material.images.edges[0]?.node?.contentUrl) ||
    placeholderImage
  )
}

export type Base64File = {
  base64: string
  name: string
  type: string
}

export const fileToBase64 = (file: File): Promise<Base64File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.addEventListener('load', () => {
      resolve({
        base64: reader.result as string,
        name: file.name,
        type: file.type,
      })
    })
    reader.onerror = (error) => reject(error)
  })
}

export const base64ToFile = (base64File: Base64File): File => {
  const arr = base64File.base64.split(',')
  const byteString = atob(arr[1])
  const ab = new ArrayBuffer(byteString.length)
  const ia = new Uint8Array(ab)
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i)
  }
  return new File([ab], base64File.name, { type: base64File.type })
}
