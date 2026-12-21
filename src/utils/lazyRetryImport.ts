import { reloadOnChunkError } from '@/utils/chunkErrors'

/**
 * Retries dynamic imports by forcing one hard reload when the chunk URL is stale.
 * This typically happens during rolling deploys when HTML and asset manifest are out of sync.
 */
export const lazyRetryImport = async <T>(
  importer: () => Promise<T>
): Promise<T> => {
  try {
    const module = await importer()
    return module
  } catch (error) {
    if (reloadOnChunkError(error)) {
      // A hard reload is scheduled; never resolve so nothing renders meanwhile.
      return new Promise<T>(() => {})
    }

    throw error
  }
}
