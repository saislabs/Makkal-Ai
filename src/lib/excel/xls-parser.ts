/**
 * MAKKAL AI - Bounded Pure-TypeScript Legacy .xls (OLE2 BIFF8 & SpreadsheetML XML) Parser
 * Zero external binary/CVE dependencies; supports Tamil UTF-16LE strings, multiline cells,
 * strict memory/sector bounds, and automatic VBA macro rejection.
 */

const OLE2_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const MAX_XLS_SECTORS = 20000;
const MAX_XLS_ROWS = 2000;
const MAX_XLS_COLS = 100;
const MAX_XLS_SST_STRINGS = 50000;

export function isOle2Magic(buffer: Buffer): boolean {
  if (buffer.length < 8) return false;
  return OLE2_SIGNATURE.every((b, idx) => buffer[idx] === b);
}

export function isSpreadsheetMlXml(buffer: Buffer): boolean {
  const head = buffer.subarray(0, Math.min(buffer.length, 1024)).toString("utf8").replace(/^\uFEFF/, "").trimStart();
  return (
    (head.startsWith("<?xml") || head.startsWith("<Workbook")) &&
    head.includes("<Workbook") &&
    head.includes("<Worksheet")
  );
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function parseSpreadsheetMlXml(buffer: Buffer): { matrix: (string | number)[][]; hasMacros: boolean } {
  const xml = buffer.toString("utf8").replace(/^\uFEFF/, "");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new Error("XML spreadsheet contains prohibited DOCTYPE/ENTITY declarations.");
  }
  if (/<script\b/i.test(xml)) {
    return { matrix: [], hasMacros: true };
  }

  const wsMatch = xml.match(/<Worksheet\b[\s\S]*?<\/Worksheet>/i);
  if (!wsMatch) return { matrix: [], hasMacros: false };

  const matrix: (string | number)[][] = [];
  const rowRegex = /<Row\b([^>]*)>([\s\S]*?)<\/Row>/gi;
  let rowMatch: RegExpExecArray | null;
  let rowCursor = 0;

  while ((rowMatch = rowRegex.exec(wsMatch[0])) !== null) {
    if (matrix.length >= MAX_XLS_ROWS) {
      throw new Error("XLS XML row count exceeds safe limit.");
    }
    const rowAttrs = rowMatch[1] || "";
    const rowIdxAttr = rowAttrs.match(/ss:Index="(\d+)"/i);
    if (rowIdxAttr) {
      const targetIdx = Math.max(0, Number.parseInt(rowIdxAttr[1], 10) - 1);
      while (rowCursor < targetIdx && matrix.length < MAX_XLS_ROWS) {
        matrix.push([]);
        rowCursor++;
      }
    }

    const rowValues: (string | number)[] = [];
    const cellRegex = /<Cell\b([^>]*)>([\s\S]*?)<\/Cell>/gi;
    let cellMatch: RegExpExecArray | null;
    let colCursor = 0;

    while ((cellMatch = cellRegex.exec(rowMatch[2])) !== null) {
      if (colCursor >= MAX_XLS_COLS) break;
      const cellAttrs = cellMatch[1] || "";
      const cellIdxAttr = cellAttrs.match(/ss:Index="(\d+)"/i);
      if (cellIdxAttr) {
        const targetCol = Math.max(0, Number.parseInt(cellIdxAttr[1], 10) - 1);
        while (colCursor < targetCol && colCursor < MAX_XLS_COLS) {
          rowValues.push("");
          colCursor++;
        }
      }

      const dataMatch = cellMatch[2].match(/<Data\b([^>]*)>([\s\S]*?)<\/Data>/i);
      if (dataMatch) {
        const isNum = /ss:Type="Number"/i.test(dataMatch[1] || "");
        const decoded = decodeXmlEntities(dataMatch[2]).trim();
        if (isNum && decoded !== "" && Number.isFinite(Number(decoded))) {
          rowValues.push(Number(decoded));
        } else {
          rowValues.push(decoded);
        }
      } else {
        rowValues.push("");
      }
      colCursor++;
    }

    matrix.push(rowValues);
    rowCursor++;
  }

  return { matrix, hasMacros: false };
}

