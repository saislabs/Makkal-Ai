"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ServiceEditorModal } from "@/components/admin/ServiceEditorModal";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { DataTable } from "@/components/admin/DataTable";
import { BrandLoader } from "@/components/shared/BrandLoader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { GovernmentService } from "@/types/service";
import { Button } from "@/components/ui/Button";
import { sanitizeUrl } from "@/lib/security/sanitize";
import {
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Archive,
  Eye,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  ExternalLink,
  ShieldCheck,
  XCircle,
  X,
  FileText,
  Clock,
  Check,
} from "lucide-react";

function ServicesContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";

  const [services, setServices] = useState<GovernmentService[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>(initialStatus);
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Modal states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingService, setEditingService] = useState<GovernmentService | null>(null);

  const [detailModalService, setDetailModalService] = useState<GovernmentService | null>(null);

  const [verifyModalService, setVerifyModalService] = useState<GovernmentService | null>(null);
  const [verificationNotes, setVerificationNotes] = useState("");
  const [confirmAccuracy, setConfirmAccuracy] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [rejectModalService, setRejectModalService] = useState<GovernmentService | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [serviceToArchive, setServiceToArchive] = useState<GovernmentService | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<GovernmentService | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch latest services from API on mount
  useEffect(() => {
    const fetchServices = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const res = await fetch("/api/admin/services?pageSize=200", { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.message || `HTTP ${res.status}`);
        }
        if (Array.isArray(json.data)) {
          setServices(json.data);
        }
      } catch (err: any) {
        setLoadError(err?.message || "Unable to fetch latest services from server.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchServices();
  }, []);

  const handleCreate = () => {
    setEditingService(null);
    setIsEditorOpen(true);
  };

  const handleEdit = (srv: GovernmentService) => {
    setEditingService(srv);
    setIsEditorOpen(true);
  };

  const handleSave = (savedService: GovernmentService) => {
    setServices((prev) => {
      const exists = prev.some((s) => s.id === savedService.id);
      if (exists) {
        return prev.map((s) => (s.id === savedService.id ? savedService : s));
      }
      return [savedService, ...prev];
    });
    showToast(`Service "${savedService.title_en}" saved.`);
  };

  // Open Verify Modal
  const openVerifyModal = (srv: GovernmentService) => {
    setVerifyModalService(srv);
    setVerificationNotes(
      srv.verification_notes ||
        "Verified against official Tamil Nadu government portal and gazette order."
    );
    setConfirmAccuracy(false);
  };

  // Submit Verify & Publish
  const handleConfirmVerify = async () => {
    if (!verifyModalService) return;
    if (!confirmAccuracy) {
      showToast("Please check the confirmation box to verify this service.");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch(`/api/admin/services/${verifyModalService.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verification_notes: verificationNotes,
          confirm_accuracy: true,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error?.message || "Verification failed");
      }

      setServices((prev) =>
        prev.map((s) => (s.id === verifyModalService.id ? data.data : s))
      );
      showToast(
        data.data?.status === "published"
          ? `Service "${verifyModalService.title_en}" verified and published!`
          : `Service "${verifyModalService.title_en}" marked verified (queued for publication).`
      );
      setVerifyModalService(null);
    } catch (err: any) {
      showToast(err.message || "Failed to verify service");
    } finally {
      setIsVerifying(false);
    }
  };

  // Open Reject Modal
  const openRejectModal = (srv: GovernmentService) => {
    setRejectModalService(srv);
    setRejectionReason(
      "Information could not be verified against official Government sources or gazette order."
    );
  };

  // Submit Rejection
  const handleConfirmReject = async () => {
    if (!rejectModalService) return;

    setIsRejecting(true);
    try {
      const res = await fetch(`/api/admin/services/${rejectModalService.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: rejectionReason,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error?.message || "Rejection failed");
      }

      setServices((prev) =>
        prev.map((s) => (s.id === rejectModalService.id ? data.data : s))
      );
      showToast(`Service "${rejectModalService.title_en}" marked as rejected.`);
      setRejectModalService(null);
    } catch (err: any) {
      showToast(err.message || "Failed to reject service");
    } finally {
      setIsRejecting(false);
    }
  };

  const handleTogglePublish = async (id: string) => {
    const target = services.find((s) => s.id === id);
    if (!target) return;
    const nextStatus =
      target.status === "published" ? "pending_verification" : "published";

    try {
      const res = await fetch(`/api/admin/services/${id}/publish`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Permission denied or status update failed");
      }

      setServices((prev) =>
        prev.map((s) => (s.id === id ? (json.data || { ...s, status: nextStatus }) : s))
      );
      showToast(`Status updated to ${nextStatus}.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to change service status");
    }
  };

  const confirmArchive = async () => {
    if (!serviceToArchive) return;
    const id = serviceToArchive.id;

    try {
      const res = await fetch(`/api/admin/services/${id}/publish`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Archive failed");
      }

      setServices((prev) =>
        prev.map((s) => (s.id === id ? (json.data || { ...s, status: "archived" }) : s))
      );
      showToast(`Service "${serviceToArchive.title_en}" archived.`);
      setArchiveModalOpen(false);
      setServiceToArchive(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to archive service");
    }
  };

  const confirmDelete = async () => {
    if (!serviceToDelete) return;
    const id = serviceToDelete.id;

    try {
      const res = await fetch(`/api/admin/services/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }

      setServices((prev) => prev.filter((s) => s.id !== id));
      showToast(`Service "${serviceToDelete.title_en}" permanently deleted.`);
      setDeleteModalOpen(false);
      setServiceToDelete(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to delete service");
    }
  };

  const pendingCount = services.filter((s) => s.status === "pending_verification").length;
  const verifiedCount = services.filter((s) => s.status === "verified").length;
  const draftCount = services.filter((s) => s.status === "draft").length;
  const publishedCount = services.filter((s) => s.status === "published").length;
  const rejectedCount = services.filter((s) => s.status === "rejected").length;
  const archivedCount = services.filter((s) => s.status === "archived").length;

  const filteredByStatus = services.filter((s) =>
    selectedStatus === "all" ? true : s.status === selectedStatus
  );

  const filteredForExport = React.useMemo(() => {
    const q = tableSearchQuery.trim().toLowerCase();
    if (!q) return filteredByStatus;
    return filteredByStatus.filter(
      (item) =>
        item.title_en.toLowerCase().includes(q) ||
        item.title_ta.toLowerCase().includes(q) ||
        item.department_en.toLowerCase().includes(q) ||
        (item.service_id || "").toLowerCase().includes(q)
    );
  }, [filteredByStatus, tableSearchQuery]);

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredForExport.length > 0 &&
    filteredForExport.every((s) => selectedIds.includes(s.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(filteredForExport.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set(selectedIds);
      for (const s of filteredForExport) merged.add(s.id);
      setSelectedIds(Array.from(merged));
    }
  };

  const buildExportUrl = (
    format: "xlsx" | "csv",
    scope: "all" | "filtered" | "selected" | "verified"
  ) => {
    const params = new URLSearchParams({ format, resource: "services" });
    if (scope === "verified") {
      params.set("onlyVerified", "true");
    } else if (scope === "selected" && selectedIds.length > 0) {
      params.set("ids", selectedIds.join(","));
    } else if (scope === "filtered") {
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      if (tableSearchQuery.trim()) params.set("search", tableSearchQuery.trim());
    }
    return `/api/admin/export?${params.toString()}`;
  };

  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={allFilteredSelected}
          onChange={toggleSelectAllFiltered}
          aria-label="Select all visible services for export"
          className="w-4 h-4 rounded border-slate-300 text-secondary focus:ring-secondary cursor-pointer"
        />
      ),
      className: "w-10",
      cell: (srv: GovernmentService) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(srv.id)}
          onChange={() => toggleSelectId(srv.id)}
          aria-label={`Select ${srv.title_en}`}
          className="w-4 h-4 rounded border-slate-300 text-secondary focus:ring-secondary cursor-pointer"
        />
      ),
    },
    {
      header: "Service Name",
      cell: (srv: GovernmentService) => (
        <div className="max-w-[260px]">
          <div className="font-bold text-slate-900 text-sm truncate flex items-center space-x-1.5">
            {srv.service_id && (
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold shrink-0">
                {srv.service_id}
              </span>
            )}
            <span className="truncate">{srv.title_en}</span>
            {srv.status === "pending_verification" && (
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Needs Verification" />
            )}
          </div>
          <div className="text-slate-500 font-tamil text-xs truncate">{srv.title_ta}</div>
          {srv.batch_id && (
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              Import: {srv.batch_id}
            </div>
          )}
        </div>
      ),
    },
    {
      header: "Department & Category",
      cell: (srv: GovernmentService) => (
        <div className="max-w-[200px]">
          <div className="text-xs font-semibold text-slate-800 truncate">
            {srv.department_en}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {srv.category_en || srv.category_id}
          </div>
        </div>
      ),
    },
    {
      header: "Fee / Timeline",
      cell: (srv: GovernmentService) => (
        <div>
          <div className="font-bold text-slate-800 text-xs">
            {srv.fee_amount === 0 ? "FREE" : `₹${srv.fee_amount}`}
          </div>
          <div className="text-[10px] text-slate-400">{srv.processing_time_en}</div>
        </div>
      ),
    },
    {
      header: "Official Links",
      cell: (srv: GovernmentService) => {
        const safePortal = sanitizeUrl(srv.official_url);
        return (
          <div className="max-w-[140px] space-y-0.5">
            {safePortal && (
              <a
                href={safePortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-primary hover:underline text-[11px] truncate max-w-full font-medium"
                title={safePortal}
              >
                <span className="truncate">Portal</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            )}
            {srv.source_url && (
              <div className="text-[10px] text-slate-600 truncate" title={srv.source_url}>
                Source: {srv.source_url}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: "Status",
      cell: (srv: GovernmentService) => (
        <button
          type="button"
          onClick={() => {
            if (srv.status === "pending_verification") {
              openVerifyModal(srv);
            } else {
              handleTogglePublish(srv.id);
            }
          }}
          aria-label={
            srv.status === "pending_verification"
              ? `Verify ${srv.title_en}`
              : `Toggle publish status for ${srv.title_en}`
          }
          title={
            srv.status === "pending_verification"
              ? "Click to Verify"
              : "Click to toggle status"
          }
        >
          <StatusBadge status={srv.status} className="cursor-pointer" />
        </button>
      ),
    },
    {
      header: "Verification",
      cell: (srv: GovernmentService) => (
        <div className="text-[11px]">
          <div className="text-slate-700 font-medium">
            {srv.verification_date || srv.last_verified_date || "—"}
          </div>
          <div className="text-[10px] text-slate-600 truncate max-w-[110px]">
            {srv.verified_by || "Unverified"}
          </div>
        </div>
      ),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (srv: GovernmentService) => (
        <div className="flex items-center justify-end space-x-1">
          {/* Submit Draft for Verification */}
          {srv.status === "draft" && (
            <button
              type="button"
              onClick={() => handleTogglePublish(srv.id)}
              className="p-1.5 rounded-lg text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold flex items-center space-x-1 text-[11px] transition-colors"
              title="Submit Draft for Verification"
              aria-label={`Submit ${srv.title_en} for verification`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Submit</span>
            </button>
          )}

          {/* Quick Approve & Publish button for verified services */}
          {srv.status === "verified" && (
            <button
              type="button"
              onClick={() => handleTogglePublish(srv.id)}
              className="p-1.5 rounded-lg text-emerald-800 bg-emerald-100 hover:bg-emerald-200 font-bold flex items-center space-x-1 text-[11px] transition-colors"
              title="Approve and Publish to Live Portal"
              aria-label={`Approve and publish ${srv.title_en}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Publish</span>
            </button>
          )}

          {/* Quick Verify button for pending services */}
          {srv.status === "pending_verification" && (
            <button
              type="button"
              onClick={() => openVerifyModal(srv)}
              className="p-1.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold flex items-center space-x-1 text-[11px] transition-colors"
              title="Verify service record"
              aria-label={`Verify ${srv.title_en}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Verify</span>
            </button>
          )}

          {/* Quick Reject button for pending services */}
          {srv.status === "pending_verification" && (
            <button
              type="button"
              onClick={() => openRejectModal(srv)}
              className="p-1.5 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 font-bold flex items-center space-x-1 text-[11px] transition-colors"
              title="Reject this service"
              aria-label={`Reject ${srv.title_en}`}
            >
              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {/* View Details Modal */}
          <button
            type="button"
            onClick={() => setDetailModalService(srv)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            title="View Full Service Details"
            aria-label={`View details for ${srv.title_en}`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Public Preview */}
          <Link
            href={`/services/${srv.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            title="Citizen View"
            aria-label={`Open citizen preview for ${srv.title_en}`}
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          {/* Edit Service */}
          <button
            type="button"
            onClick={() => handleEdit(srv)}
            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
            title="Edit Service"
            aria-label={`Edit ${srv.title_en}`}
          >
            <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Archive Service */}
          <button
            type="button"
            onClick={() => {
              setServiceToArchive(srv);
              setArchiveModalOpen(true);
            }}
            className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50"
            title="Archive Service"
            aria-label={`Archive ${srv.title_en}`}
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Delete Service */}
          <button
            type="button"
            onClick={() => {
              setServiceToDelete(srv);
              setDeleteModalOpen(true);
            }}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
            title="Delete Service"
            aria-label={`Delete ${srv.title_en}`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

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
          title="Service Management"
          subtitle="Add, edit, verify, and publish Tamil Nadu public service guides"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        {toastMessage && (
          <div className="bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 text-center animate-in slide-in-from-top-1 flex items-center justify-center space-x-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {loadError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {loadError}
            </div>
          )}

          {/* Header Action & Filter Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 mr-1">Status:</span>

              <button
                type="button"
                onClick={() => setSelectedStatus("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                All ({services.length})
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("pending_verification")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                  selectedStatus === "pending_verification"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pending ({pendingCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("verified")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "verified"
                    ? "bg-blue-700 text-white"
                    : "bg-blue-50 text-blue-900 hover:bg-blue-100"
                }`}
              >
                Verified ({verifiedCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("published")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "published"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Published ({publishedCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("draft")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "draft"
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Draft ({draftCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("rejected")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "rejected"
                    ? "bg-rose-600 text-white"
                    : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                }`}
              >
                Rejected ({rejectedCount})
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus("archived")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedStatus === "archived"
                    ? "bg-slate-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Archived ({archivedCount})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={buildExportUrl("xlsx", selectedIds.length > 0 ? "selected" : selectedStatus !== "all" || tableSearchQuery.trim() ? "filtered" : "all")}
                className="inline-flex items-center space-x-1.5 px-3.5 h-10 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
                title="Download 26-column Excel workbook matching current selection or filter"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>
                  Export Excel
                  {selectedIds.length > 0
                    ? ` (${selectedIds.length} Selected)`
                    : selectedStatus !== "all" || tableSearchQuery.trim()
                    ? ` (Filtered: ${filteredForExport.length})`
                    : " (All)"}
                </span>
              </a>

              <a
                href={buildExportUrl("xlsx", "verified")}
                className="inline-flex items-center space-x-1.5 px-3 h-10 rounded-xl border border-slate-300 bg-white hover:border-emerald-500 text-slate-700 hover:text-emerald-700 text-xs font-bold transition-colors"
                title="Export only Admin-Verified & Published services (26 columns)"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Verified (.xlsx)</span>
              </a>

              <a
                href={buildExportUrl("csv", selectedIds.length > 0 ? "selected" : selectedStatus !== "all" || tableSearchQuery.trim() ? "filtered" : "all")}
                className="inline-flex items-center space-x-1.5 px-3 h-10 rounded-xl border border-slate-300 bg-white hover:border-secondary text-slate-700 hover:text-secondary text-xs font-bold transition-colors"
                title="Download 26-column UTF-8 CSV (formula-injection protected)"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export CSV</span>
              </a>

              <Link href="/admin/services/import">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-300 hover:border-primary text-slate-700 hover:text-primary font-bold flex items-center space-x-1.5 h-10 rounded-xl"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Upload Excel / CSV</span>
                </Button>
              </Link>

              <Button
                onClick={handleCreate}
                variant="default"
                size="sm"
                className="bg-primary hover:bg-primary-light font-bold flex items-center space-x-2 h-10 rounded-xl"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add New Service</span>
              </Button>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-900">
                {selectedIds.length} service(s) selected for targeted 26-column export
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={buildExportUrl("xlsx", "selected")}
                  className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-800 transition-colors"
                >
                  Download Selected (.xlsx)
                </a>
                <a
                  href={buildExportUrl("csv", "selected")}
                  className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 transition-colors"
                >
                  Download Selected (.csv)
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center">
              <BrandLoader size="md" label="MAKKAL AI" sublabel="Loading government service catalog..." />
            </div>
          ) : (
            <DataTable
              data={filteredByStatus}
              columns={columns}
              searchPlaceholder="Search services by ID, English/Tamil title, department..."
              onSearchChange={setTableSearchQuery}
              searchFilter={(item, query) =>
                item.title_en.toLowerCase().includes(query) ||
                item.title_ta.toLowerCase().includes(query) ||
                item.department_en.toLowerCase().includes(query) ||
                (item.service_id || "").toLowerCase().includes(query)
              }
              pageSize={8}
            />
          )}

          <AdminFooter />
        </main>
      </div>

      {/* Service Editor Modal (React Hook Form + Zod) */}
      <ServiceEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        service={editingService}
        onSave={handleSave}
      />

      {/* Confirm Archival Dialog */}
      <ConfirmDialog
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
        onConfirm={confirmArchive}
        title="Confirm Service Archival"
        description={`Are you sure you want to archive "${serviceToArchive?.title_en}"? It will be hidden from citizen searches.`}
        confirmLabel="Archive Service"
        isDestructive={true}
      />

      {/* Confirm Permanent Delete Dialog */}
      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Confirm Permanent Delete"
        description={`Permanently delete "${serviceToDelete?.title_en}"? This action cannot be undone and is recorded in the audit log.`}
        confirmLabel="Delete Permanently"
        isDestructive={true}
      />

      {/* Verify Service Modal */}
      <Modal
        isOpen={Boolean(verifyModalService)}
        onClose={() => setVerifyModalService(null)}
        title="Verify Government Service"
        description="Confirm details match the official portal or Gazette Order."
        maxWidth="xl"
      >
        {verifyModalService && (
          <div className="space-y-4">
            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">Service Title</div>
                <div className="font-bold text-slate-900 text-sm">{verifyModalService.title_en}</div>
                <div className="text-slate-600 font-tamil">{verifyModalService.title_ta}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                <div>
                  <span className="text-slate-600 font-medium">Department:</span>{" "}
                  <span className="font-semibold text-slate-800">{verifyModalService.department_en}</span>
                </div>
                <div>
                  <span className="text-slate-600 font-medium">Fee:</span>{" "}
                  <span className="font-semibold text-slate-800">
                    {verifyModalService.fee_amount === 0 ? "Free" : `₹${verifyModalService.fee_amount}`}
                  </span>
                </div>
              </div>

              {sanitizeUrl(verifyModalService.official_url) && (
                <div className="pt-1 border-t border-slate-200/60">
                  <div className="text-[10px] font-bold text-slate-600 uppercase">Official Source Link</div>
                  <a
                    href={sanitizeUrl(verifyModalService.official_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-primary hover:underline font-mono text-[11px] break-all"
                  >
                    <span>{verifyModalService.official_url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="verify-notes-input" className="block text-xs font-bold text-slate-700">
                Verification Notes / Gazette Reference
              </label>
              <textarea
                id="verify-notes-input"
                rows={2}
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                placeholder="e.g. Verified with G.O. Ms No. 34 / Revenue Dept portal specifications."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <label className="flex items-start space-x-2.5 cursor-pointer bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
              <input
                type="checkbox"
                checked={confirmAccuracy}
                onChange={(e) => setConfirmAccuracy(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs text-emerald-950 font-medium leading-relaxed">
                I confirm that the service details and official source URL are accurate (separate Super Admin publication confirmation follows).
              </span>
            </label>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setVerifyModalService(null)} className="rounded-xl h-9 font-bold">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmVerify}
                disabled={!confirmAccuracy || isVerifying}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-9 font-bold flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{isVerifying ? "Verifying..." : "Confirm Verification"}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectModalService)}
        onClose={() => setRejectModalService(null)}
        title="Reject Service"
        description={rejectModalService ? `Mark "${rejectModalService.title_en}" as rejected.` : undefined}
        maxWidth="md"
      >
        {rejectModalService && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              You are rejecting <strong>{rejectModalService.title_en}</strong>. It will remain hidden from citizens until revised.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="reject-reason-input" className="block text-xs font-bold text-slate-700">
                Rejection Reason
              </label>
              <textarea
                id="reject-reason-input"
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setRejectModalService(null)} className="rounded-xl h-9 font-bold">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmReject}
                disabled={isRejecting}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl h-9 font-bold"
              >
                {isRejecting ? "Rejecting..." : "Confirm Rejection"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* View Full Service Detail Modal */}
      <Modal
        isOpen={Boolean(detailModalService)}
        onClose={() => setDetailModalService(null)}
        title={detailModalService?.title_en || "Service Details"}
        description={detailModalService?.title_ta}
        maxWidth="2xl"
      >
        {detailModalService && (
          <div className="space-y-4 text-xs text-slate-700">
            <div>
              <span className="font-bold text-slate-900">Description: </span>
              <span>{detailModalService.short_desc_en}</span>
            </div>
            <div className="font-tamil text-slate-600">
              <span className="font-bold text-slate-900 font-sans">விளக்கம்: </span>
              <span>{detailModalService.short_desc_ta}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <div className="text-slate-600 text-[10px] uppercase font-bold">Department</div>
                <div className="font-bold text-slate-800">{detailModalService.department_en}</div>
              </div>
              <div>
                <div className="text-slate-600 text-[10px] uppercase font-bold">Category</div>
                <div className="font-bold text-slate-800">
                  {detailModalService.category_en || detailModalService.category_id}
                </div>
              </div>
              <div>
                <div className="text-slate-600 text-[10px] uppercase font-bold">Fee</div>
                <div className="font-bold text-slate-800">
                  {detailModalService.fee_amount === 0 ? "Free" : `₹${detailModalService.fee_amount}`}
                </div>
              </div>
              <div>
                <div className="text-slate-600 text-[10px] uppercase font-bold">Timeline</div>
                <div className="font-bold text-slate-800">{detailModalService.processing_time_en}</div>
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-900 mb-1">Eligibility:</div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-600 pl-1">
                {detailModalService.eligibility_en?.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="font-bold text-slate-900 mb-1">Required Documents:</div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-600 pl-1">
                {detailModalService.required_documents?.map((d, idx) => (
                  <li key={idx}>
                    {d.name_en} {d.name_ta && `(${d.name_ta})`}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="font-bold text-slate-900 mb-1">Official Links:</div>
              <div className="space-y-1">
                {sanitizeUrl(detailModalService.official_url) && (
                  <div>
                    <span className="text-slate-600">Official Portal: </span>
                    <a
                      href={sanitizeUrl(detailModalService.official_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline font-mono break-all"
                    >
                      {detailModalService.official_url}
                    </a>
                  </div>
                )}
                {detailModalService.source_url && sanitizeUrl(detailModalService.source_url) && (
                  <div>
                    <span className="text-slate-600">Gazette/Source: </span>
                    <a
                      href={sanitizeUrl(detailModalService.source_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline font-mono break-all"
                    >
                      {detailModalService.source_url}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {detailModalService.verification_notes && (
              <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-900">
                <div className="font-bold text-[10px] uppercase">Verification Notes</div>
                <div>{detailModalService.verification_notes}</div>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setDetailModalService(null)} className="rounded-xl h-9 font-bold">
                Close
              </Button>
              {detailModalService.status === "pending_verification" && (
                <Button
                  size="sm"
                  onClick={() => {
                    const target = detailModalService;
                    setDetailModalService(null);
                    openVerifyModal(target);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-9 font-bold"
                >
                  Verify Record
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#F8FAFC] p-6">
          <BrandLoader
            size="lg"
            label="MAKKAL AI Admin"
            sublabel="Loading services console..."
          />
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
