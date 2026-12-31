"use client";

import React from "react";
import { InAppNotification } from "@/types/csc";
import { AlertTriangle, Bell, CheckCircle2, Clock, X, XCircle } from "lucide-react";

interface BookingNotificationBarProps {
  notifications: InAppNotification[];
  language: "ta" | "en";
  onDismiss: (id: string) => void;
  onClearAll: () => void;
}

export const BookingNotificationBar: React.FC<BookingNotificationBarProps> = ({
  notifications,
  language,
  onDismiss,
  onClearAll,
}) => {
  if (notifications.length === 0) return null;
  const isTa = language === "ta";
  const latest = notifications[0];

  const getStyle = (type: InAppNotification["type"]) => {
    switch (type) {
      case "hold_expiring":
        return {
          wrap: "bg-[#FFF8E6] border-[#E8A317] text-[#172B4D]",
          icon: <AlertTriangle className="w-4 h-4 text-[#E8A317] shrink-0" />,
        };
      case "booking_confirmed":
      case "booking_completed":
      case "booking_submitted":
        return {
          wrap: "bg-[#ECFDF5] border-[#16A36A] text-[#172B4D]",
          icon: <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />,
        };
      case "booking_rejected":
      case "booking_cancelled":
        return {
          wrap: "bg-[#FEF2F2] border-[#DC4545] text-[#172B4D]",
          icon: <XCircle className="w-4 h-4 text-[#DC4545] shrink-0" />,
        };
      default:
        return {
          wrap: "bg-[#EAF3FF] border-[#1267C5] text-[#172B4D]",
          icon: <Clock className="w-4 h-4 text-[#1267C5] shrink-0" />,
        };
    }
  };

  const style = getStyle(latest.type);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 shadow-sm transition-all ${style.wrap}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="mt-0.5">{style.icon}</div>
        <div className="text-xs min-w-0">
          <div className="font-extrabold flex items-center gap-2">
            <span>{isTa ? latest.title_ta : latest.title_en}</span>
            {notifications.length > 1 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/80 text-[10px] font-bold text-[#0B2D55] border border-slate-200">
                <Bell className="w-2.5 h-2.5" />
                {notifications.length}
              </span>
            )}
          </div>
          <p className="text-[11px] opacity-90 mt-0.5">
            {isTa ? latest.message_ta : latest.message_en}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {notifications.length > 1 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[10px] font-bold underline px-2 py-1 text-slate-600 hover:text-slate-900"
          >
            {isTa ? "அனைத்தும் மூடு" : "Clear all"}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(latest.id)}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg hover:bg-black/5 text-slate-500"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
