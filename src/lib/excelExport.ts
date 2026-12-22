/**
 * Gerador de planilhas Excel (.xlsx) nativo em puro TypeScript/JavaScript
 * Gera o formato OpenXML standard (.xlsx / zip) sem depender de pacotes externos.
 * Utiliza o formato ZIP PK standard + arquivos XML base para compatibilidade direta
 * com Microsoft Excel, Microsoft Access (Assistente de Importação de Planilhas),
 * LibreOffice e Google Sheets.
 */

function escapeXml(unsafe: string | number | boolean | null | undefined): string {
  if (unsafe === null || unsafe === undefined) return ''
  const str = String(unsafe)
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export interface SheetData {
  name: string
  headers: string[]
  rows: (string | number | boolean | null | undefined)[][]
}

// CRC32 table & implementation for valid ZIP file creation
const CRC_TABLE = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let c = i
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[i] = c
}

function crc32(buf: Uint8Array): number {
  let crc = -1
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ -1) >>> 0
}

interface ZipEntry {
  name: string
  data: Uint8Array
}

function buildZip(entries: ZipEntry[]): Uint8Array {
  const fileHeaders: Uint8Array[] = []
  const centralDirs: Uint8Array[] = []
  let offset = 0

  const encoder = new TextEncoder()

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name)
    const dataBytes = entry.data
    const crc = crc32(dataBytes)
    const size = dataBytes.length

    // Local file header (30 bytes + name length)
    const localHeader = new Uint8Array(30 + nameBytes.length)
    const view = new DataView(localHeader.buffer)
    view.setUint32(0, 0x04034b50, true) // signature
    view.setUint16(4, 20, true) // version needed
    view.setUint16(6, 0, true) // general purpose bit flag
    view.setUint16(8, 0, true) // compression method (0 = store)
    view.setUint16(10, 0, true) // last mod time
    view.setUint16(12, 0, true) // last mod date
    view.setUint32(14, crc, true) // crc-32
    view.setUint32(18, size, true) // compressed size
    view.setUint32(22, size, true) // uncompressed size
    view.setUint16(26, nameBytes.length, true) // filename length
    view.setUint16(28, 0, true) // extra field length
    localHeader.set(nameBytes, 30)

    fileHeaders.push(localHeader)
    fileHeaders.push(dataBytes)

    // Central directory file header (46 bytes + name length)
    const cdHeader = new Uint8Array(46 + nameBytes.length)
    const cdView = new DataView(cdHeader.buffer)
    cdView.setUint32(0, 0x02014b50, true) // signature
    cdView.setUint16(4, 20, true) // version made by
    cdView.setUint16(6, 20, true) // version needed
    cdView.setUint16(8, 0, true) // bit flag
    cdView.setUint16(10, 0, true) // compression method
    cdView.setUint16(12, 0, true) // mod time
    cdView.setUint16(14, 0, true) // mod date
    cdView.setUint32(16, crc, true) // crc-32
    cdView.setUint32(20, size, true) // compressed size
    cdView.setUint32(24, size, true) // uncompressed size
    cdView.setUint16(28, nameBytes.length, true) // file name length
    cdView.setUint16(30, 0, true) // extra field length
    cdView.setUint16(32, 0, true) // comment length
    cdView.setUint16(34, 0, true) // disk number start
    cdView.setUint16(36, 0, true) // internal file attributes
    cdView.setUint32(38, 0, true) // external file attributes
    cdView.setUint32(42, offset, true) // relative offset of local header
    cdHeader.set(nameBytes, 46)

    centralDirs.push(cdHeader)

    offset += localHeader.length + size
  }

  const centralDirStart = offset
  let centralDirSize = 0
  for (const cd of centralDirs) {
    centralDirSize += cd.length
  }

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22)
  const eocdView = new DataView(eocd.buffer)
  eocdView.setUint32(0, 0x06054b50, true) // signature
  eocdView.setUint16(4, 0, true) // disk number
  eocdView.setUint16(6, 0, true) // disk with start of central directory
  eocdView.setUint16(8, entries.length, true) // total entries this disk
  eocdView.setUint16(10, entries.length, true) // total entries
  eocdView.setUint32(12, centralDirSize, true) // size of central directory
  eocdView.setUint32(16, centralDirStart, true) // offset of start of central directory
  eocdView.setUint16(20, 0, true) // comment length

  // Assemble full zip
  const totalLength = offset + centralDirSize + eocd.length
  const zipBuf = new Uint8Array(totalLength)
  let pos = 0
  for (const fh of fileHeaders) {
    zipBuf.set(fh, pos)
    pos += fh.length
  }
  for (const cd of centralDirs) {
    zipBuf.set(cd, pos)
    pos += cd.length
  }
  zipBuf.set(eocd, pos)

  return zipBuf
}

