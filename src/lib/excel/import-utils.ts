import { Unzip, UnzipInflate, UnzipPassThrough } from "fflate";
import { readSheet } from "read-excel-file/node";
import writeXlsxFile, { type SheetData } from "write-excel-file/node";
import { hasFormulaPrefix, sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import { isOle2Magic, isSpreadsheetMlXml, parseXlsMatrix } from "./xls-parser";

export const MAX_IMPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_IMPORT_ROWS = 500;
export const MAX_DECOMPRESSED_OOXML_BYTES = 25 * 1024 * 1024; // Zip-bomb protection
export const ALLOWED_IMPORT_EXTENSIONS = [".xlsx", ".xls", ".csv"] as const;

export function validateSpreadsheetMagicBytes(
  buffer: Buffer,
  ext: string
): { valid: boolean; reason?: string } {
  if (buffer.length < 4 && ext !== ".csv") {
    return { valid: false, reason: "File header is too short or corrupted." };
  }

  if (ext === ".xlsx") {
    // ZIP/OOXML magic header: PK\x03\x04
    const isZip =
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!isZip) {
      return { valid: false, reason: "Invalid XLSX file signature (expected OOXML archive)." };
    }
    return { valid: true };
  }

  if (ext === ".xls") {
    if (!isOle2Magic(buffer) && !isSpreadsheetMlXml(buffer)) {
      return {
        valid: false,
        reason: "Invalid XLS file signature (expected Excel 97-2003 binary or SpreadsheetML XML).",
      };
    }
    return { valid: true };
  }

  if (ext === ".csv") {
    // Reject binary executables / ZIPs / NUL bytes disguised as .csv
    const isUtf16LeBom = buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe;
    const isUtf16BeBom = buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff;
    if (!isUtf16LeBom && !isUtf16BeBom) {
      if (buffer.subarray(0, Math.min(buffer.length, 4096)).includes(0x00)) {
        return { valid: false, reason: "Binary NUL bytes detected in CSV file." };
      }
    }
    return { valid: true };
  }

  return {
    valid: false,
    reason: `Unsupported file extension '${ext}'. Only .xlsx, .xls, and .csv files are permitted.`,
  };
}

export function validateBinaryUploadMagicBytes(
  buffer: Buffer,
  mimeType: string,
  ext: string
): boolean {
  if (mimeType === "application/pdf" && ext === ".pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mimeType === "image/jpeg" && (ext === ".jpg" || ext === ".jpeg")) {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mimeType === "image/png" && ext === ".png") {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return buffer.length >= 8 && pngSig.every((b, i) => buffer[i] === b);
  }
  if (mimeType === "image/webp" && ext === ".webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function formatCellValue(value: unknown): string | number {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().split("T")[0];
  }
  return String(value).trim();
}

