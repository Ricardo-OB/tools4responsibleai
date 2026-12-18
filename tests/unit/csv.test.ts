import { describe, expect, it } from 'vitest';
import { parseCsv } from '../../src/data/csv.ts';

describe('parseCsv', () => {
  it('parses simple rows', () => {
    expect(parseCsv('a,b,c\n1,2,3\n')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  it('keeps empty fields', () => {
    expect(parseCsv('a,,c\n,,\n1,,')).toEqual([
      ['a', '', 'c'],
      ['1', '', ''],
    ]);
  });

  it('handles quoted fields with separators, escaped quotes and line breaks', () => {
    const text = 'id,name,links\n6,"The ""big red button"", too late","https://a.example\n\nhttps://b.example"\n';
    expect(parseCsv(text)).toEqual([
      ['id', 'name', 'links'],
      ['6', 'The "big red button", too late', 'https://a.example\n\nhttps://b.example'],
    ]);
  });

  it('supports CRLF line endings, a BOM and a missing final newline', () => {
    expect(parseCsv('﻿a,b\r\n1,"x\r\ny"\r\n2,3')).toEqual([
      ['a', 'b'],
      ['1', 'x\r\ny'],
      ['2', '3'],
    ]);
  });

  it('skips blank lines', () => {
    expect(parseCsv('a,b\n\n1,2\n\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('rejects an unterminated quoted field', () => {
    expect(() => parseCsv('a,"b\n1,2')).toThrow(/unterminated/);
  });
});
