import React, { ReactNode } from 'react'

import { Button as CButton, ButtonProps } from '@/components/ui/button'
import { Link } from '@/routing'

export type Props = {
  link?: string
  linkState?: { from: { pathname: string } }
  children: ReactNode
} & ButtonProps

export const Button = ({ children, link, ...otherProps }: Props) => {
  if (link) {
    return (
      <CButton asChild {...otherProps}>
        <Link to={link}>{children}</Link>
      </CButton>
    )
  }

  return <CButton {...otherProps}>{children}</CButton>
}

export const PrimaryButton = ({ children, ...otherProps }: Props) => (
  <Button colorPalette="brand" {...otherProps}>
    {children}
  </Button>
)
export const InfoButton = ({ children, ...otherProps }: Props) => (
  <Button colorPalette="brand" {...otherProps}>
    {children}
  </Button>
)

export const SuccessButton = ({ children, ...otherProps }: Props) => (
  <Button colorPalette="green" {...otherProps}>
    {children}
  </Button>
)

export const DangerButton = ({ children, ...otherProps }: Props) => (
  <Button colorPalette="red" {...otherProps}>
    {children}
  </Button>
)

/**
 * A primary button that turns into a gradient on hover. The gradient is the whole point; the
 * resting state is not, and should be indistinguishable from {@link PrimaryButton}.
 *
 * It used to pin `bg` to `brand.400` while also setting `colorPalette="brand"`, which quietly
 * split the two halves of a filled button: the background came from the prop and the text from
 * the palette's `contrast`, derived for a different colour. That was invisible while every brand
 * step was a pale yellow and became a pale button beside saturated ones the day `solid` started
 * painting the colour an administrator actually picked.
 *
 * So the resting state is left to the palette, and only the hover is described here. `color` on
 * hover is `white` rather than the literal CSS `yellow` it carried: the gradient underneath runs
 * purple to pink in every theme, so the text on it is not the network's business.
 */
export const RainbowButton = ({
  children,
  colorPalette = 'brand',
  _hover = {
    bgGradient: 'to-l',
    gradientFrom: 'purple.400',
    gradientTo: 'pink.400',
    color: 'white',
    transform: 'translateY(2px)',
    boxShadow: 'lg',
  },
  ...otherProps
}: Props) => (
  <Button colorPalette={colorPalette} {...otherProps} _hover={_hover}>
    {children}
  </Button>
)

export const SubmitButton = ({
  bgGradient = 'to-r',
  gradientFrom = 'red.400',
  gradientTo = 'pink.400',
  children,
  color = 'white',
  _hover = {
    bgGradient: 'linear(to-r, red.400,pink.400)',
    boxShadow: 'xl',
  },
  type = 'submit',
  ...otherProps
}: Props) => (
  <Button
    {...{ bgGradient, gradientFrom, gradientTo, color, type }}
    {...otherProps}
    _hover={_hover}
  >
    {children}
  </Button>
)
