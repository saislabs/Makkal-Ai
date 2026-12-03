import React from "react";
import { Badge } from "@/components/ui/Badge";
import { ServiceStatus } from "@/types/service";

interface StatusBadgeProps {
  status: ServiceStatus | "active" | "needs_review" | string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  switch (status) {
    case "published":
    case "active":
      return (
        <Badge variant="success" className={className}>
          Published
        </Badge>
      );
    case "verified":
      return (
        <Badge variant="verified" className={className}>
          Verified
        </Badge>
      );
    case "pending_verification":
    case "needs_review":
      return (
        <Badge variant="warning" className={className}>
          Pending Verification
        </Badge>
      );
    case "draft":
      return (
        <Badge variant="outline" className={className}>
          Draft
        </Badge>
      );
    case "rejected":
    case "destructive":
      return (
        <Badge variant="destructive" className={className}>
          Rejected
        </Badge>
      );
    case "archived":
      return (
        <Badge variant="outline" className={`text-slate-500 bg-slate-100 ${className || ""}`}>
          Archived
        </Badge>
      );
    default:
      return <Badge className={className}>{status}</Badge>;
  }
};
