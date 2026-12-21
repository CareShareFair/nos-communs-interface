/**
 * A pure parser for `text/event-stream` (the WHATWG "server-sent events" format), fed with text
 * chunks cut anywhere by the network.
 *
 * - a field line may arrive in several chunks: nothing is read before its line ends;
 * - `data:` lines of one event are joined with "\n", and one space after the colon is dropped;
 * - a blank line dispatches the event (if it carries data);
 * - lines starting with ":" are comments (heartbeats) and are ignored;
 * - lines end with "\n", "\r\n" or "\r" (a "\r" ending a chunk waits for a possible "\n").
 */

export interface SseEvent {
  readonly data: string
  /** The `event:` field, `message` when absent. */
  readonly event: string
  readonly id: string | null
}

export interface SseParser {
  /** Feeds decoded text. */
  push: (chunk: string) => void
  /**
   * Ends the stream. An event left without its blank line is dispatched anyway (the spec drops
   * it): a server closing right after its last `data:` line must not lose it.
   */
  end: () => void
}

export function createSseParser(onEvent: (event: SseEvent) => void): SseParser {
  let buffer = ''
  let dataLines: string[] = []
  let eventName = ''
  let lastId: string | null = null
  let hasData = false

  const dispatch = () => {
    if (hasData) {
      onEvent({
        data: dataLines.join('\n'),
        event: eventName || 'message',
        id: lastId,
      })
    }
    dataLines = []
    eventName = ''
    hasData = false
  }

  const readLine = (line: string) => {
    if (line === '') {
      dispatch()
      return
    }
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    switch (field) {
      case 'data':
        dataLines.push(value)
        hasData = true
        break
      case 'event':
        eventName = value
        break
      case 'id':
        if (!value.includes('\0')) lastId = value
        break
      default:
        // `retry` and unknown fields are of no use to a fetch-based reader.
        break
    }
  }

  const drain = (final: boolean) => {
    let start = 0
    for (let index = 0; index < buffer.length; index++) {
      const char = buffer[index]
      if (char !== '\n' && char !== '\r') continue
      if (char === '\r' && index === buffer.length - 1 && !final) break
      readLine(buffer.slice(start, index))
      if (char === '\r' && buffer[index + 1] === '\n') index++
      start = index + 1
    }
    buffer = buffer.slice(start)
  }

  return {
    push: (chunk) => {
      buffer += chunk
      drain(false)
    },
    end: () => {
      drain(true)
      if (buffer !== '') readLine(buffer)
      buffer = ''
      dispatch()
    },
  }
}

/**
 * Reads a byte stream to its end through the parser. UTF-8 sequences cut between two chunks
 * are decoded once whole. Resolves when the stream ends; rejects when it is aborted.
 */
export async function readSseStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: SseEvent) => void
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  const parser = createSseParser(onEvent)
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      parser.push(decoder.decode(value, { stream: true }))
    }
    parser.push(decoder.decode())
    parser.end()
  } finally {
    reader.releaseLock()
  }
}
