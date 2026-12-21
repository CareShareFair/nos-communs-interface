import { ImageParser } from './ValueParsers'

describe('ImageParser', () => {
  let parser: ImageParser

  beforeEach(() => {
    parser = new ImageParser()
  })

  describe('parseImages with different separators', () => {
    const columnMapping = { '0': 'images' }

    test('should parse URLs separated by comma and space', () => {
      const rowData = ['https://site.com, https://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should parse URLs separated by comma only', () => {
      const rowData = ['https://site.com,https://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should parse URLs separated by space only', () => {
      const rowData = ['https://site.com https://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should parse URLs separated by comma and tab', () => {
      const rowData = ['https://site.com,\thttps://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should parse URLs separated by tab only', () => {
      const rowData = ['https://site.com\thttps://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should parse multiple URLs with mixed separators', () => {
      const rowData = [
        'https://site1.com, https://site2.com;https://site3.com\thttps://site4.com|https://site5.com',
      ]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'https://site1.com',
        'https://site2.com',
        'https://site3.com',
        'https://site4.com',
        'https://site5.com',
      ])
    })

    test('should handle Google Drive URLs with parameters', () => {
      const rowData = [
        'https://drive.google.com/file/d/1Huev-WrgL-cTVGLaG3eWluoXXZ7O6kWY/view?usp=sharing,https://drive.google.com/file/d/1gC7o7vF6wJx-zX6Zh0eSzNmOOqhefN4h/view?usp=drive_link',
      ]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'https://drive.google.com/file/d/1Huev-WrgL-cTVGLaG3eWluoXXZ7O6kWY/view?usp=sharing',
        'https://drive.google.com/file/d/1gC7o7vF6wJx-zX6Zh0eSzNmOOqhefN4h/view?usp=drive_link',
      ])
    })

    test('should handle multiple URLs with protocols close together', () => {
      const rowData = ['https://site1.com,https://site2.com https://site3.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'https://site1.com',
        'https://site2.com',
        'https://site3.com',
      ])
    })

    test('should handle internal material image paths', () => {
      const rowData = ['/material_images/abc123, /material_images/def456']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        '/material_images/abc123',
        '/material_images/def456',
      ])
    })

    test('should filter out invalid URLs', () => {
      const rowData = [
        'https://valid.com, invalid-url, ftp://not-allowed.com, https://valid2.com',
      ]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://valid.com', 'https://valid2.com'])
    })

    test('should handle empty and null values', () => {
      expect(parser.parseImages([''], columnMapping)).toEqual([])
      expect(parser.parseImages([null], columnMapping)).toEqual([])
      expect(parser.parseImages([undefined], columnMapping)).toEqual([])
    })

    test('should handle URLs with quotes', () => {
      const rowData = ['"https://site1.com", \'https://site2.com\'']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site1.com', 'https://site2.com'])
    })

    test('should respect maxImages limit', () => {
      const limitedParser = new ImageParser(2)
      const rowData = [
        'https://site1.com, https://site2.com, https://site3.com, https://site4.com',
      ]
      const result = limitedParser.parseImages(rowData, columnMapping)

      expect(result).toHaveLength(2)
      expect(result).toEqual(['https://site1.com', 'https://site2.com'])
    })

    test('should remove duplicate URLs', () => {
      const rowData = ['https://site.com, https://site.com, https://site2.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://site.com', 'https://site2.com'])
    })

    test('should handle newline separators', () => {
      const rowData = [
        'https://site1.com\nhttps://site2.com\nhttps://site3.com',
      ]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'https://site1.com',
        'https://site2.com',
        'https://site3.com',
      ])
    })

    test('should handle single URL without separators', () => {
      const rowData = ['https://single-site.com']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual(['https://single-site.com'])
    })

    test('should parse a single data URL (jpeg base64)', () => {
      const b64 =
        '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAG/AP/Z'
      const rowData = [`data:image/jpeg;base64,${b64}`]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([`data:image/jpeg;base64,${b64}`])
    })

    test('should parse data URL followed by https URL', () => {
      const rowData = [
        'data:image/png;base64,iVBORw0KGgo=,https://example.com/a.jpg',
      ]
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'data:image/png;base64,iVBORw0KGgo=',
        'https://example.com/a.jpg',
      ])
    })

    test('should parse two data URLs in one cell', () => {
      const rowData = ['data:image/png;base64,AAA data:image/png;base64,BBB']
      const result = parser.parseImages(rowData, columnMapping)

      expect(result).toEqual([
        'data:image/png;base64,AAA',
        'data:image/png;base64,BBB',
      ])
    })
  })
})