export async function readSpreadsheetRows(
  buffer: Buffer,
  ext: string
): Promise<{ rows: Record<string, string | number>[]; headers: string[]; hasMacros: boolean }> {
  if (ext === ".csv") {
    let text: string;
    if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
      text = buffer.subarray(2).toString("utf16le");
    } else if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
      const swapped = Buffer.allocUnsafe(buffer.length - 2);
      for (let i = 2; i + 1 < buffer.length; i += 2) {
        swapped[i - 2] = buffer[i + 1];
        swapped[i - 1] = buffer[i];
      }
      text = swapped.toString("utf16le");
    } else {
      text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    }

    const matrix = parseCsvMatrix(text);
    if (matrix.length < 2) {
      const hdrs = matrix[0] ? matrix[0].map((h, idx) => h.trim() || `Column_${idx + 1}`) : [];
      return { rows: [], headers: hdrs, hasMacros: false };
    }

    const headers = matrix[0].map((h, idx) => h.trim() || `Column_${idx + 1}`);
    const records: Record<string, string | number>[] = [];

    for (let r = 1; r < matrix.length; r++) {
      const values = matrix[r];
      if (!values.some((v) => v.trim() !== "")) continue;
      const obj: Record<string, string | number> = {};
      headers.forEach((header, idx) => {
        obj[header] = (values[idx] ?? "").trim();
      });
      records.push(obj);
    }

    return { rows: records, headers, hasMacros: false };
  }

  if (ext === ".xls") {
    const parsedXls = parseXlsMatrix(buffer);
    if (parsedXls.hasMacros) {
      return { rows: [], headers: [], hasMacros: true };
    }
    const matrix = parsedXls.matrix;
    if (!matrix || matrix.length < 2) {
      const hdrs = matrix?.[0]
        ? matrix[0].map((c, idx) => String(c ?? "").trim() || `Column_${idx + 1}`)
        : [];
      return { rows: [], headers: hdrs, hasMacros: false };
    }
    const headers = matrix[0].map((c, idx) => String(c ?? "").trim() || `Column_${idx + 1}`);
    const records: Record<string, string | number>[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const rowArr = matrix[r];
      if (!rowArr || !rowArr.some((c) => c !== null && c !== undefined && String(c).trim() !== "")) {
        continue;
      }
      const obj: Record<string, string | number> = {};
      headers.forEach((header, idx) => {
        obj[header] = formatCellValue(rowArr[idx]);
      });
      records.push(obj);
    }
    return { rows: records, headers, hasMacros: false };
  }

  // 1. Validate OOXML ZIP EOCD & Central Directory header BEFORE streaming decompression
  let declaredUncompressed = 0;
  let declaredEntries = 0;
  const eocdOffset = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocdOffset === -1 || eocdOffset + 22 > buffer.length) {
    throw new Error("OOXML archive missing valid End-of-Central-Directory record.");
  }

  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  if (cdOffset + cdSize > buffer.length) {
    throw new Error("OOXML Central Directory exceeds file bounds.");
  }

  let ptr = cdOffset;
  while (ptr + 46 <= cdOffset + cdSize) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) break;
    declaredEntries += 1;
    if (declaredEntries > 250) {
      throw new Error("OOXML archive contains excessive entries.");
    }
    const entryUncompressed = buffer.readUInt32LE(ptr + 24);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const entryName = buffer.subarray(ptr + 46, ptr + 46 + nameLen).toString("utf8").toLowerCase();
    if (entryName.includes("vbaproject") || (entryName.startsWith("xl/") && entryName.endsWith(".bin"))) {
      return { rows: [], headers: [], hasMacros: true };
    }
    if (entryUncompressed === 0xffffffff) {
      throw new Error("OOXML uncompressed size exceeds safe Zip64 limit.");
    }
    declaredUncompressed += entryUncompressed;
    if (declaredUncompressed > MAX_DECOMPRESSED_OOXML_BYTES) {
      throw new Error("OOXML declared decompressed size exceeds safe threshold.");
    }
    ptr += 46 + nameLen + extraLen + commentLen;
  }

  // 2. Streaming bounded inflate (enforces REAL inflated byte caps chunk-by-chunk even if CD metadata lies)
  let actualDecompressedBytes = 0;
  let streamEntryCount = 0;
  let foundMacro = false;
  let streamError: Error | null = null;

  const unzipper = new Unzip((file) => {
    if (streamError || foundMacro) return;
    streamEntryCount += 1;
    if (streamEntryCount > 250) {
      streamError = new Error("OOXML archive contains excessive entries.");
      return;
    }
    const lower = file.name.toLowerCase();
    if (lower.includes("vbaproject") || (lower.startsWith("xl/") && lower.endsWith(".bin"))) {
      foundMacro = true;
      return;
    }

    let entryBytes = 0;
    file.ondata = (err, chunk) => {
      if (streamError || foundMacro) return;
      if (err) {
        streamError = new Error(err.message || "Malformed OOXML stream.");
        return;
      }
      if (chunk) {
        entryBytes += chunk.byteLength;
        actualDecompressedBytes += chunk.byteLength;
        if (entryBytes > 10 * 1024 * 1024 || actualDecompressedBytes > MAX_DECOMPRESSED_OOXML_BYTES) {
          streamError = new Error("OOXML actual decompressed stream exceeds safe threshold.");
          file.ondata = () => {};
        }
      }
    };
    file.start();
  });
  unzipper.register(UnzipInflate);
  unzipper.register(UnzipPassThrough);

  // Feed input buffer in bounded 64KB slices so decompression aborts cleanly mid-stream on zip bombs
  const u8 = new Uint8Array(buffer);
  const SLICE_SIZE = 64 * 1024;
  for (let offset = 0; offset < u8.byteLength; offset += SLICE_SIZE) {
    const isFinal = offset + SLICE_SIZE >= u8.byteLength;
    unzipper.push(u8.subarray(offset, Math.min(offset + SLICE_SIZE, u8.byteLength)), isFinal);
    if (streamError) throw streamError;
    if (foundMacro) return { rows: [], headers: [], hasMacros: true };
  }
  if (streamError) throw streamError;
  if (foundMacro) return { rows: [], headers: [], hasMacros: true };

  const sheetData = await readSheet(buffer);
  if (!sheetData || sheetData.length < 2) {
    const hdrs = sheetData?.[0]
      ? sheetData[0].map((cell, idx) => {
          const text = formatCellValue(cell);
          return typeof text === "number" ? String(text) : text || `Column_${idx + 1}`;
        })
      : [];
    return { rows: [], headers: hdrs, hasMacros: false };
  }

  const headers = sheetData[0].map((cell, idx) => {
    const text = formatCellValue(cell);
    return typeof text === "number" ? String(text) : text || `Column_${idx + 1}`;
  });

  const records: Record<string, string | number>[] = [];
  for (let r = 1; r < sheetData.length; r++) {
    const rowArr = sheetData[r];
    if (!rowArr || !rowArr.some((c) => c !== null && c !== undefined && String(c).trim() !== "")) {
      continue;
    }
    const obj: Record<string, string | number> = {};
    headers.forEach((header, idx) => {
      obj[header] = formatCellValue(rowArr[idx]);
    });
    records.push(obj);
  }

  return { rows: records, headers, hasMacros: false };
}

