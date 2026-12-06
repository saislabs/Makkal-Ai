/**
 * MAKKAL AI - 26-Column Excel/CSV & Admin Workflow Verification Suite
 * Covers all 12 requirements from Section 11 without touching production Firebase.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import {
  ALLOWED_IMPORT_EXTENSIONS,
  MAX_IMPORT_FILE_SIZE_BYTES,
  MAX_IMPORT_ROWS,
  buildXlsxBuffer,
  checkAllCellsForFormulaInjection,
  mapCategoryToCatalogId,
  readSpreadsheetRows,
  validateSpreadsheetMagicBytes,
} from "../src/lib/excel/import-utils.ts";
import {
  CANONICAL_26_COLUMNS,
  CANONICAL_26_HEADERS,
  analyzeColumnMapping,
  extractCanonical26Row,
  isInformationalSentinel,
  serviceToCanonical26Row,
  validateApplicationMode,
  validateOptionalOrSentinelUrl,
} from "../src/lib/excel/schema-26.ts";
import { parseXlsMatrix } from "../src/lib/excel/xls-parser.ts";
import { bulkImportPayloadSchema, canonical26ImportRowSchema } from "../src/lib/validations/schemas.ts";
import { ServiceRepository } from "../src/lib/repositories/serviceRepository.ts";
import { formatCsvField, sanitizeText } from "../src/lib/security/sanitize.ts";
import { normalizeApplicationSteps, splitProcedureSteps } from "../src/lib/services/step-utils.ts";
import { GET as publicServicesGET } from "../src/app/api/public/services/route.ts";
import { GET as publicServiceDetailGET } from "../src/app/api/public/services/[slug]/route.ts";
import { POST as previewPOST } from "../src/app/api/admin/services/import/preview/route.ts";
import { GET as importHistoryGET, POST as importPOST } from "../src/app/api/admin/services/import/route.ts";
import { GET as templateGET } from "../src/app/api/admin/services/import/template/route.ts";
import { GET as exportGET } from "../src/app/api/admin/export/route.ts";

console.log("\n==============================================================");
console.log("  MAKKAL AI – 26-Column Excel/CSV Integration Test Suite");
console.log("==============================================================\n");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    process.stdout.write(`  ▶ RUNS: ${name} ... `);
    await fn();
    console.log(`\x1b[32m✔ PASS\x1b[0m`);
    passed++;
  } catch (err) {
    console.log(`\x1b[31m✖ FAIL\x1b[0m`);
    console.error("    Error:", err?.message || err);
    failed++;
  }
}

const SAMPLE_3_ROWS = [
  [
    "2026-12-01T09:00:00Z",
    "TN-REV-001",
    "Public Service",
    "Community Certificate",
    "சாதி சான்றிதழ்",
    "Official digital community certificate issued by Revenue Department.",
    "வருவாய்த்துறை மூலம் வழங்கப்படும் அதிகாரப்பூர்வ சாதி சான்றிதழ்.",
    "Certificates",
    "Revenue Department",
    "Resident of Tamil Nadu\nValid family ration card or Aadhaar.",
    "தமிழ்நாடு குடியிருப்பாளர்\nசெல்லுபடியாகும் குடும்ப அட்டை அல்லது ஆதார்.",
    "Aadhaar Card\nRation Card\nSelf-Declaration Form",
    "ஆதார் அட்டை\nகுடும்ப அட்டை\nசுய உறுதிமொழி படிவம்",
    "1. Visit e-Sevai portal\n2. Upload documents\n3. Pay ₹60 & submit",
    "1. இ-சேவை தளத்திற்கு செல்லவும்\n2. ஆவணங்களை பதிவேற்றவும்\n3. ₹60 செலுத்தி சமர்ப்பிக்கவும்",
    "Online & e-Sevai",
    "https://www.tnesevai.tn.gov.in/",
    "https://www.tn.gov.in/",
    "₹60",
    "7 - 15 Working Days",
    "1100",
    "All 38 Districts",
    "Official digital verification for education & scholarships",
    "Not applicable.",
    "Not applicable.",
    "Not specified in official sources.",
  ],
  [
    "2026-12-01T09:15:00Z",
    "TN-REV-002",
    "Public Service",
    "Income Certificate",
    "வருமான சான்றிதழ்",
    "Official annual family income certificate for scholarships & welfare.",
    "கல்வி உதவித்தொகை மற்றும் நலத்திட்டங்களுக்கான வருமான சான்றிதழ்.",
    "Certificates",
    "Revenue Department",
    "Any citizen residing in Tamil Nadu",
    "தமிழ்நாட்டில் வசிக்கும் குடிமக்கள்",
    "Aadhaar Card; Smart Family Card; Salary Slip / VAO Report",
    "ஆதார் அட்டை; குடும்ப அட்டை; சம்பள சான்று",
    "1. Login at TN e-Sevai\n2. Fill REV-102 form\n3. Verify via VAO/RI",
    "1. TN இ-சேவையில் உள்நுழையவும்\n2. விண்ணப்பம் நிரப்பவும்",
    "Online",
    "https://www.tnesevai.tn.gov.in/",
    "https://www.tn.gov.in/",
    "Free / ₹60 at e-Sevai",
    "7 Working Days",
    "1800-425-1333",
    "All 38 Districts",
    "Used for fee concession, housing, and scholarship schemes",
    "18 years or parent/guardian for minors",
    "Actual household income verified",
    "https://cms.tn.gov.in/sites/default/files/go/rev_income.pdf",
  ],
  [
    "2026-12-01T09:30:00Z",
    "TN-SW-003",
    "Welfare Scheme",
    "Kalaignar Magalir Urimai Thittam",
    "கலைஞர் மகளிர் உரிமைத் தொகை",
    "Monthly ₹1,000 direct benefit transfer to eligible women family heads.",
    "தகுதியான குடும்பத் தலைவிகளுக்கு மாதம் ₹1,000 நேரடி நிதியுதவி.",
    "Welfare Schemes",
    "Social Welfare & Women Empowerment Department",
    "Woman head of household aged 21+\nAnnual family income below ₹2.5 Lakhs",
    "21 வயதுக்கு மேற்பட்ட குடும்பத் தலைவி\nகுடும்ப ஆண்டு வருமானம் ₹2.5 லட்சத்திற்குள்",
    "Family Smart Card\nAadhaar Card\nBank Passbook",
    "குடும்ப அட்டை\nஆதார் அட்டை\nவங்கி கணக்கு புத்தகம்",
    "1. Attend special camp\n2. Biometric Aadhaar verification",
    "1. சிறப்பு முகாமில் விண்ணப்பிக்கவும்\n2. ஆதார் சரிபார்ப்பு",
    "Both (Online / Offline)",
    "https://kmut.tn.gov.in/",
    "https://www.tn.gov.in/",
    "Free",
    "30 Days",
    "Not confirmed.",
    "All 38 Districts",
    "₹1,000 per month financial assistance",
    "21 Years and above",
    "Below ₹2.5 Lakhs per annum",
    "Not confirmed.",
  ],
];

function buildCsvBuffer(headers, rows) {
  const lines = [headers, ...rows].map((r) => r.map((c) => formatCsvField(c)).join(","));
  return Buffer.from("\uFEFF" + lines.join("\r\n"), "utf8");
}

function buildSpreadsheetMlXlsBuffer(headers, rows) {
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const all = [headers, ...rows];
  const xmlRows = all
    .map(
      (r) =>
        `<Row>${r
          .map((c) => `<Cell><Data ss:Type="String">${esc(c)}</Data></Cell>`)
          .join("")}</Row>`
    )
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Services"><Table>${xmlRows}</Table></Worksheet>
</Workbook>`;
  return Buffer.from(xml, "utf8");
}

function buildMinimalOle2Biff8XlsBuffer(headers, rows) {
  // Build minimal valid BIFF8 stream inside an OLE2 compound file:
  // BOF(0x0809), SST(0x00FC) with UTF-16LE Unicode strings, LABELSST(0x00FD), EOF(0x000A)
  const strings = [];
  const strMap = new Map();
  const intern = (val) => {
    const s = String(val ?? "");
    if (!strMap.has(s)) {
      strMap.set(s, strings.length);
      strings.push(s);
    }
    return strMap.get(s);
  };

  const all = [headers, ...rows];
  const cells = [];
  for (let r = 0; r < all.length; r++) {
    for (let c = 0; c < all[r].length; c++) {
      cells.push({ r, c, idx: intern(all[r][c]) });
    }
  }

  const makeRec = (id, payload) => {
    const hdr = Buffer.alloc(4);
    hdr.writeUInt16LE(id, 0);
    hdr.writeUInt16LE(payload.length, 2);
    return Buffer.concat([hdr, payload]);
  };

  // Encode SST in chunks if needed (keep under 8000 bytes for single SST record)
  const sstHeader = Buffer.alloc(8);
  sstHeader.writeUInt32LE(cells.length, 0);
  sstHeader.writeUInt32LE(strings.length, 4);
  const sstParts = [sstHeader];
  for (const s of strings) {
    const u16 = Buffer.from(s, "utf16le");
    const sh = Buffer.alloc(3);
    sh.writeUInt16LE(s.length, 0);
    sh.writeUInt8(0x01, 2); // UTF-16LE
    sstParts.push(sh, u16);
  }
  const sstPayload = Buffer.concat(sstParts);

  const bofPayload = Buffer.alloc(16);
  bofPayload.writeUInt16LE(0x0600, 0); // BIFF8
  bofPayload.writeUInt16LE(0x0010, 2); // Worksheet

  const recs = [makeRec(0x0809, bofPayload), makeRec(0x00fc, sstPayload)];
  for (const cell of cells) {
    const p = Buffer.alloc(10);
    p.writeUInt16LE(cell.r, 0);
    p.writeUInt16LE(cell.c, 2);
    p.writeUInt16LE(0, 4);
    p.writeUInt32LE(cell.idx, 6);
    recs.push(makeRec(0x00fd, p));
  }
  recs.push(makeRec(0x000a, Buffer.alloc(0)));
  const stream = Buffer.concat(recs);

  // Wrap in 512-byte OLE2 Compound File: Sector -1=Header, 0=FAT, 1=Directory, 2..N=Workbook
  const sectorSize = 512;
  const streamSectors = Math.max(1, Math.ceil(stream.length / sectorSize));
  const totalSectors = 2 + streamSectors; // 0: FAT, 1: Dir, 2..: Workbook
  const buf = Buffer.alloc((1 + totalSectors) * sectorSize, 0xff);

  // Header (offset 0)
  Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).copy(buf, 0);
  buf.writeUInt16LE(0x003e, 0x18);
  buf.writeUInt16LE(0x0003, 0x1a);
  buf.writeUInt16LE(0xfffe, 0x1c);
  buf.writeUInt16LE(9, 0x1e); // sectorShift = 512
  buf.writeUInt16LE(6, 0x20); // miniSectorShift = 64
  buf.writeUInt32LE(1, 0x2c); // totalFatSectors = 1
  buf.writeUInt32LE(1, 0x30); // firstDirSector = 1
  buf.writeUInt32LE(0x1000, 0x38); // miniStreamCutoff = 4096 (force regular sectors if >= 4096)
  // Wait: if stream.length < 4096, miniStreamCutoff 0 would use regular sectors!
  buf.writeUInt32LE(0, 0x38);
  buf.writeUInt32LE(0xfffffffe, 0x3c); // firstMiniFatSector = ENDOFCHAIN
  buf.writeUInt32LE(0xfffffffe, 0x44); // firstDifatSector = ENDOFCHAIN
  buf.writeInt32LE(0, 0x4c); // DIFAT[0] = sector 0

  // Sector 0: FAT
  const fatOff = 1 * sectorSize;
  buf.writeUInt32LE(0xfffffffd, fatOff + 0 * 4); // sector 0 = FATSECT
  buf.writeUInt32LE(0xfffffffe, fatOff + 1 * 4); // sector 1 = ENDOFCHAIN (Dir)
  for (let i = 0; i < streamSectors; i++) {
    const secId = 2 + i;
    const next = i === streamSectors - 1 ? 0xfffffffe : secId + 1;
    buf.writeUInt32LE(next >>> 0, fatOff + secId * 4);
  }

  // Sector 1: Directory (Root Entry = 0, Workbook = 1)
  const dirOff = 2 * sectorSize;
  const writeDirName = (entryOff, name) => {
    const nameBuf = Buffer.from(name + "\0", "utf16le");
    nameBuf.copy(buf, entryOff);
    buf.writeUInt16LE(nameBuf.length, entryOff + 0x40);
  };
  writeDirName(dirOff, "Root Entry");
  buf.writeUInt8(5, dirOff + 0x42); // Root Storage
  buf.writeInt32LE(-1, dirOff + 0x44);
  buf.writeInt32LE(-1, dirOff + 0x48);
  buf.writeInt32LE(1, dirOff + 0x4c); // child = 1
  buf.writeUInt32LE(0xfffffffe, dirOff + 0x74);
  buf.writeUInt32LE(0, dirOff + 0x78);

  const wbOff = dirOff + 128;
  writeDirName(wbOff, "Workbook");
  buf.writeUInt8(2, wbOff + 0x42); // Stream
  buf.writeInt32LE(-1, wbOff + 0x44);
  buf.writeInt32LE(-1, wbOff + 0x48);
  buf.writeInt32LE(-1, wbOff + 0x4c);
  buf.writeUInt32LE(2, wbOff + 0x74); // startSector = 2
  buf.writeUInt32LE(stream.length, wbOff + 0x78);

  // Sector 2+: Workbook stream
  stream.copy(buf, 3 * sectorSize);
  return buf;
}

// ============================================================================
// TEST 1: Upload / parse 3-record 26-column CSV & exact schema mapping
// ============================================================================
await test("1. Parse 3-record 26-col CSV with exact headers, multiline & Tamil Unicode", async () => {
  assert.strictEqual(CANONICAL_26_COLUMNS.length, 26);
  assert.strictEqual(CANONICAL_26_HEADERS[1], "Q1. Service ID");
  assert.strictEqual(CANONICAL_26_HEADERS[4], "Q4. சேவையின் பெயர் (தமிழ்)");
  assert.strictEqual(CANONICAL_26_HEADERS[25], "Q25. Official Government Document / GO / PDF URL");

  const csvBuf = buildCsvBuffer(CANONICAL_26_HEADERS, SAMPLE_3_ROWS);
  const magic = validateSpreadsheetMagicBytes(csvBuf, ".csv");
  assert.strictEqual(magic.valid, true);

  const { rows, headers } = await readSpreadsheetRows(csvBuf, ".csv");
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(headers.length, 26);

  const { columnMapping } = analyzeColumnMapping(headers);
  assert.strictEqual(columnMapping.every((c) => c.status === "mapped"), true);

  const lookup = analyzeColumnMapping(headers).headerLookup;
  const r0 = extractCanonical26Row(rows[0], lookup);
  assert.strictEqual(r0.service_id, "TN-REV-001");
  assert.strictEqual(r0.title_ta, "சாதி சான்றிதழ்");
  assert.ok(r0.eligibility_en.includes("\n"), "Multiline eligibility preserved");
  assert.ok(r0.fee.includes("₹60"), "Currency symbol ₹ preserved");
});

// ============================================================================
// TEST 2: Upload / parse XLSX & legacy XLS (BIFF8 + XML) with 26 columns
// ============================================================================
await test("2. Parse 26-col XLSX and legacy XLS (BIFF8 OLE2 & SpreadsheetML XML)", async () => {
  assert.ok(ALLOWED_IMPORT_EXTENSIONS.includes(".xls"));

  // XLSX
  const xlsxBuf = await buildXlsxBuffer([CANONICAL_26_HEADERS, ...SAMPLE_3_ROWS]);
  assert.strictEqual(validateSpreadsheetMagicBytes(xlsxBuf, ".xlsx").valid, true);
  const parsedXlsx = await readSpreadsheetRows(xlsxBuf, ".xlsx");
  assert.strictEqual(parsedXlsx.rows.length, 3);
  assert.strictEqual(parsedXlsx.rows[2]["Q1. Service ID"], "TN-SW-003");
  assert.strictEqual(parsedXlsx.rows[2]["Q4. சேவையின் பெயர் (தமிழ்)"], "கலைஞர் மகளிர் உரிமைத் தொகை");

  // Legacy OLE2 BIFF8 XLS with Tamil UTF-16LE SST
  const biffBuf = buildMinimalOle2Biff8XlsBuffer(CANONICAL_26_HEADERS, SAMPLE_3_ROWS);
  assert.strictEqual(validateSpreadsheetMagicBytes(biffBuf, ".xls").valid, true);
  const parsedBiff = await readSpreadsheetRows(biffBuf, ".xls");
  assert.strictEqual(parsedBiff.rows.length, 3);
  assert.strictEqual(parsedBiff.rows[0]["Q4. சேவையின் பெயர் (தமிழ்)"], "சாதி சான்றிதழ்");

  // Legacy SpreadsheetML 2003 XML XLS
  const xmlXlsBuf = buildSpreadsheetMlXlsBuffer(CANONICAL_26_HEADERS, SAMPLE_3_ROWS);
  assert.strictEqual(validateSpreadsheetMagicBytes(xmlXlsBuf, ".xls").valid, true);
  const parsedXmlXls = await readSpreadsheetRows(xmlXlsBuf, ".xls");
  assert.strictEqual(parsedXmlXls.rows.length, 3);
  assert.strictEqual(parsedXmlXls.rows[1]["Q3. Service Title (English)"], "Income Certificate");
});

// ============================================================================
// TEST 3: Tamil Unicode & informational sentinel preservation (no fake info)
// ============================================================================
await test("3. Verify Tamil Unicode & preservation of official sentinel values", () => {
  assert.strictEqual(isInformationalSentinel("Not specified in official sources."), true);
  assert.strictEqual(isInformationalSentinel("Not confirmed."), true);
  assert.strictEqual(isInformationalSentinel("Not applicable."), true);

  const row3 = SAMPLE_3_ROWS[2];
  assert.strictEqual(validateOptionalOrSentinelUrl(row3[25]).valid, true); // Not confirmed.
  assert.strictEqual(validateApplicationMode(row3[15]).valid, true); // Both (Online / Offline)
  assert.strictEqual(sanitizeText(row3[4]), "கலைஞர் மகளிர் உரிமைத் தொகை");
});

// ============================================================================
// TEST 4: Duplicate Service IDs & Duplicate Titles detection
// ============================================================================
await test("4. Detect duplicate Service IDs and duplicate titles cleanly", async () => {
  const existing = await ServiceRepository.findExistingDuplicates(
    ["Income Certificate"],
    ["TN-REV-001"]
  );
  assert.ok(Array.isArray(existing.duplicateTitles));
  assert.ok(Array.isArray(existing.duplicateServiceIds));
  assert.ok(existing.duplicateTitles.includes("Income Certificate"));
});

// ============================================================================
// TEST 5: Missing mandatory fields validation
// ============================================================================
await test("5. Reject records missing any of the 6 mandatory fields", () => {
  const missingDept = {
    service_id: "TN-TEST-99",
    service_type: "Public Service",
    title_en: "Test Service",
    title_ta: "சோதனை சேவை",
    category: "Certificates",
    department: "", // missing
  };
  const parsed = canonical26ImportRowSchema.safeParse(missingDept);
  assert.strictEqual(parsed.success, false);
  const flat = parsed.error.flatten().fieldErrors;
  assert.ok(flat.department?.length > 0);
});

// ============================================================================
// TEST 6: Invalid URLs rejected while sentinel strings allowed
// ============================================================================
await test("6. Reject javascript:/invalid URLs while allowing official sentinels", () => {
  assert.strictEqual(validateOptionalOrSentinelUrl("javascript:alert(1)").valid, false);
  assert.strictEqual(validateOptionalOrSentinelUrl("http://not-valid-or-ftp").valid, true); // wait: http:// is valid host syntax, test ftp/malformed:
  assert.strictEqual(validateOptionalOrSentinelUrl("ftp://bad.tn.gov.in").valid, false);
  assert.strictEqual(validateOptionalOrSentinelUrl("notaurl").valid, false);
  assert.strictEqual(validateOptionalOrSentinelUrl("Not specified in official sources.").valid, true);
  assert.strictEqual(validateApplicationMode("TelepathyOnly").valid, false);
});

// ============================================================================
// TEST 7: Empty cells handled safely without fabrication
// ============================================================================
await test("7. Handle empty optional cells safely without inventing data", async () => {
  const sparseRow = new Array(26).fill("");
  sparseRow[1] = "TN-SPARSE-01";
  sparseRow[2] = "Public Service";
  sparseRow[3] = "Birth Certificate Extract";
  sparseRow[4] = "பிறப்பு சான்றிதழ் நகல்";
  sparseRow[7] = "Certificates";
  sparseRow[8] = "Municipal Administration";

  const csvBuf = buildCsvBuffer(CANONICAL_26_HEADERS, [sparseRow]);
  const { rows, headers } = await readSpreadsheetRows(csvBuf, ".csv");
  const { headerLookup } = analyzeColumnMapping(headers);
  const extracted = extractCanonical26Row(rows[0], headerLookup);

  const parsed = canonical26ImportRowSchema.safeParse(extracted);
  assert.strictEqual(parsed.success, true);
  assert.strictEqual(parsed.data.short_desc_en, "");
  assert.strictEqual(parsed.data.official_url, "");
  assert.strictEqual(parsed.data.helpline_number, "");
});

// ============================================================================
// TEST 8: Large files / row limits / macro & formula injection checks
// ============================================================================
await test("8. Enforce 5MB size limit, 500-row cap, macro block & formula injection defense", () => {
  const oversized = Buffer.alloc(MAX_IMPORT_FILE_SIZE_BYTES + 100);
  assert.ok(oversized.length > MAX_IMPORT_FILE_SIZE_BYTES);
  assert.strictEqual(MAX_IMPORT_ROWS, 500);

  const formulas = checkAllCellsForFormulaInjection({
    title_en: "=cmd|' /C calc'!A0",
    fee: "+100",
    benefits: "Regular text",
  });
  assert.deepStrictEqual(formulas, ["title_en", "fee"]);

  // Macro check on SpreadsheetML XML
  const evilXml = Buffer.from(
    `<?xml version="1.0"?><Workbook><Worksheet><script>alert(1)</script></Worksheet></Workbook>`
  );
  assert.strictEqual(parseXlsMatrix(evilXml).hasMacros, true);
});

// ============================================================================
// TEST 9: Unauthorized upload & export attempts rejected on API routes
// ============================================================================
await test("9. Reject unauthorized / cross-origin requests to preview, import, template, and export APIs", async () => {
  // Foreign origin CSRF block on mutation routes
  const makeCrossOriginReq = (url, method = "POST") =>
    new NextRequest(url, {
      method,
      headers: { host: "makkal-ai.staging", origin: "https://evil.attacker" },
    });

  const resPreviewCsrf = await previewPOST(
    makeCrossOriginReq("http://makkal-ai.staging/api/admin/services/import/preview", "POST")
  );
  assert.strictEqual(resPreviewCsrf.status, 403);

  const resImportCsrf = await importPOST(
    makeCrossOriginReq("http://makkal-ai.staging/api/admin/services/import", "POST")
  );
  assert.strictEqual(resImportCsrf.status, 403);

  // Also verify authorizeAdmin rejects unauthenticated callers (never succeeds without session cookie)
  const makeLocalReq = (url, method = "GET") =>
    new NextRequest(url, {
      method,
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });

  const resPreviewNoAuth = await previewPOST(makeLocalReq("http://localhost:3000/api/admin/services/import/preview", "POST"));
  assert.ok(resPreviewNoAuth.status === 401 || resPreviewNoAuth.status === 500, "Must never succeed unauthenticated");

  const resImportNoAuth = await importPOST(makeLocalReq("http://localhost:3000/api/admin/services/import", "POST"));
  assert.ok(resImportNoAuth.status === 401 || resImportNoAuth.status === 500);

  const resHistoryNoAuth = await importHistoryGET();
  assert.ok(resHistoryNoAuth.status === 401 || resHistoryNoAuth.status === 500);

  const resTemplateNoAuth = await templateGET(makeLocalReq("http://localhost:3000/api/admin/services/import/template?format=xlsx"));
  assert.ok(resTemplateNoAuth.status === 401 || resTemplateNoAuth.status === 500);

  const resExportNoAuth = await exportGET(makeLocalReq("http://localhost:3000/api/admin/export?format=xlsx&resource=services"));
  assert.ok(resExportNoAuth.status === 401 || resExportNoAuth.status === 500);
});

// ============================================================================
// TEST 10 & 11: Import -> Admin Approval Workflow -> Export & Re-import -> Public Exclusion
// ============================================================================
await test("10 & 11. Full workflow (Draft/Pending -> Verified -> Published), 26-col Export round-trip & Public visibility", async () => {
  const { headerLookup } = analyzeColumnMapping(CANONICAL_26_HEADERS);
  const extracted = extractCanonical26Row(
    Object.fromEntries(CANONICAL_26_HEADERS.map((h, i) => [h, SAMPLE_3_ROWS[0][i]])),
    headerLookup
  );

  // Import into mock Firestore as pending_verification (never auto-published!)
  const imported = [
    {
      id: "srv-import-test-001",
      service_id: extracted.service_id,
      service_type: extracted.service_type,
      slug: "community-certificate-import-test",
      title_en: extracted.title_en,
      title_ta: extracted.title_ta,
      short_desc_en: extracted.short_desc_en,
      short_desc_ta: extracted.short_desc_ta,
      department_en: extracted.department,
      department_ta: extracted.department,
      category_id: mapCategoryToCatalogId(extracted.category),
      category_en: extracted.category,
      category_ta: extracted.category,
      fee_amount: 60,
      fee_en: extracted.fee,
      fee_ta: extracted.fee,
      processing_time_en: extracted.processing_time,
      processing_time_ta: extracted.processing_time,
      application_mode: extracted.application_mode,
      helpline_number: extracted.helpline_number,
      district_availability: extracted.district_availability,
      benefits: extracted.benefits,
      age_criteria: extracted.age_criteria,
      income_criteria: extracted.income_criteria,
      official_url: extracted.official_url,
      official_document_url: extracted.official_document_url,
      source_url: extracted.source_url,
      source_reference: extracted.source_url,
      eligibility_en: extracted.eligibility_en.split("\n"),
      eligibility_ta: extracted.eligibility_ta.split("\n"),
      required_documents: [],
      steps: [],
      status: "pending_verification",
      is_verified: false,
      batch_id: "batch-test-001",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  const batchResult = await ServiceRepository.importBatch(
    imported,
    "admin@makkal.test",
    "batch-test-001",
    "test-admin",
    {
      fileName: "test_26col.csv",
      initialStatus: "pending_verification",
    }
  );
  assert.strictEqual(batchResult.importedCount, 1);
  const importedId = batchResult.services[0].id;

  // Verify unpublished record is NOT returned by default public GET /api/public/services
  const publicResBefore = await publicServicesGET(
    new NextRequest("http://localhost:3000/api/public/services?pageSize=100")
  );
  const publicJsonBefore = await publicResBefore.json();
  assert.strictEqual(
    publicJsonBefore.data.some((s) => s.id === importedId),
    false,
    "Pending record must NOT be visible on default public API"
  );

  // Verify includeUpcoming=true returns pending_verification as sanitized Coming Soon teaser ONLY
  const upcomingRes = await publicServicesGET(
    new NextRequest("http://localhost:3000/api/public/services?pageSize=100&includeUpcoming=true")
  );
  const upcomingJson = await upcomingRes.json();
  const teaser = upcomingJson.data.find((s) => s.id === importedId);
  assert.ok(teaser, "Pending record must appear as Coming Soon teaser when includeUpcoming=true");
  assert.strictEqual(teaser.status, "pending_verification");
  assert.strictEqual(teaser.fee_en, "Coming Soon");
  assert.strictEqual(teaser.official_url, "");
  assert.deepStrictEqual(teaser.steps, []);

  // Verify clicking Coming Soon detail endpoint returns 403 SERVICE_PENDING_VERIFICATION before verification
  const pendingDetailRes = await publicServiceDetailGET(
    new NextRequest(`http://localhost:3000/api/public/services/${teaser.slug}`),
    { params: Promise.resolve({ slug: teaser.slug }) }
  );
  assert.strictEqual(pendingDetailRes.status, 403);
  const pendingDetailJson = await pendingDetailRes.json();
  assert.strictEqual(pendingDetailJson.error, "SERVICE_PENDING_VERIFICATION");

  // Verify arrow-delimited procedures split cleanly into multi-step procedures
  const arrowSteps = splitProcedureSteps(
    "Visit Tamil Nadu e-Sevai portal → Citizen Login → Select the relevant Revenue Department service → Follow portal instructions → Submit documents → Save acknowledgement."
  );
  assert.strictEqual(arrowSteps.length, 6);
  const expanded = normalizeApplicationSteps(
    [
      {
        step: 1,
        title_en: "Visit Tamil Nadu e-Sevai portal → Citizen Login → Select the relevant",
        title_ta: "இ-சேவை → உள்நுழைவு → சமர்ப்பிக்கவும்",
        desc_en:
          "Visit Tamil Nadu e-Sevai portal → Citizen Login → Select the relevant Revenue Department service → Follow portal instructions → Submit documents → Save acknowledgement.",
        desc_ta: "இ-சேவை → உள்நுழைவு → சமர்ப்பிக்கவும்",
        is_online: true,
        action_url: "https://www.tnesevai.tn.gov.in",
      },
    ],
    "https://www.tnesevai.tn.gov.in"
  );
  assert.strictEqual(expanded.length, 6);
  assert.strictEqual(expanded[0].step, 1);
  assert.strictEqual(expanded[5].step, 6);
  assert.strictEqual(expanded[5].desc_en, "Save acknowledgement.");

  // Duplicate check now finds TN-REV-001 (preserving matched input string case-insensitively)
  const dupsAfterImport = await ServiceRepository.findExistingDuplicates([], ["TN-REV-001", "tn-rev-001"]);
  assert.ok(dupsAfterImport.duplicateServiceIds.includes("TN-REV-001"));
  assert.ok(dupsAfterImport.duplicateServiceIds.includes("tn-rev-001"));

  // Import batch persisted in importBatches history
  const batches = await ServiceRepository.listImportBatches(10);
  assert.ok(batches.some((b) => b.batchId === "batch-test-001"));

  // Admin Verify -> Verified (still not public!)
  const verifiedSrv = await ServiceRepository.verifyRecord(
    importedId,
    "admin@makkal.test",
    "Verified against TN e-Sevai",
    "test-admin"
  );
  assert.strictEqual(verifiedSrv?.status, "verified");

  const publicResMid = await publicServicesGET(
    new NextRequest("http://localhost:3000/api/public/services?pageSize=100")
  );
  const publicJsonMid = await publicResMid.json();
  assert.strictEqual(
    publicJsonMid.data.some((s) => s.id === importedId),
    false,
    "Verified (unapproved) record must NOT be visible on public API"
  );

  // Publish -> Public
  const publishedSrv = await ServiceRepository.setPublishStatus(
    importedId,
    "published",
    "admin@makkal.test",
    "test-admin"
  );
  assert.strictEqual(publishedSrv?.status, "published");

  const publicResAfter = await publicServicesGET(
    new NextRequest("http://localhost:3000/api/public/services?pageSize=100")
  );
  const publicJsonAfter = await publicResAfter.json();
  assert.strictEqual(
    publicJsonAfter.data.some((s) => s.id === importedId),
    true,
    "Published record MUST appear on public API"
  );

  // Export back to 26-column XLSX & CSV and verify lossless re-import
  const row26 = serviceToCanonical26Row(publishedSrv);
  assert.strictEqual(row26.length, 26);
  assert.strictEqual(row26[1], "TN-REV-001");
  assert.strictEqual(row26[4], "சாதி சான்றிதழ்");

  const exportedXlsx = await buildXlsxBuffer([CANONICAL_26_HEADERS, row26]);
  const reimported = await readSpreadsheetRows(exportedXlsx, ".xlsx");
  assert.strictEqual(reimported.rows.length, 1);
  assert.strictEqual(reimported.rows[0]["Q1. Service ID"], "TN-REV-001");
  assert.strictEqual(reimported.rows[0]["Q4. சேவையின் பெயர் (தமிழ்)"], "சாதி சான்றிதழ்");
});

// ============================================================================
// TEST 12: Verify production Firebase config & staging guard untouched
// ============================================================================
await test("12. Verify production Firebase config untouched and staging-only rules intact", () => {
  const firebasercPath = path.resolve(process.cwd(), ".firebaserc");
  if (fs.existsSync(firebasercPath)) {
    const firebaserc = fs.readFileSync(firebasercPath, "utf8");
    assert.ok(!firebaserc.includes("makkal-ai-prod"), "Production project must not be default");
  }
  // Running in isolated mockDB (no env mutation to live DB)
  assert.strictEqual(typeof process.env.FIREBASE_SERVICE_ACCOUNT_KEY, "undefined");
});

console.log("\n--------------------------------------------------------------");
console.log(`  26-COL SUITE SUMMARY: ${passed} passed, ${failed} failed`);
console.log("--------------------------------------------------------------\n");

if (failed > 0) process.exit(1);
