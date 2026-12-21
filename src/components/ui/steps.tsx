import { Box, Steps as ChakraSteps } from '@chakra-ui/react'
import * as React from 'react'
import { LuCheck } from 'react-icons/lu'

import { Tooltip } from './tooltip'

interface StepInfoProps {
  title?: React.ReactNode
  description?: React.ReactNode
}

export interface StepsItemProps
  extends Omit<ChakraSteps.ItemProps, 'title'>, StepInfoProps {
  completedIcon?: React.ReactNode
  icon?: React.ReactNode
  tooltipContent?: React.ReactNode
  /**
   * Nos Communs : cache le titre de l'étape sous ce point de rupture (ex. 'md').
   * Sur téléphone, une barre de 5 étapes titrées est plus large que l'écran et
   * élargit toute la page ; le formulaire affiche alors « Étape x sur n » à part.
   */
  titleHideBelow?: 'sm' | 'md' | 'lg'
}

export const StepsItem = React.forwardRef<HTMLDivElement, StepsItemProps>(
  (props, ref) => {
    const {
      title,
      description,
      completedIcon,
      icon,
      tooltipContent,
      titleHideBelow,
      ...rest
    } = props

    const trigger = (
      <ChakraSteps.Trigger>
        <ChakraSteps.Indicator>
          <ChakraSteps.Status
            complete={completedIcon || <LuCheck />}
            incomplete={icon || <ChakraSteps.Number />}
          />
        </ChakraSteps.Indicator>
        {titleHideBelow ? (
          <Box hideBelow={titleHideBelow}>
            <StepInfo title={title} description={description} />
          </Box>
        ) : (
          <StepInfo title={title} description={description} />
        )}
      </ChakraSteps.Trigger>
    )

    return (
      <ChakraSteps.Item {...rest} ref={ref}>
        {tooltipContent ? (
          <Tooltip content={tooltipContent} showArrow openDelay={300}>
            {trigger}
          </Tooltip>
        ) : (
          trigger
        )}
        <ChakraSteps.Separator />
      </ChakraSteps.Item>
    )
  }
)

const StepInfo = (props: StepInfoProps) => {
  const { title, description } = props

  if (title && description) {
    return (
      <Box>
        <ChakraSteps.Title>{title}</ChakraSteps.Title>
        <ChakraSteps.Description>{description}</ChakraSteps.Description>
      </Box>
    )
  }

  return (
    <>
      {title && <ChakraSteps.Title>{title}</ChakraSteps.Title>}
      {description && (
        <ChakraSteps.Description>{description}</ChakraSteps.Description>
      )}
    </>
  )
}

interface StepsIndicatorProps {
  completedIcon: React.ReactNode
  icon?: React.ReactNode
}

export const StepsIndicator = React.forwardRef<
  HTMLDivElement,
  StepsIndicatorProps
>((props, ref) => {
  const { icon = <ChakraSteps.Number />, completedIcon } = props
  return (
    <ChakraSteps.Indicator ref={ref}>
      <ChakraSteps.Status complete={completedIcon} incomplete={icon} />
    </ChakraSteps.Indicator>
  )
})

export const StepsList = ChakraSteps.List
export const StepsRoot = ChakraSteps.Root
export const StepsContent = ChakraSteps.Content
export const StepsCompletedContent = ChakraSteps.CompletedContent

export const StepsNextTrigger = ChakraSteps.NextTrigger
export const StepsPrevTrigger = ChakraSteps.PrevTrigger
