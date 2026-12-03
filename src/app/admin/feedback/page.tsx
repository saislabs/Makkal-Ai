"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type { CitizenFeedback } from "@/lib/data/admin-mock";
import { Star, MessageSquare, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function AdminFeedbackPage() {
  const [feedbackList, setFeedbackList] = useState<CitizenFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CitizenFeedback | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    fetch("/api/admin/feedback", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || `HTTP ${res.status}`);
        }
        if (Array.isArray(json.data)) {
          setFeedbackList(json.data);
        }
      })
      .catch((err) => setActionError(err?.message || "Failed to load feedback submissions."))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkReviewed = async (id: string) => {
    setActionError("");
    try {
      const res = await fetch(`/api/admin/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "reviewed" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update feedback status");
      }
      setFeedbackList((prev) =>
        prev.map((fb) => (fb.id === id ? { ...fb, status: "reviewed" } : fb))
      );
    } catch (err: any) {
      setActionError(err?.message || "Failed to mark feedback as reviewed.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError("");
    try {
      const res = await fetch(`/api/admin/feedback/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete permission denied or failed");
      }
      setFeedbackList((prev) => prev.filter((fb) => fb.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      setActionError(err?.message || "Failed to delete feedback submission.");
      setDeleteTarget(null);
    }
  };

  const totalCount = feedbackList.length;
  const reviewedCount = feedbackList.filter((f) => f.status === "reviewed").length;
  const avgRating =
    totalCount > 0
      ? (feedbackList.reduce((acc, f) => acc + (f.rating || 0), 0) / totalCount).toFixed(1)
      : "—";
  const resolutionPct =
    totalCount > 0 ? `${Math.round((reviewedCount / totalCount) * 100)}%` : "—";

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
          title="Citizen Feedback"
          subtitle="Review real citizen ratings and suggestions submitted on public pages"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {actionError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {actionError}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-semibold">Average Rating</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 flex items-center space-x-2">
                <span>{avgRating === "—" ? "—" : `${avgRating} / 5.0`}</span>
                {avgRating !== "—" && <Star className="w-4 h-4 fill-amber-400 text-amber-400" />}
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-semibold">Total Submissions</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {loading ? "—" : totalCount}
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs text-slate-500 font-semibold">Reviewed Rate</span>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                {loading ? "—" : resolutionPct}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-400">
              Loading citizen feedback...
            </div>
          ) : feedbackList.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No citizen feedback submissions yet</div>
              <p className="text-xs text-slate-400">
                Feedback submitted through the public portal will appear here for review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {feedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm break-words">{fb.citizen_name}</span>
                        {fb.contact && <span className="text-xs text-slate-600">({fb.contact})</span>}
                        <Badge variant={fb.status === "reviewed" ? "success" : "warning"}>
                          {fb.status === "reviewed" ? "Reviewed" : "Pending Review"}
                        </Badge>
                      </div>
                      <div className="text-xs text-secondary font-semibold mt-0.5 break-words">
                        Topic: {fb.service_topic}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0" aria-label={`Rating ${fb.rating} out of 5`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          aria-hidden="true"
                          className={`w-4 h-4 ${
                            s <= fb.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed break-words">
                    &ldquo;{fb.feedback_text}&rdquo;
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                    <span>Received: {new Date(fb.date).toLocaleString()}</span>
                    <div className="flex items-center gap-2">
                      {fb.status === "pending" && (
                        <Button
                          onClick={() => handleMarkReviewed(fb.id)}
                          variant="outline"
                          size="sm"
                          className="text-xs"
                        >
                          Mark as Reviewed
                        </Button>
                      )}
                      <Button
                        onClick={() => setDeleteTarget(fb)}
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete feedback from ${fb.citizen_name}`}
                        className="text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <AdminFooter />
        </main>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Citizen Feedback"
        description={`Permanently delete feedback submitted by "${deleteTarget?.citizen_name}"?`}
        confirmLabel="Delete Feedback"
        isDestructive={true}
      />
    </div>
  );
}
