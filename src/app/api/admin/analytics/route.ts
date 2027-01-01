import { NextRequest } from "next/server";
import { requireAdminRole } from "@/lib/firebase/auth";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { FeedbackRepository } from "@/lib/repositories/feedbackRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { DepartmentRepository } from "@/lib/repositories/departmentRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { VisitorAnalyticsRepository } from "@/lib/repositories/visitorAnalyticsRepository";
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from "@/lib/api-response";

export const dynamic = "force-dynamic";

const ANALYTICS_CACHE_TTL_MS = 6_000;
const globalForAnalyticsApi = globalThis as unknown as {
  __makkalAdminAnalyticsCache?: Record<string, { data: unknown; expiresAt: number }>;
  __makkalAdminAnalyticsInflight?: Record<string, Promise<unknown> | undefined>;
};

function shortenDepartmentName(name: string): string {
  const cleaned = name
    .replace(/\s+Department$/i, "")
    .replace(/\s*\([^)]*\)/g, "")
    .trim();
  return cleaned.length > 22 ? cleaned.slice(0, 20).trim() + "…" : cleaned;
}

export async function GET() {
  let adminRole: string = "EDITOR";
  try {
    const admin = await requireAdminRole("EDITOR");
    adminRole = admin.role;
  } catch (err: any) {
    if (err.message.includes("UNAUTHORIZED")) return apiUnauthorized();
    if (err.message.includes("FORBIDDEN")) return apiForbidden(err.message);
    return apiServerError();
  }

  try {
    const canViewAuditLogs = adminRole === "SUPER_ADMIN" || adminRole === "ADMIN";
    const cacheKey = canViewAuditLogs ? "audit" : "no_audit";
    if (!globalForAnalyticsApi.__makkalAdminAnalyticsCache) {
      globalForAnalyticsApi.__makkalAdminAnalyticsCache = {};
    }
    if (!globalForAnalyticsApi.__makkalAdminAnalyticsInflight) {
      globalForAnalyticsApi.__makkalAdminAnalyticsInflight = {};
    }

    const cached = globalForAnalyticsApi.__makkalAdminAnalyticsCache[cacheKey];
    if (cached && cached.expiresAt > Date.now()) {
      return apiSuccess(cached.data, "Analytics data retrieved successfully");
    }

    const existingInflight = globalForAnalyticsApi.__makkalAdminAnalyticsInflight[cacheKey];
    if (existingInflight) {
      const coalescedData = await existingInflight;
      return apiSuccess(coalescedData, "Analytics data retrieved successfully");
    }

    const computePromise = (async () => {
      const [allServices, allSchemes, feedbackList, auditLogs, sources, categories, departments, cscQueue, visitorAnalytics] =
        await Promise.all([
          ServiceRepository.list({ pageSize: 1000 }),
          SchemeRepository.list(),
          FeedbackRepository.list(),
          canViewAuditLogs ? AuditRepository.list(10) : Promise.resolve([]),
          SourceRepository.list(),
          CategoryRepository.list(),
          DepartmentRepository.list(),
          CscRepository.getQueueAnalytics().catch(() => null),
          VisitorAnalyticsRepository.getDailySummary().catch(() => null),
        ]);

      const totalServices = allServices.total;
      const publishedServices = allServices.services.filter((s) => s.status === "published").length;
      const pendingVerification = allServices.services.filter((s) => s.status === "pending_verification").length;
      const rejectedServices = allServices.services.filter((s) => s.status === "rejected").length;
      const archivedServices = allServices.services.filter((s) => s.status === "archived").length;

      const totalSchemes = allSchemes.length;
      const totalFeedback = feedbackList.length;
      const pendingFeedback = feedbackList.filter((f) => f.status === "pending").length;
      const reviewedFeedback = totalFeedback - pendingFeedback;

      const deptCounts = new Map<string, { department: string; published: number; total: number }>();
      for (const srv of allServices.services) {
        const label = shortenDepartmentName(srv.department_en || "General");
        const entry = deptCounts.get(label) || { department: label, published: 0, total: 0 };
        entry.total += 1;
        if (srv.status === "published") entry.published += 1;
        deptCounts.set(label, entry);
      }
      const catalogBreakdown = Array.from(deptCounts.values());

      const kpis = [
        {
          label: "Published Services",
          label_ta: "வெளியிடப்பட்ட சேவைகள்",
          value: publishedServices.toString(),
          badge: `${totalServices} Total`,
          trend: "neutral" as const,
          color: "emerald",
        },
        {
          label: "Pending Verification",
          label_ta: "சரிபார்ப்பு நிலுவை",
          value: pendingVerification.toString(),
          badge: pendingVerification > 0 ? "Action Required" : "All Verified",
          trend: pendingVerification > 0 ? ("down" as const) : ("neutral" as const),
          color: "blue",
        },
        {
          label: "Welfare Schemes",
          label_ta: "நலத்திட்டங்கள்",
          value: totalSchemes.toString(),
          badge: "Verified Rules",
          trend: "neutral" as const,
          color: "purple",
        },
        {
          label: "Citizen Feedback",
          label_ta: "பயனர் கருத்துகள்",
          value: totalFeedback.toString(),
          badge: pendingFeedback > 0 ? `${pendingFeedback} Pending` : "Zero Pending",
          trend: "neutral" as const,
          color: "amber",
        },
      ];

      const responseData = {
        kpis,
        counts: {
          totalServices,
          publishedServices,
          pendingVerification,
          rejectedServices,
          archivedServices,
          totalSchemes,
          totalFeedback,
          pendingFeedback,
          reviewedFeedback,
          totalSources: sources.length,
          totalCategories: categories.length,
          totalDepartments: departments.length,
          pendingCscApprovals: cscQueue?.pendingCenters ?? 0,
          waitingCustomersCount: cscQueue?.waitingCustomersCount ?? 0,
          inProgressCustomersCount: cscQueue?.inProgressCustomersCount ?? 0,
          avgWaitMinutes: cscQueue?.avgWaitMinutes ?? 0,
        },
        cscQueue,
        visitorAnalytics,
        catalogBreakdown,
        recentActivities: auditLogs.slice(0, 6).map((log) => ({
          id: log.id,
          type: log.actionType.toLowerCase(),
          title: log.details || `${log.actionType} in ${log.collectionName}`,
          time: new Date(log.timestamp).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          color:
            log.actionType === "CREATE" || log.actionType === "PUBLISH" || log.actionType === "VERIFY"
              ? "bg-emerald-500"
              : log.actionType === "LOGIN"
              ? "bg-blue-500"
              : "bg-amber-500",
        })),
      };

      globalForAnalyticsApi.__makkalAdminAnalyticsCache![cacheKey] = {
        data: responseData,
        expiresAt: Date.now() + ANALYTICS_CACHE_TTL_MS,
      };
      return responseData;
    })();

    globalForAnalyticsApi.__makkalAdminAnalyticsInflight[cacheKey] = computePromise;
    try {
      const responseData = await computePromise;
      return apiSuccess(responseData, "Analytics data retrieved successfully");
    } finally {
      globalForAnalyticsApi.__makkalAdminAnalyticsInflight[cacheKey] = undefined;
    }
  } catch (err: any) {
    return apiServerError("Failed to calculate analytics", err?.message);
  }
}