function readSectorChain(
  buffer: Buffer,
  startSector: number,
  fat: number[],
  sectorSize: number,
  maxBytes: number
): Buffer {
  const chunks: Buffer[] = [];
  const visited = new Set<number>();
  let sec = startSector;
  let total = 0;

  while (sec >= 0 && sec < fat.length && sec !== 0xfffffffe && sec !== 0xffffffff) {
    if (visited.has(sec) || visited.size > MAX_XLS_SECTORS) {
      throw new Error("Corrupted OLE2 FAT sector chain detected.");
    }
    visited.add(sec);
    const offset = 512 + sec * sectorSize;
    if (offset + sectorSize > buffer.length) break;
    chunks.push(buffer.subarray(offset, offset + sectorSize));
    total += sectorSize;
    if (total > maxBytes) {
      throw new Error("OLE2 stream exceeds maximum safe size.");
    }
    sec = fat[sec]!;
  }

  return Buffer.concat(chunks);
}

function decodeRkNumber(rk: number): number {
  const div100 = (rk & 0x01) !== 0;
  const isInt = (rk & 0x02) !== 0;
  let value: number;
  if (isInt) {
    value = rk >> 2;
  } else {
    const buf = Buffer.alloc(8);
    buf.writeUInt32LE(0, 0);
    buf.writeUInt32LE(rk & 0xfffffffc, 4);
    value = buf.readDoubleLE(0);
  }
  return div100 ? value / 100 : value;
}

function readBiff8Records(stream: Buffer): Array<{ id: number; data: Buffer }> {
  const records: Array<{ id: number; data: Buffer }> = [];
  let pos = 0;
  while (pos + 4 <= stream.length) {
    const id = stream.readUInt16LE(pos);
    const len = stream.readUInt16LE(pos + 2);
    pos += 4;
    if (pos + len > stream.length) break;
    records.push({ id, data: stream.subarray(pos, pos + len) });
    pos += len;
  }
  return records;
}

function parseSstStrings(
  records: Array<{ id: number; data: Buffer }>,
  startIndex: number
): string[] {
  const sstRec = records[startIndex]!;
  if (sstRec.data.length < 8) return [];
  const uniqueCount = Math.min(sstRec.data.readUInt32LE(4), MAX_XLS_SST_STRINGS);

  // Build logical chunk sequence (initial SST payload after 8-byte header + any following CONTINUE 0x003C records)
  const chunks: Buffer[] = [sstRec.data.subarray(8)];
  for (let i = startIndex + 1; i < records.length && records[i]!.id === 0x003c; i++) {
    chunks.push(records[i]!.data);
  }

  let chunkIdx = 0;
  let offset = 0;

  const ensureBytes = (n: number): boolean => {
    while (chunkIdx < chunks.length && offset >= chunks[chunkIdx]!.length) {
      chunkIdx++;
      offset = 0;
    }
    return chunkIdx < chunks.length && offset + n <= chunks[chunkIdx]!.length;
  };

  const readU8 = (): number => {
    while (chunkIdx < chunks.length && offset >= chunks[chunkIdx]!.length) {
      chunkIdx++;
      offset = 0;
    }
    return chunks[chunkIdx]![offset++]!;
  };

  const readU16 = (): number => {
    const lo = readU8();
    const hi = readU8();
    return lo | (hi << 8);
  };

  const readU32 = (): number => {
    const b0 = readU8();
    const b1 = readU8();
    const b2 = readU8();
    const b3 = readU8();
    return (b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) >>> 0;
  };

  const strings: string[] = [];

  for (let s = 0; s < uniqueCount; s++) {
    if (!ensureBytes(3)) break;
    const cch = readU16();
    let flags = readU8();
    const isRich = (flags & 0x08) !== 0;
    const isExt = (flags & 0x04) !== 0;
    let isUnicode = (flags & 0x01) !== 0;

    const rtCount = isRich ? readU16() : 0;
    const extLen = isExt ? readU32() : 0;

    let charsRemaining = cch;
    let out = "";

    while (charsRemaining > 0 && chunkIdx < chunks.length) {
      if (offset >= chunks[chunkIdx]!.length) {
        chunkIdx++;
        offset = 0;
        if (chunkIdx >= chunks.length) break;
        // CONTINUE record starts with a 1-byte encoding flag for split strings
        const contFlag = chunks[chunkIdx]![offset++]!;
        isUnicode = (contFlag & 0x01) !== 0;
      }

      const bytesAvail = chunks[chunkIdx]!.length - offset;
      const charSize = isUnicode ? 2 : 1;
      const charsPossible = Math.floor(bytesAvail / charSize);
      const takeChars = Math.min(charsRemaining, charsPossible);

      if (takeChars <= 0) break;

      const byteCount = takeChars * charSize;
      const slice = chunks[chunkIdx]!.subarray(offset, offset + byteCount);
      out += isUnicode ? slice.toString("utf16le") : slice.toString("latin1");
      offset += byteCount;
      charsRemaining -= takeChars;
    }

    // Skip formatting runs & phonetic extension bytes across chunk boundaries
    let skipBytes = rtCount * 4 + extLen;
    while (skipBytes > 0 && chunkIdx < chunks.length) {
      const avail = chunks[chunkIdx]!.length - offset;
      if (avail >= skipBytes) {
        offset += skipBytes;
        skipBytes = 0;
      } else {
        skipBytes -= avail;
        chunkIdx++;
        offset = 0;
      }
    }

    strings.push(out.trim());
  }

  return strings;
}

