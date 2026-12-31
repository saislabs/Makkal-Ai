import crypto from "node:crypto";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

export interface VisitorSessionRecord {
  id: string; // `${date}_${sessionHash}`
  date: string; // YYYY-MM-DD
  sessionHash: string;
  pageViews: number;
  durationSeconds: number;
  lastPath: string;
  lastSeenAt: number; // epoch ms
  firstSeenAt: number; // epoch ms
}

export interface DailyVisitorSeriesItem {
  date: string;
  label: string;
  visitors: number;
  pageViews: number;
  avgMinutes: number;
}

export interface VisitorAnalyticsSummary {
  todayVisitors: number;
  todayPageViews: number;
  avgTimeSpentSeconds: number;
  avgTimeSpentFormatted: string;
  activeVisitorsNow: number;
  topPagesToday: Array<{ path: string; visits: number }>;
  dailySeries: DailyVisitorSeriesItem[];
}

function formatDateKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDurationCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

const globalForVisitors = globalThis as unknown as {
  __makkalVisitorSessions?: Map<string, VisitorSessionRecord>;
  __makkalPageCounts?: Map<string, Map<string, number>>; // date -> path -> count
};

function getMemSessions(): Map<string, VisitorSessionRecord> {
  if (!globalForVisitors.__makkalVisitorSessions) {
    globalForVisitors.__makkalVisitorSessions = new Map();
  }
  return globalForVisitors.__makkalVisitorSessions;
}

function getMemPageCounts(): Map<string, Map<string, number>> {
  if (!globalForVisitors.__makkalPageCounts) {
    globalForVisitors.__makkalPageCounts = new Map();
  }
  return globalForVisitors.__makkalPageCounts;
}

export class VisitorAnalyticsRepository {
  static async recordHeartbeat(input: {
    sessionId: string;
    path: string;
    deltaSeconds: number;
    isNewPageView?: boolean;
  }): Promise<void> {
    const date = formatDateKey(0);
    const now = Date.now();
    const sessionHash = crypto
      .createHash("sha256")
      .update(input.sessionId)
      .digest("hex")
      .slice(0, 20);
    const docId = `${date}_${sessionHash}`;
    const safePath = input.path.slice(0, 120) || "/";
    const clampedDelta = Math.min(60, Math.max(0, Math.round(input.deltaSeconds)));
    const pageViewInc = input.isNewPageView ? 1 : 0;

    const dbWrite = getActiveAdminDb();
    if (dbWrite) {
      try {
        const ref = dbWrite.collection("visitorTelemetry").doc(docId);
        await withDevFirestoreTimeout(
          dbWrite.runTransaction(async (tx) => {
            const snap = await tx.get(ref);
            if (!snap.exists) {
              tx.set(ref, {
                id: docId,
                date,
                sessionHash,
                pageViews: Math.max(1, pageViewInc),
                durationSeconds: Math.max(5, clampedDelta),
                lastPath: safePath,
                firstSeenAt: now,
                lastSeenAt: now,
              });
            } else {
              const cur = snap.data() as VisitorSessionRecord;
              tx.update(ref, {
                pageViews: (cur.pageViews || 1) + pageViewInc,
                durationSeconds: (cur.durationSeconds || 0) + clampedDelta,
                lastPath: safePath,
                lastSeenAt: now,
              });
            }
          }),
          "VisitorAnalyticsRepository.recordHeartbeat"
        );
        return;
      } catch (err) {
        handleFirestoreError("VisitorAnalyticsRepository.recordHeartbeat", err);
      }
    }

    assertFirestoreForProduction("VisitorAnalyticsRepository.recordHeartbeat");
    const sessions = getMemSessions();
    const existing = sessions.get(docId);
    if (!existing) {
      sessions.set(docId, {
        id: docId,
        date,
        sessionHash,
        pageViews: Math.max(1, pageViewInc),
        durationSeconds: Math.max(5, clampedDelta),
        lastPath: safePath,
        firstSeenAt: now,
        lastSeenAt: now,
      });
    } else {
      existing.pageViews += pageViewInc;
      existing.durationSeconds += clampedDelta;
      existing.lastPath = safePath;
      existing.lastSeenAt = now;
    }

    if (pageViewInc > 0) {
      const pageMap = getMemPageCounts();
      const dayMap = pageMap.get(date) || new Map<string, number>();
      dayMap.set(safePath, (dayMap.get(safePath) || 0) + 1);
      pageMap.set(date, dayMap);
    }
  }

  static async getDailySummary(): Promise<VisitorAnalyticsSummary> {
    const today = formatDateKey(0);
    const last7Dates = Array.from({ length: 7 }, (_, i) => formatDateKey(-(6 - i)));
    const earliestDate = last7Dates[0]!;
    let records: VisitorSessionRecord[] = [];

    const dbRead = getActiveAdminDb();
    let readFromDb = false;
    if (dbRead) {
      try {
        const snap = await withDevFirestoreTimeout(
          dbRead
            .collection("visitorTelemetry")
            .where("date", ">=", earliestDate)
            .get(),
          "VisitorAnalyticsRepository.getDailySummary"
        );
        records = snap.docs.map((d) => d.data() as VisitorSessionRecord);
        readFromDb = true;
      } catch (err) {
        handleFirestoreError("VisitorAnalyticsRepository.getDailySummary", err);
        records = Array.from(getMemSessions().values());
      }
    } else {
      assertFirestoreForProduction("VisitorAnalyticsRepository.getDailySummary");
      records = Array.from(getMemSessions().values());
    }

    const todayRecords = records.filter((r) => r.date === today);
    const todayVisitors = todayRecords.length;
    const todayPageViews = todayRecords.reduce((s, r) => s + (r.pageViews || 1), 0);
    const totalDurationToday = todayRecords.reduce((s, r) => s + (r.durationSeconds || 0), 0);
    const avgTimeSpentSeconds =
      todayVisitors > 0 ? Math.round(totalDurationToday / todayVisitors) : 0;

    const threeMinutesAgo = Date.now() - 3 * 60_000;
    const activeVisitorsNow = todayRecords.filter((r) => r.lastSeenAt >= threeMinutesAgo).length;

    const pathTotals = new Map<string, number>();
    const memPages = getMemPageCounts().get(today);
    if (memPages && !readFromDb) {
      memPages.forEach((cnt, p) => pathTotals.set(p, cnt));
    } else {
      for (const rec of todayRecords) {
        const p = rec.lastPath || "/";
        pathTotals.set(p, (pathTotals.get(p) || 0) + (rec.pageViews || 1));
      }
    }

    const topPagesToday = Array.from(pathTotals.entries())
      .map(([path, visits]) => ({ path, visits }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 6);

    const dailySeries: DailyVisitorSeriesItem[] = last7Dates.map((dateStr) => {
      const dayRecs = records.filter((r) => r.date === dateStr);
      const visitors = dayRecs.length;
      const pageViews = dayRecs.reduce((s, r) => s + (r.pageViews || 1), 0);
      const dur = dayRecs.reduce((s, r) => s + (r.durationSeconds || 0), 0);
      const avgMinutes = visitors > 0 ? Number((dur / visitors / 60).toFixed(1)) : 0;
      return {
        date: dateStr,
        label: dateStr.slice(5),
        visitors,
        pageViews,
        avgMinutes,
      };
    });

    return {
      todayVisitors,
      todayPageViews,
      avgTimeSpentSeconds,
      avgTimeSpentFormatted: formatDurationCompact(avgTimeSpentSeconds),
      activeVisitorsNow,
      topPagesToday,
      dailySeries,
    };
  }
}
