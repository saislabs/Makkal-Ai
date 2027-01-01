"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import {
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Edit3,
  ArrowRight,
  RefreshCw,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Info,
  Clock,
  Columns,
} from "lucide-react";

interface PreviewRow {
  row_id: string;
  row_number: number;
  timestamp: string;
  service_id: string;
  service_type: string;
  title_en: string;
  title_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  category: string;
  department: string;
  eligibility_en: string;
  eligibility_ta: string;
  required_documents_en: string;
  required_documents_ta: string;
  application_steps_en: string;
  application_steps_ta: string;
  application_mode: string;
  official_url: string;
  source_url: string;
  fee: string | number;
  processing_time: string;
  helpline_number: string;
  district_availability: string;
  benefits: string;
  age_criteria: string;
  income_criteria: string;
  official_document_url: string;
  status: "valid" | "invalid" | "duplicate";
  errors: string[];
  missingMandatoryFields?: string[];
  invalidUrlFields?: string[];
  isDuplicate: boolean;
  isDuplicateServiceId?: boolean;
  duplicateReason?: string;
}

interface ColumnMappingItem {
  index: number;
  canonicalName: string;
  key: string;
  required: boolean;
  matchedHeader: string | null;
  status: "mapped" | "missing_required" | "missing_optional";
}

interface ImportStats {
  total: number;
  valid: number;
  invalid: number;
  duplicate: number;
  duplicateServiceIds: number;
  missingMandatory: number;
  invalidUrls: number;
}

interface ImportBatchItem {
  batchId: string;
  fileName: string;
  importedCount: number;
  initialStatus: "draft" | "pending_verification";
  importedBy: string;
  status: "completed" | "partial_failure" | "failed";
  createdAt: string;
  errorMessage?: string;
}

const SENTINEL_VALUES = new Set([
  "not specified in official sources",
  "not confirmed",
  "not applicable",
  "not available",
  "n/a",
  "na",
  "none",
  "nil",
]);