function parseOle2Biff8(buffer: Buffer): { matrix: (string | number)[][]; hasMacros: boolean } {
  if (buffer.length < 512) {
    throw new Error("Invalid XLS file header.");
  }

  const sectorShift = buffer.readUInt16LE(30);
  const sectorSize = 1 << sectorShift;
  if (sectorSize !== 512 && sectorSize !== 4096) {
    throw new Error("Unsupported OLE2 sector size.");
  }

  const numFatSectors = buffer.readUInt32LE(44);
  const firstDirSector = buffer.readInt32LE(48);
  const firstMiniFatSector = buffer.readInt32LE(60);
  const firstDifatSector = buffer.readInt32LE(68);

  if (numFatSectors > 2000) {
    throw new Error("XLS FAT sector count exceeds safe limit.");
  }

  const fatSectorIds: number[] = [];
  for (let i = 0; i < 109 && fatSectorIds.length < numFatSectors; i++) {
    const sid = buffer.readInt32LE(76 + i * 4);
    if (sid >= 0) fatSectorIds.push(sid);
  }

  let difatSec = firstDifatSector;
  let difatVisited = 0;
  while (difatSec >= 0 && fatSectorIds.length < numFatSectors && difatVisited < 100) {
    difatVisited++;
    const secOff = 512 + difatSec * sectorSize;
    if (secOff + sectorSize > buffer.length) break;
    const entriesPerSec = sectorSize / 4 - 1;
    for (let i = 0; i < entriesPerSec && fatSectorIds.length < numFatSectors; i++) {
      const sid = buffer.readInt32LE(secOff + i * 4);
      if (sid >= 0) fatSectorIds.push(sid);
    }
    difatSec = buffer.readInt32LE(secOff + entriesPerSec * 4);
  }

  const fat: number[] = [];
  for (const sid of fatSectorIds) {
    const secOff = 512 + sid * sectorSize;
    if (secOff + sectorSize > buffer.length) break;
    for (let i = 0; i < sectorSize; i += 4) {
      fat.push(buffer.readInt32LE(secOff + i));
    }
  }

  const dirStream = readSectorChain(buffer, firstDirSector, fat, sectorSize, 2 * 1024 * 1024);
  let workbookStartSector = -1;
  let workbookSize = 0;
  let rootStartSector = -1;
  let rootSize = 0;

  for (let pos = 0; pos + 128 <= dirStream.length; pos += 128) {
    const nameLen = dirStream.readUInt16LE(pos + 64);
    const entryType = dirStream.readUInt8(pos + 66);
    if (entryType === 0 || nameLen < 2 || nameLen > 64) continue;
    const name = dirStream
      .subarray(pos, pos + nameLen - 2)
      .toString("utf16le")
      .toLowerCase();

    if (name === "vba" || name.includes("_vba_project") || name === "macros") {
      return { matrix: [], hasMacros: true };
    }

    const startSector = dirStream.readInt32LE(pos + 116);
    const size = dirStream.readUInt32LE(pos + 120);

    if (entryType === 5) {
      rootStartSector = startSector;
      rootSize = size;
    } else if (name === "workbook" || name === "book") {
      workbookStartSector = startSector;
      workbookSize = size;
    }
  }

  if (workbookStartSector < 0) {
    throw new Error("XLS file does not contain a readable Workbook stream.");
  }

  const miniCutoff = buffer.readUInt32LE(56) || 4096;
  let wbStream: Buffer;

  if (workbookSize < miniCutoff && rootStartSector >= 0) {
    const miniStream = readSectorChain(buffer, rootStartSector, fat, sectorSize, Math.max(rootSize, 4096));
    const miniFatStream =
      firstMiniFatSector >= 0
        ? readSectorChain(buffer, firstMiniFatSector, fat, sectorSize, 512 * 1024)
        : Buffer.alloc(0);
    const miniFat: number[] = [];
    for (let i = 0; i + 4 <= miniFatStream.length; i += 4) {
      miniFat.push(miniFatStream.readInt32LE(i));
    }
    const chunks: Buffer[] = [];
    const visited = new Set<number>();
    let mSec = workbookStartSector;
    while (mSec >= 0 && mSec < miniFat.length && mSec !== 0xfffffffe && mSec !== 0xffffffff) {
      if (visited.has(mSec)) break;
      visited.add(mSec);
      const off = mSec * 64;
      if (off + 64 > miniStream.length) break;
      chunks.push(miniStream.subarray(off, off + 64));
      mSec = miniFat[mSec]!;
    }
    wbStream = Buffer.concat(chunks).subarray(0, workbookSize);
  } else {
    wbStream = readSectorChain(buffer, workbookStartSector, fat, sectorSize, 15 * 1024 * 1024).subarray(
      0,
      workbookSize
    );
  }

  const records = readBiff8Records(wbStream);
  let sst: string[] = [];
  for (let i = 0; i < records.length; i++) {
    if (records[i]!.id === 0x00fc) {
      sst = parseSstStrings(records, i);
      break;
    }
  }

  // Locate first Worksheet BOF substream (0x0809 with dt=0x0010)
  let wsStart = -1;
  for (let i = 0; i < records.length; i++) {
    const rec = records[i]!;
    if (rec.id === 0x0809 && rec.data.length >= 4 && rec.data.readUInt16LE(2) === 0x0010) {
      wsStart = i + 1;
      break;
    }
  }

  if (wsStart === -1) {
    return { matrix: [], hasMacros: false };
  }

  const rowsMap = new Map<number, (string | number)[]>();
  const setCell = (r: number, c: number, val: string | number) => {
    if (r >= MAX_XLS_ROWS || c >= MAX_XLS_COLS) return;
    let row = rowsMap.get(r);
    if (!row) {
      row = [];
      rowsMap.set(r, row);
    }
    while (row.length <= c) row.push("");
    row[c] = val;
  };

  for (let i = wsStart; i < records.length; i++) {
    const { id, data } = records[i]!;
    if (id === 0x000a) break; // EOF of first sheet

    if (id === 0x00fd && data.length >= 10) {
      // LABELSST
      const r = data.readUInt16LE(0);
      const c = data.readUInt16LE(2);
      const sstIdx = data.readUInt32LE(6);
      setCell(r, c, sst[sstIdx] ?? "");
    } else if (id === 0x0204 && data.length >= 8) {
      // LABEL (BIFF8 Unicode or BIFF5)
      const r = data.readUInt16LE(0);
      const c = data.readUInt16LE(2);
      const cch = data.readUInt16LE(6);
      if (data.length >= 9) {
        const flags = data.readUInt8(8);
        const isUni = (flags & 0x01) !== 0;
        const text = isUni
          ? data.subarray(9, 9 + cch * 2).toString("utf16le")
          : data.subarray(9, 9 + cch).toString("latin1");
        setCell(r, c, text.trim());
      }
    } else if (id === 0x0203 && data.length >= 14) {
      // NUMBER (IEEE 754 float64)
      const r = data.readUInt16LE(0);
      const c = data.readUInt16LE(2);
      setCell(r, c, data.readDoubleLE(6));
    } else if (id === 0x027e && data.length >= 10) {
      // RK
      const r = data.readUInt16LE(0);
      const c = data.readUInt16LE(2);
      setCell(r, c, decodeRkNumber(data.readInt32LE(6)));
    } else if (id === 0x00bd && data.length >= 12) {
      // MULRK
      const r = data.readUInt16LE(0);
      const firstCol = data.readUInt16LE(2);
      const lastCol = data.readUInt16LE(data.length - 2);
      let pos = 4;
      for (let c = firstCol; c <= lastCol && pos + 6 <= data.length - 2; c++) {
        setCell(r, c, decodeRkNumber(data.readInt32LE(pos + 2)));
        pos += 6;
      }
    }
  }

  const maxRow = Math.max(-1, ...Array.from(rowsMap.keys()));
  const matrix: (string | number)[][] = [];
  for (let r = 0; r <= maxRow; r++) {
    matrix.push(rowsMap.get(r) || []);
  }

  return { matrix, hasMacros: false };
}

export function parseXlsMatrix(buffer: Buffer): { matrix: (string | number)[][]; hasMacros: boolean } {
  if (isOle2Magic(buffer)) {
    return parseOle2Biff8(buffer);
  }
  if (isSpreadsheetMlXml(buffer)) {
    return parseSpreadsheetMlXml(buffer);
  }
  throw new Error("Invalid XLS signature (expected Excel 97-2003 binary or SpreadsheetML XML).");
}
