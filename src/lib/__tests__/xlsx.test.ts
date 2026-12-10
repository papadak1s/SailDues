import { describe, expect, it } from '@jest/globals';
import { buildXlsx, colName, crc32 } from '@/lib/xlsx';

// Reads the files back out of our stored (uncompressed) zip
function unzip(bytes: Uint8Array): Record<string, string> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: Record<string, string> = {};
  let p = 0;
  while (dv.getUint32(p, true) === 0x04034b50) {
    const size = dv.getUint32(p + 18, true);
    const nameLen = dv.getUint16(p + 26, true);
    const name = new TextDecoder().decode(bytes.slice(p + 30, p + 30 + nameLen));
    const data = bytes.slice(p + 30 + nameLen, p + 30 + nameLen + size);
    expect(crc32(data)).toBe(dv.getUint32(p + 14, true));
    out[name] = new TextDecoder().decode(data);
    p += 30 + nameLen + size;
  }
  return out;
}

describe('xlsx', () => {
  it('names columns like Excel', () => {
    expect(colName(0)).toBe('A');
    expect(colName(25)).toBe('Z');
    expect(colName(26)).toBe('AA');
  });

  it('computes the standard CRC32 check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('puts every value in its own column', () => {
    const bytes = buildXlsx(
      'Μέλη',
      [{ header: 'Α.Μ.', text: true }, { header: 'Ονοματεπώνυμο' }, { header: 'Τηλέφωνο', text: true }, { header: 'Υπόλοιπο', money: true }],
      [['001', 'Μαρία Κωνσταντίνου', '6900000000', 12.5]]
    );
    expect(bytes[0]).toBe(0x50); // "PK"
    const files = unzip(bytes);
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining(['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/styles.xml'])
    );
    const sheet = files['xl/worksheets/sheet1.xml'];
    expect(sheet).toContain('<c r="A2" t="inlineStr"><is><t xml:space="preserve">001</t>');
    expect(sheet).toContain('<c r="B2" t="inlineStr"><is><t xml:space="preserve">Μαρία Κωνσταντίνου</t>');
    expect(sheet).toContain('<c r="C2" t="inlineStr"><is><t xml:space="preserve">6900000000</t>');
    expect(sheet).toContain('<c r="D2" s="2"><v>12.5</v></c>'); // a real number with euro format
    expect(files['xl/workbook.xml']).toContain('name="Μέλη"');
  });

  it('escapes XML characters and skips empty cells', () => {
    const files = unzip(buildXlsx('x', [{ header: 'a' }, { header: 'b' }], [['<Tom & "Jerry">', null]]));
    const sheet = files['xl/worksheets/sheet1.xml'];
    expect(sheet).toContain('&lt;Tom &amp; &quot;Jerry&quot;&gt;');
    expect(sheet).not.toContain('r="B2"');
  });
});
