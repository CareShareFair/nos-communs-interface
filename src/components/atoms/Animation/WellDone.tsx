import { Center, Icon } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { FaCheckCircle } from 'react-icons/fa'

const pop = keyframes`
  0% { transform: scale(0); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); }
`

export const WellDone = () => {
  return (
    <Center w="full" h="full">
      <Icon
        as={FaCheckCircle}
        color="green.400"
        boxSize="50%"
        animation={`${pop} 0.5s ease-out`}
      />
    </Center>
  )
}
