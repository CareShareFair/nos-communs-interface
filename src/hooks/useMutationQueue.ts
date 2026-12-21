import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  MutationQueueOptions,
  MutationQueueService,
  mutationQueueService,
  QueueProgress,
} from '../services/MutationQueueService'

export interface UseMutationQueueReturn {
  progress: QueueProgress
  isActive: boolean
  addMutation: <T>(mutation: () => Promise<T>, id?: string) => string
  addMutations: <T>(mutations: Array<() => Promise<T>>) => string[]
  processQueue: () => Promise<void>
  reset: () => void
}

export const useMutationQueue = (
  options?: MutationQueueOptions
): UseMutationQueueReturn => {
  const queueService = useMemo(
    () => (options ? new MutationQueueService(options) : mutationQueueService),
    [options]
  )

  const [progress, setProgress] = useState<QueueProgress>({
    total: 0,
    completed: 0,
    failed: 0,
    running: 0,
    pending: 0,
    percentage: 0,
  })

  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    const unsubscribe = queueService.onProgressChange((newProgress) => {
      setProgress(newProgress)
      setIsActive(queueService.isActive())
    })

    setProgress(queueService.getProgress())
    setIsActive(queueService.isActive())

    return unsubscribe
  }, [queueService])

  const addMutation = useCallback(
    <T>(mutation: () => Promise<T>, id?: string): string => {
      return queueService.addMutation(mutation, id)
    },
    [queueService]
  )

  const addMutations = useCallback(
    <T>(mutations: Array<() => Promise<T>>): string[] => {
      return queueService.addMutations(mutations)
    },
    [queueService]
  )

  const processQueue = useCallback(async (): Promise<void> => {
    return queueService.processQueue()
  }, [queueService])

  const reset = useCallback((): void => {
    queueService.reset()
  }, [queueService])

  return {
    progress,
    isActive,
    addMutation,
    addMutations,
    processQueue,
    reset,
  }
}
