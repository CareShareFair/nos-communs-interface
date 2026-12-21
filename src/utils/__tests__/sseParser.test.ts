import { describe, expect, it } from 'vitest'

import { createSseParser, readSseStream, type SseEvent } from '../sseParser'

const parseChunks = (chunks: string[], end = true): SseEvent[] => {
  const events: SseEvent[] = []
  const parser = createSseParser((event) => events.push(event))
  chunks.forEach(parser.push)
  if (end) parser.end()
  return events
}

const streamOf = (bytes: Uint8Array, cuts: number[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      let start = 0
      for (const cut of [...cuts, bytes.length]) {
        controller.enqueue(bytes.slice(start, cut))
        start = cut
      }
      controller.close()
    },
  })

const STREAM =
  ': heartbeat\n\n' +
  'data: {"type":"turn.start","threadId":"t1"}\n\n' +
  'data: {"type":"text.delta","text":"Élodie a réservé"}\r\n\r\n' +
  ': ping\n' +
  'event: custom\ndata: line one\ndata: line two\n\n' +
  'data: {"type":"turn.done"}\n\n'

const EXPECTED = [
  '{"type":"turn.start","threadId":"t1"}',
  '{"type":"text.delta","text":"Élodie a réservé"}',
  'line one\nline two',
  '{"type":"turn.done"}',
]

describe('createSseParser', () => {
  it('reads whole events, joins data lines and skips heartbeats', () => {
    const events = parseChunks([STREAM])
    expect(events.map((event) => event.data)).toEqual(EXPECTED)
    expect(events[2].event).toBe('custom')
    expect(events[0].event).toBe('message')
  })

  it('gives the same events whatever character the stream is cut at', () => {
    for (let cut = 0; cut <= STREAM.length; cut++) {
      const events = parseChunks([STREAM.slice(0, cut), STREAM.slice(cut)])
      expect(events.map((event) => event.data)).toEqual(EXPECTED)
    }
  })

  it('survives a stream delivered one character at a time', () => {
    const events = parseChunks(STREAM.split(''))
    expect(events.map((event) => event.data)).toEqual(EXPECTED)
  })

  it('keeps a data line split across chunks (the useMercureSse bug)', () => {
    const events = parseChunks(['data: {"a":', '1}\n', '\n'], false)
    expect(events.map((event) => event.data)).toEqual(['{"a":1}'])
  })

  it('handles lone CR line endings, even split before a LF', () => {
    expect(parseChunks(['data: a\r\r']).map((e) => e.data)).toEqual(['a'])
    expect(parseChunks(['data: a\r', '\n\r', '\n']).map((e) => e.data)).toEqual(
      ['a']
    )
  })

  it('drops only one space after the colon and ignores comment-only events', () => {
    expect(
      parseChunks(['data:  two spaces\n\n', ':only a comment\n\n']).map(
        (e) => e.data
      )
    ).toEqual([' two spaces'])
  })

  it('dispatches a last event left without its blank line at the end', () => {
    expect(parseChunks(['data: last']).map((e) => e.data)).toEqual(['last'])
    expect(parseChunks(['data: last'], false)).toEqual([])
  })
})

describe('readSseStream', () => {
  it('decodes UTF-8 cut at every byte', async () => {
    const bytes = new TextEncoder().encode(STREAM)
    for (let cut = 0; cut <= bytes.length; cut++) {
      const events: SseEvent[] = []
      await readSseStream(streamOf(bytes, [cut]), (event) => events.push(event))
      expect(events.map((event) => event.data)).toEqual(EXPECTED)
    }
  })

  it('reads a stream delivered one byte at a time', async () => {
    const bytes = new TextEncoder().encode(STREAM)
    const cuts = Array.from({ length: bytes.length - 1 }, (_, i) => i + 1)
    const events: SseEvent[] = []
    await readSseStream(streamOf(bytes, cuts), (event) => events.push(event))
    expect(events.map((event) => event.data)).toEqual(EXPECTED)
  })
})
