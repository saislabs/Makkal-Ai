"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  UploadCloud,
  FileSpreadsheet,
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
  X,
  ShieldCheck,
  Info,
} from "lucide-react";

interface PreviewRow {
  row_id: string;
  row_number: number;
  title_en: string;
  title_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  category: string;
  department: string;
  eligibility: string;
  required_documents: string;
  application_steps: string;
  fee: string | number;
  official_url: string;
  source_url: string;
  verification_date: string;
  status: "valid" | "invalid" | "duplicate";
  errors: string[];
  isDuplicate: boolean;
  duplicateReason?: string;
}

interface ImportStats {
  total: number;
  valid: number;
  invalid: number;
  duplicate: number;
}

export default function BulkServiceImportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importCompleted, setImportCompleted] = useState(false);
  const [importedBatchInfo, setImportedBatchInfo] = useState<{
    batchId: string;
    count: number;
  } | null>(null);

  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [stats, setStats] = useState<ImportStats>({
    total: 0,
    valid: 0,
    invalid: 0,
    duplicate: 0,
  });

  const [filterTab, setFilterTab] = useState<
    "all" | "valid" | "invalid" | "duplicate"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Editing modal state
  const [editingRow, setEditingRow] = useState<PreviewRow | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "info") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Download official template
  const handleDownloadTemplate = async () => {
    try {
      showToast("Generating Excel template...", "info");
      const res = await fetch("/api/admin/services/import/template");
      if (!res.ok) throw new Error("Failed to download template");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "makkal_ai_services_template.xlsx";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast("Template downloaded successfully!", "success");
    } catch (err: any) {
      showToast(err.message || "Failed to download template", "error");
    }
  };

  // 2. File Selection & Parsing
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
    const validExtensions = [".xlsx", ".csv"];
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!validExtensions.includes(ext)) {
      showToast("Please upload a valid Excel (.xlsx) or CSV file.", "error");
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

      setRows(data.data.rows);
      setStats(data.data.stats);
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

  // 3. Remove row from preview
  const handleRemoveRow = (rowId: string) => {
    setRows((prev) => {
      const updated = prev.filter((r) => r.row_id !== rowId);
      recalcStats(updated);
      return updated;
    });
    showToast("Row removed from import preview.", "info");
  };

  // Recalculate stats helper
  const recalcStats = (currentRows: PreviewRow[]) => {
    const valid = currentRows.filter((r) => r.status === "valid").length;
    const invalid = currentRows.filter((r) => r.status === "invalid").length;
    const duplicate = currentRows.filter((r) => r.status === "duplicate").length;
    setStats({
      total: currentRows.length,
      valid,
      invalid,
      duplicate,
    });
  };

  // 4. Save Edited Row in Preview
  const handleSaveEditedRow = () => {
    if (!editingRow) return;

    // Local validation & duplicate re-evaluation
    const errors: string[] = [];
    if (!editingRow.title_en?.trim() || editingRow.title_en.trim().length < 2)
      errors.push("English service name required");
    if (!editingRow.title_ta?.trim() || editingRow.title_ta.trim().length < 2)
      errors.push("Tamil service name required");
    if (!editingRow.short_desc_en?.trim() || editingRow.short_desc_en.trim().length < 5)
      errors.push("English summary required (min 5 chars)");
    if (!editingRow.short_desc_ta?.trim() || editingRow.short_desc_ta.trim().length < 5)
      errors.push("Tamil summary required (min 5 chars)");
    if (!editingRow.category?.trim())
      errors.push("Category is required");
    if (!editingRow.department?.trim())
      errors.push("Department is required");
    if (!editingRow.official_url?.startsWith("http"))
      errors.push("Valid official URL starting with http:// or https:// required");
    if (!editingRow.source_url?.trim())
      errors.push("Official Source URL / Gazette reference required");

    const normalizedTitle = editingRow.title_en?.trim().toLowerCase() || "";
    const conflictsInSheet = rows.some(
      (r) =>
        r.row_id !== editingRow.row_id &&
        r.title_en?.trim().toLowerCase() === normalizedTitle
    );

    const status: "valid" | "invalid" | "duplicate" =
      errors.length > 0 ? "invalid" : conflictsInSheet ? "duplicate" : "valid";

    const updatedRow: PreviewRow = {
      ...editingRow,
      isDuplicate: conflictsInSheet,
      duplicateReason: conflictsInSheet
        ? `Duplicate title "${editingRow.title_en}" in upload sheet`
        : undefined,
      status,
      errors,
    };

    setRows((prev) => {
      const next = prev.map((r) =>
        r.row_id === updatedRow.row_id ? updatedRow : r
      );
      recalcStats(next);
      return next;
    });

    setEditingRow(null);
    showToast("Row updated and re-validated.", "success");
  };

  // 5. Final Batch Import
  const handleImportServices = async () => {
    const rowsToImport = rows.filter((r) => r.status === "valid");

    if (rowsToImport.length === 0) {
      showToast("There are no valid rows to import. Please correct errors first.", "error");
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
      });

      showToast(
        `Successfully imported ${data.data.importedCount} services in Pending Verification!`,
        "success"
      );
    } catch (err: any) {
      showToast(err.message || "Failed to complete service import", "error");
    } finally {
      setIsImporting(false);
    }
  };

  // Filtered rows
  const filteredRows = rows.filter((r) => {
    if (filterTab !== "all" && r.status !== filterTab) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.title_en.toLowerCase().includes(q) ||
      r.title_ta.toLowerCase().includes(q) ||
      r.department.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
  const paginatedRows = filteredRows.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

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
          title="Bulk Service Import"
          subtitle="Upload government service catalogs via Excel/CSV for automated validation and verification"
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
          {/* Breadcrumb & Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin/services"
              className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-primary transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Services List</span>
            </Link>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center space-x-2 px-3.5 py-2 bg-white border border-slate-300 hover:border-primary text-slate-700 hover:text-primary rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>Download Excel Template (.xlsx)</span>
            </button>
          </div>

          {/* Upload Zone Card */}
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
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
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
                  accept=".xlsx, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="max-w-md mx-auto space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                    {isParsing ? (
                      <RefreshCw className="w-7 h-7 animate-spin" />
                    ) : (
                      <UploadCloud className="w-7 h-7" />
                    )}
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                    {isParsing
                      ? "Analyzing and validating spreadsheet..."
                      : selectedFile
                      ? selectedFile.name
                      : "Drag & drop your Excel file here, or browse"}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Supports <strong>.xlsx</strong> and{" "}
                    <strong>.csv</strong> with English and Tamil service details.
                    Duplicate titles are auto-detected.
                  </p>
                  <div className="pt-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                      Max file size: 5MB • 13 Standard Catalog Columns
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Success Card after Import */}
          {importCompleted && importedBatchInfo && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-8 shadow-sm text-center space-y-4 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Import Batch Completed Successfully!
                </h3>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">
                  <strong>{importedBatchInfo.count} services</strong> have been
                  imported with status{" "}
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                    PENDING_VERIFICATION
                  </span>
                  . Authorized officers can now verify and publish them.
                </p>
              </div>

              <div className="inline-block bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-mono text-slate-600">
                Batch Reference: <strong>{importedBatchInfo.batchId}</strong>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                <Button
                  onClick={() =>
                    router.push("/admin/services?status=pending_verification")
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
                    setStats({ total: 0, valid: 0, invalid: 0, duplicate: 0 });
                  }}
                  className="border-slate-300 font-bold h-11 px-6 rounded-xl"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  <span>Import Another File</span>
                </Button>
              </div>
            </div>
          )}

          {/* Statistics Bar */}
          {rows.length > 0 && !importCompleted && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Total Extracted
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {stats.total}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Rows in sheet</div>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-sm bg-emerald-50/20">
                <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Valid Rows</span>
                </div>
                <div className="text-2xl font-black text-emerald-700 mt-1">
                  {stats.valid}
                </div>
                <div className="text-[11px] text-emerald-600 mt-0.5">
                  Ready to import
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm bg-rose-50/20">
                <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider flex items-center space-x-1">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Invalid Rows</span>
                </div>
                <div className="text-2xl font-black text-rose-700 mt-1">
                  {stats.invalid}
                </div>
                <div className="text-[11px] text-rose-600 mt-0.5">
                  Need edits or fixes
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm bg-amber-50/20">
                <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Duplicate Rows</span>
                </div>
                <div className="text-2xl font-black text-amber-800 mt-1">
                  {stats.duplicate}
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">
                  Already in catalog
                </div>
              </div>
            </div>
          )}

          {/* Interactive Preview Table Section */}
          {rows.length > 0 && !importCompleted && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Filter Tabs & Search Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0">
                  <button
                    onClick={() => {
                      setFilterTab("all");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      filterTab === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    All ({rows.length})
                  </button>
                  <button
                    onClick={() => {
                      setFilterTab("valid");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      filterTab === "valid"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    Valid ({stats.valid})
                  </button>
                  <button
                    onClick={() => {
                      setFilterTab("invalid");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      filterTab === "invalid"
                        ? "bg-rose-600 text-white"
                        : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    Invalid ({stats.invalid})
                  </button>
                  <button
                    onClick={() => {
                      setFilterTab("duplicate");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      filterTab === "duplicate"
                        ? "bg-amber-600 text-white"
                        : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    Duplicates ({stats.duplicate})
                  </button>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter preview rows..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      className="pl-8 pr-3 h-9 rounded-xl border border-slate-300 text-xs w-48 sm:w-60 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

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

              {/* Table Data */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Row #</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Service Name (EN / TA)</th>
                      <th className="py-3 px-4">Category & Dept</th>
                      <th className="py-3 px-4">Fee</th>
                      <th className="py-3 px-4">Official Links</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-slate-400">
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
                          <td className="py-3.5 px-4 max-w-[240px]">
                            <div className="font-bold text-slate-900 truncate">
                              {r.title_en || (
                                <span className="text-rose-500 italic">
                                  Missing English Title
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 font-tamil text-[11px] truncate">
                              {r.title_ta || "Missing Tamil Title"}
                            </div>
                            {r.errors.length > 0 && (
                              <div className="mt-1 space-y-0.5">
                                {r.errors.map((err, errIdx) => (
                                  <div
                                    key={errIdx}
                                    className="text-[10px] text-rose-600 font-medium"
                                  >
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
                              {r.category || "Unassigned"}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {r.department || "General Department"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-800">
                            {Number(r.fee) === 0 ? "FREE" : `₹${r.fee}`}
                          </td>
                          <td className="py-3.5 px-4 max-w-[160px]">
                            {r.official_url ? (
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
                              <span className="text-rose-500 text-[10px] italic">
                                Missing URL
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center space-x-1">
                              <button
                                onClick={() => setEditingRow({ ...r })}
                                title="Edit Row Data"
                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleRemoveRow(r.row_id)}
                                title="Remove Row from Import"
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    Showing {(page - 1) * pageSize + 1} to{" "}
                    {Math.min(page * pageSize, filteredRows.length)} of{" "}
                    {filteredRows.length} rows
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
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

          <AdminFooter />
        </main>
      </div>

      {/* Row Edit Modal */}
      <Modal
        isOpen={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title={editingRow ? `Edit Row #${editingRow.row_number} Before Import` : "Edit Row"}
        maxWidth="2xl"
      >
        {editingRow && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">
                  Service Name (English)*
                </label>
                <input
                  type="text"
                  value={editingRow.title_en}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, title_en: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">
                  Service Name (Tamil)*
                </label>
                <input
                  type="text"
                  value={editingRow.title_ta}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, title_ta: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary font-tamil"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">
                  Description (English)*
                </label>
                <textarea
                  rows={2}
                  value={editingRow.short_desc_en}
                  onChange={(e) =>
                    setEditingRow({
                      ...editingRow,
                      short_desc_en: e.target.value,
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">
                  Description (Tamil)*
                </label>
                <textarea
                  rows={2}
                  value={editingRow.short_desc_ta}
                  onChange={(e) =>
                    setEditingRow({
                      ...editingRow,
                      short_desc_ta: e.target.value,
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary font-tamil"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Category</label>
                <input
                  type="text"
                  value={editingRow.category}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, category: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Department</label>
                <input
                  type="text"
                  value={editingRow.department}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, department: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Application Fee (₹)</label>
                <input
                  type="number"
                  value={editingRow.fee}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, fee: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">
                  Official Website URL*
                </label>
                <input
                  type="url"
                  value={editingRow.official_url}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, official_url: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">
                  Official Source / Gazette URL
                </label>
                <input
                  type="text"
                  value={editingRow.source_url}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, source_url: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">
                  Required Documents (semicolon separated)
                </label>
                <input
                  type="text"
                  value={editingRow.required_documents}
                  onChange={(e) =>
                    setEditingRow({
                      ...editingRow,
                      required_documents: e.target.value,
                    })
                  }
                  placeholder="Aadhaar Card; Ration Card; Photo"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary"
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
