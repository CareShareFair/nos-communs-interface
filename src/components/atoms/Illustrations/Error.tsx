import { Center, Icon } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { FaExclamationTriangle } from 'react-icons/fa'

const wobble = keyframes`
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-6deg); }
  75% { transform: rotate(6deg); }
`

export const Error = () => {
  return (
    <Center w="full" h="full">
      <Icon
        as={FaExclamationTriangle}
        color="red.400"
        boxSize="50%"
        animation={`${wobble} 2s ease-in-out infinite`}
      />
    </Center>
  )
}