export async function buildXlsxBuffer(
  rows: (string | number | boolean | null | undefined)[][],
  columns?: { width?: number }[]
): Promise<Buffer> {
  const sheetData: SheetData = rows.map((row, rowIdx) =>
    row.map((val) => {
      const normalized = val ?? "";
      if (typeof normalized === "number") {
        return {
          type: Number,
          value: normalized,
          ...(rowIdx === 0 ? { fontWeight: "bold" as const } : {}),
        };
      }
      if (typeof normalized === "boolean") {
        return {
          type: Boolean,
          value: normalized,
          ...(rowIdx === 0 ? { fontWeight: "bold" as const } : {}),
        };
      }
      return {
        type: String,
        value: String(normalized),
        ...(rowIdx === 0 ? { fontWeight: "bold" as const } : {}),
      };
    })
  );

  return await writeXlsxFile(sheetData, {
    ...(columns ? { columns } : {}),
    stickyRowsCount: 1,
  }).toBuffer();
}

export function mapCategoryToCatalogId(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes("scheme") || lower.includes("welfare") || lower.includes("நலத்திட்ட")) {
    return "schemes";
  }
  return "services";
}

export function checkAllCellsForFormulaInjection(
  fields: Record<string, unknown>
): string[] {
  const badCols: string[] = [];
  for (const [col, val] of Object.entries(fields)) {
    if (typeof val === "string" && hasFormulaPrefix(val)) {
      badCols.push(col);
    }
  }
  return badCols;
}

export function sanitizeImportSourceField(rawSource: unknown): {
  value: string;
  rejectedScheme: boolean;
} {
  const cleaned = sanitizeText(rawSource);
  if (!cleaned) return { value: "", rejectedScheme: false };
  if (/^(?:java|vb)script:|data:/i.test(cleaned)) {
    return { value: "", rejectedScheme: true };
  }
  if (/^https?:\/\//i.test(cleaned)) {
    const safe = sanitizeUrl(cleaned);
    return safe ? { value: safe, rejectedScheme: false } : { value: "", rejectedScheme: true };
  }
  return { value: cleaned, rejectedScheme: false };
}
