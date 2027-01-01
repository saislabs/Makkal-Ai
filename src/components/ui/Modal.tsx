"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  badge?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  badge,
  children,
  footer,
  className,
  maxWidth = "2xl",
}) => {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const firstFocusable =
        container.querySelector<HTMLElement>(
          'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
        ) ||
        container.querySelector<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
      if (firstFocusable) firstFocusable.focus();
      else container.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const maxWidthClass = {
    sm: "sm:max-w-md",
    md: "sm:max-w-xl",
    lg: "sm:max-w-2xl",
    xl: "sm:max-w-3xl",
    "2xl": "sm:max-w-[780px]",
    "3xl": "sm:max-w-[860px]",
    "4xl": "sm:max-w-[920px]",
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Spacious Dialog Window (Full-screen on Mobile, 760-900px max on Desktop) */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl bg-[#F4F8FD] shadow-2xl z-10 overflow-hidden border-0 sm:border sm:border-slate-200 flex flex-col outline-none animate-scale-in",
          maxWidthClass,
          className
        )}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 sm:px-7 py-4 sm:py-5 bg-white border-b border-slate-200 shrink-0">
          <div className="space-y-1 min-w-0">
            {badge && (
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#EAF3FF] text-[#0066CC] text-xs font-bold">
                {badge}
              </span>
            )}
            {title && (
              <h2 id={titleId} className="text-lg sm:text-2xl font-extrabold text-[#07152D] leading-snug">
                {title}
              </h2>
            )}
            {description && (
              <p id={descId} className="text-sm text-slate-600 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-[#07152D] hover:bg-slate-100 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">{children}</div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="sticky bottom-0 z-10 px-5 sm:px-7 py-4 bg-white border-t border-slate-200 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
