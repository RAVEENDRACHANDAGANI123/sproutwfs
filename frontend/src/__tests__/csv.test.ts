import { describe, expect, it } from 'vitest';
import { buildCsvContent } from '@/lib/csv';

describe('buildCsvContent', () => {
  it('formats headers and escapes commas, quotes, and newlines per RFC 4180', () => {
    const csv = buildCsvContent(
      ['Name', 'Notes'],
      [
        ['Alice, Bob', 'Said "Hello"'],
        ['Charlie', 'Line1\nLine2'],
      ]
    );

    expect(csv).toBe(
      'Name,Notes\r\n"Alice, Bob","Said ""Hello"""\r\nCharlie,"Line1\nLine2"'
    );
  });
});
