import { Avatar as ChakraAvatar } from '@chakra-ui/react'
import * as React from 'react'

type ImageProps = React.ImgHTMLAttributes<HTMLImageElement>

export interface AvatarProps extends ChakraAvatar.RootProps {
  name?: string
  src?: string
  srcSet?: string
  loading?: ImageProps['loading']
  icon?: React.ReactElement
  fallback?: React.ReactNode
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  (props, ref) => {
    const { name, src, srcSet, loading, icon, fallback, children, ...rest } =
      props
    // A label makes the avatar an image of its own (a bare div may not carry one), whose
    // picture is then decorative. Unlabelled, the picture is decorative too: the person or
    // community it shows is named next to it, or by the control around it.
    const labelled = !!rest['aria-label'] || !!rest['aria-labelledby']
    return (
      <ChakraAvatar.Root
        ref={ref}
        role={labelled ? 'img' : undefined}
        {...rest}
      >
        <ChakraAvatar.Fallback name={name}>
          {icon || fallback}
        </ChakraAvatar.Fallback>
        <ChakraAvatar.Image
          src={src}
          srcSet={srcSet}
          loading={loading}
          alt=""
        />
        {children}
      </ChakraAvatar.Root>
    )
  }
)

export { AvatarGroup } from '@chakra-ui/react'
