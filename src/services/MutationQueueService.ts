export interface QueuedMutation<T = unknown> {
  id: string
  mutation: () => Promise<T>
  retries?: number
  maxRetries?: number
}

export interface MutationQueueOptions {
  concurrency?: number
  retryDelay?: number
  maxRetries?: number
}

export interface QueueProgress {
  total: number
  completed: number
  failed: number
  running: number
  pending: number
  percentage: number
}

export type QueueStatusListener = (progress: QueueProgress) => void

export class MutationQueueService {
  private queue: QueuedMutation[] = []
  private running: Set<string> = new Set()
  private completed: Set<string> = new Set()
  private failed: Set<string> = new Set()
  private listeners: Set<QueueStatusListener> = new Set()
  private isProcessing = false

  constructor(private options: MutationQueueOptions = {}) {
    this.options = {
      concurrency: 3,
      retryDelay: 1000,
      maxRetries: 2,
      ...options,
    }
  }

  public addMutation<T>(mutation: () => Promise<T>, id?: string): string {
    const mutationId = id || MutationQueueService.generateId()
    this.queue.push({
      id: mutationId,
      mutation,
      retries: 0,
      maxRetries: this.options.maxRetries,
    })
    return mutationId
  }

  public addMutations<T>(mutations: Array<() => Promise<T>>): string[] {
    return mutations.map((mutation) => this.addMutation(mutation))
  }

  public async processQueue(): Promise<void> {
    if (this.isProcessing) {
      return
    }

    this.isProcessing = true
    this.notifyListeners()

    try {
      while (this.queue.length > 0 || this.running.size > 0) {
        while (
          this.queue.length > 0 &&
          this.running.size < (this.options.concurrency || 3)
        ) {
          const mutation = this.queue.shift()!
          this.processMutation(mutation)
        }

        if (this.running.size > 0) {
          await new Promise<void>((resolve) => {
            setTimeout(resolve, 100)
          })
        }
      }
    } finally {
      this.isProcessing = false
      this.notifyListeners()
    }
  }

  private async processMutation(queuedMutation: QueuedMutation): Promise<void> {
    const { id, mutation, retries = 0, maxRetries = 2 } = queuedMutation

    this.running.add(id)
    this.notifyListeners()

    try {
      await mutation()
      this.running.delete(id)
      this.completed.add(id)
      this.notifyListeners()
    } catch {
      this.running.delete(id)

      if (retries < maxRetries) {
        setTimeout(() => {
          this.queue.push({
            ...queuedMutation,
            retries: retries + 1,
          })
        }, this.options.retryDelay || 1000)
      } else {
        this.failed.add(id)
      }

      this.notifyListeners()
    }
  }

  public getProgress(): QueueProgress {
    const total =
      this.queue.length +
      this.running.size +
      this.completed.size +
      this.failed.size
    const completed = this.completed.size
    const failed = this.failed.size
    const running = this.running.size
    const pending = this.queue.length
    const percentage =
      total > 0 ? Math.round(((completed + failed) / total) * 100) : 0

    return {
      total,
      completed,
      failed,
      running,
      pending,
      percentage,
    }
  }

  public onProgressChange(listener: QueueStatusListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public reset(): void {
    this.queue = []
    this.running.clear()
    this.completed.clear()
    this.failed.clear()
    this.isProcessing = false
    this.notifyListeners()
  }

  public isActive(): boolean {
    return this.isProcessing || this.running.size > 0 || this.queue.length > 0
  }

  private notifyListeners(): void {
    const progress = this.getProgress()
    for (const listener of this.listeners) listener(progress)
  }

  private static generateId(): string {
    return `mutation_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
  }
}

export const mutationQueueService = new MutationQueueService()
