import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  message?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = "Loading public services information...",
  className,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "py-16 px-6 text-center flex flex-col items-center justify-center space-y-3",
        className
      )}
    >
      <Loader2 className="w-8 h-8 text-secondary animate-spin" aria-hidden="true" />
      <p className="text-xs sm:text-sm font-semibold text-slate-600">{message}</p>
    </div>
  );
};
