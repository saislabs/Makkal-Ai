import React from "react";
import { DailyUpdatesClient } from "@/components/public/DailyUpdatesClient";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import type { DailyUpdateRecord } from "@/types/daily-update";

export const revalidate = 60;

export default async function DailyUpdatesPage() {
  let initialUpdates: DailyUpdateRecord[] | undefined;
  try {
    initialUpdates = await DailyUpdateRepository.list({ onlyPublished: true });
  } catch {
    initialUpdates = undefined;
  }

  return <DailyUpdatesClient initialUpdates={initialUpdates} />;
}