function isValidOptionalUrlClient(val: string): boolean {
  const trimmed = (val || "").trim();
  if (!trimmed) return true;
  if (SENTINEL_VALUES.has(trimmed.toLowerCase().replace(/[.]+$/g, ""))) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function BulkServiceImportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importCompleted, setImportCompleted] = useState(false);
  const [initialStatus, setInitialStatus] = useState<"pending_verification" | "draft">(
    "pending_verification"
  );
  const [importedBatchInfo, setImportedBatchInfo] = useState<{
    batchId: string;
    count: number;
    initialStatus: string;
  } | null>(null);

  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMappingItem[]>([]);
  const [unmappedHeaders, setUnmappedHeaders] = useState<string[]>([]);
  const [showMapping, setShowMapping] = useState(false);
  const [stats, setStats] = useState<ImportStats>({
    total: 0,
    valid: 0,
    invalid: 0,
    duplicate: 0,
    duplicateServiceIds: 0,
    missingMandatory: 0,
    invalidUrls: 0,
  });

  const [importHistory, setImportHistory] = useState<ImportBatchItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [filterTab, setFilterTab] = useState<"all" | "valid" | "invalid" | "duplicate">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [editingRow, setEditingRow] = useState<PreviewRow | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "info") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchImportHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/admin/services/import", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && Array.isArray(json.data)) {
        setImportHistory(json.data);
      }
    } catch {
      // Ignore transient history error
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchImportHistory();
  }, [fetchImportHistory]);

  const handleDownloadTemplate = async (format: "xlsx" | "csv") => {
    try {
      showToast(`Generating 26-column ${format.toUpperCase()} template...`, "info");
      const res = await fetch(`/api/admin/services/import/template?format=${format}`);
      if (!res.ok) throw new Error("Failed to download template");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `makkal_ai_services_template_26col.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast(`26-column ${format.toUpperCase()} template downloaded!`, "success");
    } catch (err: any) {
      showToast(err.message || "Failed to download template", "error");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const processFile = async (file: File) => {
    const validExtensions = [".xlsx", ".xls", ".csv"];
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "");
    if (!validExtensions.includes(ext)) {
      showToast("Please upload a valid .xlsx, .xls, or .csv spreadsheet file.", "error");
      return;
    }

    setSelectedFile(file);
    setIsParsing(true);
    setImportCompleted(false);
    setImportedBatchInfo(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/services/import/preview", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error?.message || "Failed to parse file");
      }

      setRows(data.data.rows || []);
      setStats(data.data.stats);
      setColumnMapping(data.data.columnMapping || []);
      setUnmappedHeaders(data.data.unmappedHeaders || []);
      setShowMapping(
        (data.data.columnMapping || []).some((m: ColumnMappingItem) => m.status === "missing_required")
      );
      setPage(1);
      showToast(
        `Parsed ${data.data.stats.total} rows (${data.data.stats.valid} valid)`,
        "success"
      );
    } catch (err: any) {
      showToast(err.message || "Failed to parse spreadsheet", "error");
      setSelectedFile(null);
    } finally {
      setIsParsing(false);
    }
  };

  const recalcStats = (currentRows: PreviewRow[]) => {
    setStats({
      total: currentRows.length,
      valid: currentRows.filter((r) => r.status === "valid").length,
      invalid: currentRows.filter((r) => r.status === "invalid").length,
      duplicate: currentRows.filter((r) => r.status === "duplicate").length,
      duplicateServiceIds: currentRows.filter((r) => r.isDuplicateServiceId).length,
      missingMandatory: currentRows.filter(
        (r) => (r.missingMandatoryFields?.length || 0) > 0
      ).length,
      invalidUrls: currentRows.filter((r) => (r.invalidUrlFields?.length || 0) > 0).length,
    });
  };

  const handleRemoveRow = (rowId: string) => {
    setRows((prev) => {
      const updated = prev.filter((r) => r.row_id !== rowId);
      recalcStats(updated);
      return updated;
    });
    showToast("Row removed from import preview.", "info");
  };

  const handleSaveEditedRow = () => {
    if (!editingRow) return;

    const errors: string[] = [];
    const missingMandatoryFields: string[] = [];
    const invalidUrlFields: string[] = [];

    if (!editingRow.service_id?.trim()) missingMandatoryFields.push("Q1. Service ID");
    if (!editingRow.service_type?.trim()) missingMandatoryFields.push("Q2. Service Type");
    if (!editingRow.title_en?.trim() || editingRow.title_en.trim().length < 2) {
      missingMandatoryFields.push("Q3. Service Title (English)");
    }
    if (!editingRow.title_ta?.trim() || editingRow.title_ta.trim().length < 2) {
      missingMandatoryFields.push("Q4. Service Title (Tamil)");
    }
    if (!editingRow.category?.trim()) missingMandatoryFields.push("Q7. Category");
    if (!editingRow.department?.trim()) missingMandatoryFields.push("Q8. Department Name");

    if (missingMandatoryFields.length > 0) {
      errors.push(`Missing mandatory: ${missingMandatoryFields.join(", ")}`);
    }

    if (!isValidOptionalUrlClient(editingRow.official_url)) {
      invalidUrlFields.push("Q16. Official Application URL");
      errors.push("Invalid Official Application URL");
    }
    if (!isValidOptionalUrlClient(editingRow.source_url)) {
      invalidUrlFields.push("Q17. Official Source URL");
      errors.push("Invalid Official Source URL");
    }
    if (!isValidOptionalUrlClient(editingRow.official_document_url)) {
      invalidUrlFields.push("Q25. Official Document / PDF URL");
      errors.push("Invalid Official Document / PDF URL");
    }

    const normId = editingRow.service_id?.trim().toLowerCase() || "";
    const normTitle = editingRow.title_en?.trim().toLowerCase() || "";
    const idConflict = Boolean(
      normId &&
        rows.some(
          (r) =>
            r.row_id !== editingRow.row_id &&
            r.service_id?.trim().toLowerCase() === normId
        )
    );
    const titleConflict = Boolean(
      normTitle &&
        rows.some(
          (r) =>
            r.row_id !== editingRow.row_id &&
            r.title_en?.trim().toLowerCase() === normTitle
        )
    );

    const isDup = idConflict || titleConflict;
    const status: "valid" | "invalid" | "duplicate" =
      errors.length > 0 ? "invalid" : isDup ? "duplicate" : "valid";

    const updatedRow: PreviewRow = {
      ...editingRow,
      missingMandatoryFields,
      invalidUrlFields,
      isDuplicate: isDup,
      isDuplicateServiceId: idConflict,
      duplicateReason: idConflict
        ? `Duplicate Service ID "${editingRow.service_id}" in upload sheet`
        : titleConflict
        ? `Duplicate title "${editingRow.title_en}" in upload sheet`
        : undefined,
      status,
      errors,
    };

    setRows((prev) => {
      const next = prev.map((r) => (r.row_id === updatedRow.row_id ? updatedRow : r));
      recalcStats(next);
      return next;
    });

    setEditingRow(null);
    showToast("Row updated and re-validated.", "success");
  };

  const handleImportServices = async () => {
    const rowsToImport = rows.filter((r) => r.status === "valid");
    if (rowsToImport.length === 0) {
      showToast("There are no valid rows to import. Please resolve errors first.", "error");
      return;
    }

    setIsImporting(true);
    try {
      const batchId = `excel-batch-${Date.now()}`;
      const res = await fetch("/api/admin/services/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: rowsToImport,
          batchId,
          fileName: selectedFile?.name || "spreadsheet_import",
          initialStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error?.message || "Import failed");
      }

      setImportCompleted(true);
      setImportedBatchInfo({
        batchId,
        count: data.data.importedCount,
        initialStatus,
      });

      await fetchImportHistory();
      notifyAdminCatalogUpdated("services");
      showToast(
        `Successfully imported ${data.data.importedCount} services as ${initialStatus.replace("_", " ")}!`,
        "success"
      );
    } catch (err: any) {
      showToast(err.message || "Failed to complete service import", "error");
    } finally {
      setIsImporting(false);
    }
  };

  const filteredRows = rows.filter((r) => {
    if (filterTab !== "all" && r.status !== filterTab) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.service_id.toLowerCase().includes(q) ||
      r.service_type.toLowerCase().includes(q) ||
      r.title_en.toLowerCase().includes(q) ||
      r.title_ta.toLowerCase().includes(q) ||
      r.department.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
  const paginatedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  const mappedColumnsCount = columnMapping.filter((c) => c.status === "mapped").length;

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 w-64">
            <AdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <AdminHeader
          title="Bulk Service Import (26-Column Schema)"
          subtitle="Upload .xlsx, .xls, or .csv catalogs for bilingual Tamil/English validation & verification"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        {toastMessage && (
          <div
            className={`text-white text-xs font-bold py-2.5 px-4 text-center animate-in slide-in-from-top-1 flex items-center justify-center space-x-2 ${
              toastMessage.type === "success"
                ? "bg-emerald-600"
                : toastMessage.type === "error"
                ? "bg-rose-600"
                : "bg-blue-600"
            }`}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : toastMessage.type === "error" ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <Info className="w-4 h-4" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {/* Top Navigation & Template Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin/services"
              className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-primary transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Services List</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate("csv")}
                className="inline-flex items-center space-x-2 px-3.5 py-2 bg-white border border-slate-300 hover:border-secondary text-slate-700 hover:text-secondary rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                <span>Download 26-Col CSV Template</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadTemplate("xlsx")}
                className="inline-flex items-center space-x-2 px-3.5 py-2 bg-white border border-slate-300 hover:border-primary text-slate-700 hover:text-primary rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>Download 26-Col Excel Template (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* Upload Dropzone */}
          {!importCompleted && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload Excel or CSV service catalog file"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                  isParsing
                    ? "border-blue-400 bg-blue-50/50"
                    : selectedFile
                    ? "border-emerald-300 bg-emerald-50/20"
                    : "border-slate-300 hover:border-primary hover:bg-slate-50/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="max-w-lg mx-auto space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                    {isParsing ? (
                      <RefreshCw className="w-7 h-7 animate-spin" />
                    ) : (
                      <UploadCloud className="w-7 h-7" />
                    )}
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                    {isParsing
                      ? "Analyzing, mapping 26 columns, and validating spreadsheet..."
                      : selectedFile
                      ? selectedFile.name
                      : "Drag & drop your Excel (.xlsx / .xls) or CSV file here, or browse"}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Supports <strong>.xlsx</strong>, <strong>.xls</strong>, and{" "}
                    <strong>.csv</strong> (UTF-8 Tamil Unicode & multiline cells).
                    Uploaded records remain unpublished until verified and approved.
                  </p>
                  <div className="pt-1 flex flex-wrap justify-center gap-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                      Max 5MB • Max 500 rows
                    </span>
                    <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-[11px] font-semibold">
                      26 Canonical Form Columns • Unique Service ID Check
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Success Card */}
          {importCompleted && importedBatchInfo && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-8 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Import Batch Completed Successfully!
                </h3>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">
                  <strong>{importedBatchInfo.count} services</strong> were imported with status{" "}
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold uppercase">
                    {importedBatchInfo.initialStatus.replace("_", " ")}
                  </span>
                  . Authorized officers can review, verify, and publish them from Service Management.
                </p>
              </div>
              <div className="inline-block bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-mono text-slate-600">
                Batch Reference: <strong>{importedBatchInfo.batchId}</strong>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
                <Button
                  onClick={() =>
                    router.push(`/admin/services?status=${importedBatchInfo.initialStatus}`)
                  }
                  className="bg-primary hover:bg-primary-light font-bold flex items-center space-x-2 h-11 px-6 rounded-xl"
                >
                  <span>Go to Verification Queue</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setImportCompleted(false);
                    setSelectedFile(null);
                    setRows([]);
                    setColumnMapping([]);
                  }}
                  className="border-slate-300 font-bold h-11 px-6 rounded-xl"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  <span>Import Another File</span>
                </Button>
              </div>
            </div>
          )}

          {/* Column Mapping Status Panel */}
          {columnMapping.length > 0 && !importCompleted && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMapping((prev) => !prev)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <Columns className="w-4 h-4 text-primary" />
                  <span className="text-xs font-extrabold text-slate-900">
                    26-Column Schema Mapping Status ({mappedColumnsCount} / 26 mapped)
                  </span>
                  {columnMapping.some((m) => m.status === "missing_required") ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                      Missing Mandatory Columns
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      All Mandatory Columns Mapped
                    </span>
                  )}
                </div>
                {showMapping ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showMapping && (
                <div className="p-4 sm:p-5 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {columnMapping.map((col) => (
                      <div
                        key={col.index}
                        className={`p-2.5 rounded-xl border text-[11px] flex items-start justify-between gap-2 ${
                          col.status === "mapped"
                            ? "bg-emerald-50/40 border-emerald-200 text-slate-800"
                            : col.status === "missing_required"
                            ? "bg-rose-50 border-rose-200 text-rose-900"
                            : "bg-slate-50 border-slate-200 text-slate-500"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {col.index}. {col.canonicalName}
                            {col.required && <span className="text-rose-600 ml-1">*</span>}
                          </div>
                          <div className="text-[10px] truncate mt-0.5">
                            {col.matchedHeader
                              ? `Matched: "${col.matchedHeader}"`
                              : col.required
                              ? "Missing mandatory column"
                              : "Not present (empty)"}
                          </div>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                            col.status === "mapped"
                              ? "bg-emerald-100 text-emerald-800"
                              : col.status === "missing_required"
                              ? "bg-rose-200 text-rose-900"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {col.status === "mapped"
                            ? "OK"
                            : col.status === "missing_required"
                            ? "REQ"
                            : "OPT"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {unmappedHeaders.length > 0 && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      <strong>Unmapped columns ignored:</strong> {unmappedHeaders.join(", ")}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Validation Summary Cards */}
          {rows.length > 0 && !importCompleted && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Total Detected
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">{stats.total}</div>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-sm bg-emerald-50/20">
                <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                  Valid Records
                </div>
                <div className="text-2xl font-black text-emerald-700 mt-1">{stats.valid}</div>
              </div>

              <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm bg-rose-50/20">
                <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                  Invalid Records
                </div>
                <div className="text-2xl font-black text-rose-700 mt-1">{stats.invalid}</div>
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm bg-amber-50/20">
                <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                  Duplicate IDs
                </div>
                <div className="text-2xl font-black text-amber-800 mt-1">
                  {stats.duplicateServiceIds}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm">
                <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                  Missing Mandatory
                </div>
                <div className="text-2xl font-black text-rose-700 mt-1">
                  {stats.missingMandatory}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm">
                <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                  Invalid URLs
                </div>
                <div className="text-2xl font-black text-rose-700 mt-1">{stats.invalidUrls}</div>
              </div>
            </div>
          )}

          {/* Interactive Preview Table */}
          {rows.length > 0 && !importCompleted && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 xl:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterTab("all");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      filterTab === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    All ({rows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterTab("valid");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      filterTab === "valid"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    Valid ({stats.valid})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterTab("invalid");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      filterTab === "invalid"
                        ? "bg-rose-600 text-white"
                        : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    Invalid ({stats.invalid})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterTab("duplicate");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      filterTab === "duplicate"
                        ? "bg-amber-600 text-white"
                        : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    Duplicates ({stats.duplicate})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search ID, title, dept..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      className="pl-8 pr-3 h-9 rounded-xl border border-slate-300 text-xs w-48 sm:w-56 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <select
                    aria-label="Target import status"
                    value={initialStatus}
                    onChange={(e) =>
                      setInitialStatus(e.target.value as "pending_verification" | "draft")
                    }
                    className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="pending_verification">Import as: Pending Verification</option>
                    <option value="draft">Import as: Draft</option>
                  </select>

                  <Button
                    onClick={handleImportServices}
                    disabled={stats.valid === 0 || isImporting}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 px-4 rounded-xl text-xs flex items-center space-x-1.5 shrink-0"
                  >
                    {isImporting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Import {stats.valid} Valid Services</span>
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Row</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Service ID & Type</th>
                      <th className="py-3 px-4">Title (EN / TA) & Validation</th>
                      <th className="py-3 px-4">Category & Dept</th>
                      <th className="py-3 px-4">Mode / Fee</th>
                      <th className="py-3 px-4">Official Links</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-12 text-slate-400">
                          No rows match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((r) => (
                        <tr
                          key={r.row_id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            r.status === "invalid"
                              ? "bg-rose-50/30"
                              : r.status === "duplicate"
                              ? "bg-amber-50/20"
                              : ""
                          }`}
                        >
                          <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                            #{r.row_number}
                          </td>
                          <td className="py-3.5 px-4">
                            {r.status === "valid" ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Valid
                              </span>
                            ) : r.status === "duplicate" ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Duplicate
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                <XCircle className="w-3 h-3 mr-1" />
                                Invalid ({r.errors.length})
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-[140px]">
                            <div className="font-mono font-bold text-slate-800 text-[11px] truncate">
                              {r.service_id || <span className="text-rose-500">Missing ID</span>}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {r.service_type || <span className="text-rose-500">Missing Type</span>}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-[260px]">
                            <div className="font-bold text-slate-900 truncate">
                              {r.title_en || (
                                <span className="text-rose-500 italic">Missing English Title</span>
                              )}
                            </div>
                            <div className="text-slate-500 font-tamil text-[11px] truncate">
                              {r.title_ta || (
                                <span className="text-rose-500 italic">Missing Tamil Title</span>
                              )}
                            </div>
                            {r.errors.length > 0 && (
                              <div className="mt-1 space-y-0.5">
                                {r.errors.map((err, errIdx) => (
                                  <div key={errIdx} className="text-[10px] text-rose-600 font-medium">
                                    • {err}
                                  </div>
                                ))}
                              </div>
                            )}
                            {r.duplicateReason && (
                              <div className="mt-1 text-[10px] text-amber-700 font-medium">
                                ⚠ {r.duplicateReason}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-[180px]">
                            <div className="font-semibold text-slate-800 truncate">
                              {r.category || <span className="text-rose-500">Missing</span>}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {r.department || <span className="text-rose-500">Missing</span>}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-[140px]">
                            <div className="font-semibold text-slate-800 text-[11px] truncate">
                              {r.application_mode || "—"}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {r.fee || "—"} {r.processing_time ? `• ${r.processing_time}` : ""}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-[160px]">
                            {r.official_url && /^https?:\/\//i.test(r.official_url) ? (
                              <a
                                href={r.official_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center space-x-1 text-primary hover:underline text-[11px] truncate max-w-[150px]"
                              >
                                <span className="truncate">{r.official_url}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-[10px] text-slate-500 truncate block">
                                {r.official_url || "—"}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => setEditingRow({ ...r })}
                                title="Inspect & Edit All 26 Fields"
                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(r.row_id)}
                                title="Remove Row"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    Showing {(page - 1) * pageSize + 1} to{" "}
                    {Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length} rows
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 text-xs font-semibold"
                    >
                      Prev
                    </button>
                    <span className="px-2 font-bold text-slate-700">
                      {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 text-xs font-semibold"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Import History Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-primary" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Import Batch History</h3>
                  <p className="text-[11px] text-slate-500">
                    Audit trail of spreadsheet batches imported into Firestore
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchImportHistory}
                className="text-xs font-bold text-primary hover:underline flex items-center space-x-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Batch ID</th>
                    <th className="py-3 px-4">File Name</th>
                    <th className="py-3 px-4">Records</th>
                    <th className="py-3 px-4">Workflow Target</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        {loadingHistory
                          ? "Loading import history..."
                          : "No spreadsheet import batches recorded yet."}
                      </td>
                    </tr>
                  ) : (
                    importHistory.map((b) => (
                      <tr key={b.batchId} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-[11px] font-bold text-slate-800">
                          {b.batchId}
                        </td>
                        <td className="py-3 px-4 truncate max-w-[200px]">{b.fileName}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{b.importedCount}</td>
                        <td className="py-3 px-4 uppercase text-[10px] font-bold">
                          {b.initialStatus.replace("_", " ")}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === "completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-500">
                          {new Date(b.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <AdminFooter />
        </main>
      </div>

      {/* 26-Column Row Edit Modal */}
      <Modal
        isOpen={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title={editingRow ? `Edit Row #${editingRow.row_number} (26-Column Form)` : "Edit Row"}
        maxWidth="2xl"
      >
        {editingRow && (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q1. Service ID *</label>
                <input
                  type="text"
                  value={editingRow.service_id}
                  onChange={(e) => setEditingRow({ ...editingRow, service_id: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q2. Service Type *</label>
                <input
                  type="text"
                  value={editingRow.service_type}
                  onChange={(e) => setEditingRow({ ...editingRow, service_type: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q3. Service Title (English) *</label>
                <input
                  type="text"
                  value={editingRow.title_en}
                  onChange={(e) => setEditingRow({ ...editingRow, title_en: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q4. சேவையின் பெயர் (தமிழ்) *</label>
                <input
                  type="text"
                  value={editingRow.title_ta}
                  onChange={(e) => setEditingRow({ ...editingRow, title_ta: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-tamil"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q7. Category *</label>
                <input
                  type="text"
                  value={editingRow.category}
                  onChange={(e) => setEditingRow({ ...editingRow, category: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q8. Department Name *</label>
                <input
                  type="text"
                  value={editingRow.department}
                  onChange={(e) => setEditingRow({ ...editingRow, department: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Q5. Description (English)</label>
                <textarea
                  rows={2}
                  value={editingRow.short_desc_en}
                  onChange={(e) => setEditingRow({ ...editingRow, short_desc_en: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Q6. சேவையின் விளக்கம் (தமிழ்)</label>
                <textarea
                  rows={2}
                  value={editingRow.short_desc_ta}
                  onChange={(e) => setEditingRow({ ...editingRow, short_desc_ta: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-tamil"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q15. Application Mode</label>
                <input
                  type="text"
                  value={editingRow.application_mode}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, application_mode: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q18. Application Fee</label>
                <input
                  type="text"
                  value={editingRow.fee}
                  onChange={(e) => setEditingRow({ ...editingRow, fee: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q19. Processing Time</label>
                <input
                  type="text"
                  value={editingRow.processing_time}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, processing_time: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q20. Helpline Number</label>
                <input
                  type="text"
                  value={editingRow.helpline_number}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, helpline_number: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q16. Official Application URL</label>
                <input
                  type="text"
                  value={editingRow.official_url}
                  onChange={(e) => setEditingRow({ ...editingRow, official_url: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q17. Official Source URL</label>
                <input
                  type="text"
                  value={editingRow.source_url}
                  onChange={(e) => setEditingRow({ ...editingRow, source_url: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">
                  Q25. Official Government Document / GO / PDF URL
                </label>
                <input
                  type="text"
                  value={editingRow.official_document_url}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, official_document_url: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q11. Required Documents (EN)</label>
                <textarea
                  rows={2}
                  value={editingRow.required_documents_en}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, required_documents_en: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q12. தேவையான ஆவணங்கள் (TA)</label>
                <textarea
                  rows={2}
                  value={editingRow.required_documents_ta}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, required_documents_ta: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-tamil"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q13. Application Steps (EN)</label>
                <textarea
                  rows={2}
                  value={editingRow.application_steps_en}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, application_steps_en: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Q14. விண்ணப்பிக்கும் முறை (TA)</label>
                <textarea
                  rows={2}
                  value={editingRow.application_steps_ta}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, application_steps_ta: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-tamil"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingRow(null)}
                className="rounded-xl h-9 font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveEditedRow}
                className="bg-primary hover:bg-primary-light text-white rounded-xl h-9 font-bold"
              >
                Save & Validate
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