function buildSheetXml(sheet: SheetData): string {
  let xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
  xml += `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n`
  xml += `  <sheetData>\n`

  // Row 1: Headers
  xml += `    <row r="1">\n`
  sheet.headers.forEach((h, colIndex) => {
    const colLetter = getColumnLetter(colIndex + 1)
    xml += `      <c r="${colLetter}1" t="inlineStr"><is><t>${escapeXml(h)}</t></is></c>\n`
  })
  xml += `    </row>\n`

  // Data rows
  sheet.rows.forEach((row, rowIndex) => {
    const r = rowIndex + 2
    xml += `    <row r="${r}">\n`
    row.forEach((val, colIndex) => {
      const colLetter = getColumnLetter(colIndex + 1)
      if (val === null || val === undefined || val === '') {
        return
      }
      if (typeof val === 'number' && !Number.isNaN(val)) {
        xml += `      <c r="${colLetter}${r}"><v>${val}</v></c>\n`
      } else if (typeof val === 'boolean') {
        xml += `      <c r="${colLetter}${r}" t="b"><v>${val ? 1 : 0}</v></c>\n`
      } else {
        xml += `      <c r="${colLetter}${r}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>\n`
      }
    })
    xml += `    </row>\n`
  })

  xml += `  </sheetData>\n`
  xml += `</worksheet>`
  return xml
}

function getColumnLetter(colNumber: number): string {
  let temp: number
  let letter = ''
  while (colNumber > 0) {
    temp = (colNumber - 1) % 26
    letter = String.fromCharCode(temp + 65) + letter
    colNumber = Math.floor((colNumber - temp) / 26)
  }
  return letter
}

export function generateExcelWorkbook(sheets: SheetData[]): Uint8Array {
  const encoder = new TextEncoder()
  const entries: ZipEntry[] = []

  // [Content_Types].xml
  let contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
  contentTypes += `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n`
  contentTypes += `  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n`
  contentTypes += `  <Default Extension="xml" ContentType="application/xml"/>\n`
  contentTypes += `  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>\n`
  sheets.forEach((_, idx) => {
    contentTypes += `  <Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>\n`
  })
  contentTypes += `</Types>`
  entries.push({ name: '[Content_Types].xml', data: encoder.encode(contentTypes) })

  // _rels/.rels
  const rels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n` +
    `  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>\n` +
    `</Relationships>`
  entries.push({ name: '_rels/.rels', data: encoder.encode(rels) })

  // xl/_rels/workbook.xml.rels
  let wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
  wbRels += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`
  sheets.forEach((_, idx) => {
    wbRels += `  <Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>\n`
  })
  wbRels += `</Relationships>`
  entries.push({ name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(wbRels) })

  // xl/workbook.xml
  let workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
  workbook += `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">\n`
  workbook += `  <sheets>\n`
  sheets.forEach((sheet, idx) => {
    workbook += `    <sheet name="${escapeXml(sheet.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>\n`
  })
  workbook += `  </sheets>\n`
  workbook += `</workbook>`
  entries.push({ name: 'xl/workbook.xml', data: encoder.encode(workbook) })

  // Worksheets
  sheets.forEach((sheet, idx) => {
    const sheetXml = buildSheetXml(sheet)
    entries.push({ name: `xl/worksheets/sheet${idx + 1}.xml`, data: encoder.encode(sheetXml) })
  })

  return buildZip(entries)
}

export function downloadXlsxFile(sheets: SheetData[], filename = 'gestao_comercial_access.xlsx') {
  const zipBytes = generateExcelWorkbook(sheets)
  const blob = new Blob([zipBytes as unknown as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
