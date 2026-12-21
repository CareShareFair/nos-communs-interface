import { BookingContractTemplateSource } from '@/graphql/api/generated'

import { externalDocumentPromptAfter } from '../externalDocumentPromptUtils'

const external = BookingContractTemplateSource.External

describe('externalDocumentPromptAfter', () => {
  it('offers the upload after confirming an external booking without a file', () => {
    expect(
      externalDocumentPromptAfter(
        'confirm',
        { documentSource: external, contract: undefined },
        true
      )
    ).toBe('upload')
    expect(
      externalDocumentPromptAfter(
        'confirm',
        {
          documentSource: external,
          contract: { id: '/c/1', generationStatus: 'awaiting_upload' },
        },
        true
      )
    ).toBe('upload')
  })

  it('points to the documents tab once the external file exists', () => {
    expect(
      externalDocumentPromptAfter(
        'confirm',
        {
          documentSource: external,
          contract: { id: '/c/1', generationStatus: 'ready' },
        },
        true
      )
    ).toBe('documentsTab')
  })

  it('never prompts on the borrower transition, another source or with the flag off', () => {
    const booking = { documentSource: external, contract: undefined }
    expect(externalDocumentPromptAfter('accept', booking, true)).toBeNull()
    expect(externalDocumentPromptAfter('confirm', booking, false)).toBeNull()
    expect(
      externalDocumentPromptAfter(
        'confirm',
        {
          documentSource: BookingContractTemplateSource.PlatformStandard,
          contract: undefined,
        },
        true
      )
    ).toBeNull()
    expect(externalDocumentPromptAfter('confirm', undefined, true)).toBeNull()
  })
})
