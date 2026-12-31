import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DailyUpdateRepository } from "../src/lib/repositories/dailyUpdateRepository";

async function run() {
  console.log("\n=== MAKKAL AI Daily Citizen Updates Persistence Verification ===");

  // 1. Create a persistent daily update (as Admin)
  const created = await DailyUpdateRepository.create(
    {
      category: "scam_alert",
      title_en: "Verify Official .tn.gov.in URLs Only",
      title_ta: "அதிகாரப்பூர்வ .tn.gov.in தளங்களை மட்டுமே பயன்படுத்துங்கள்",
      summary_en: "Never share Aadhaar OTP or bank details on unknown social media links.",
      summary_ta: "அறியாத லிங்குகளில் ஆதார் OTP பகிர வேண்டாம்.",
      district: "Tiruvannamalai",
      deadlineDate: "2027-02-15",
      actionLabel_en: "View Official Links",
      actionLabel_ta: "விவரம் பார்க்க",
      actionUrl: "/daily-updates",
      isPinned: true,
      isPublished: true,
    },
    "admin@makkal.ai",
    "super-admin-01"
  );
  assert.ok(created.id.startsWith("upd-"));

  // 2. Simulate full Node.js process restart by wiping in-memory cache
  globalThis.__makkalDailyUpdatesCache = undefined;
  const afterRestart = await DailyUpdateRepository.list({ onlyPublished: true });
  const persisted = afterRestart.find((x) => x.id === created.id);
  assert.ok(persisted, "Created update must persist on disk across server restarts!");
  assert.equal(persisted.district, "Tiruvannamalai");
  console.log("✔ Admin upload persists on disk across simulated server restart");

  // 3. Edit/Update persists across restart
  const edited = await DailyUpdateRepository.update(
    created.id,
    { title_en: "Updated Official Portal Notice", isPinned: false },
    "admin@makkal.ai",
    "super-admin-01"
  );
  assert.equal(edited?.title_en, "Updated Official Portal Notice");
  globalThis.__makkalDailyUpdatesCache = undefined;
  const afterEdit = await DailyUpdateRepository.list({ onlyPublished: true });
  assert.equal(afterEdit.find((x) => x.id === created.id)?.title_en, "Updated Official Portal Notice");
  console.log("✔ Admin edit persists cleanly across simulated restart");

  // 4. Delete persists across restart (leaving disk clean)
  const deleted = await DailyUpdateRepository.delete(created.id, "admin@makkal.ai", "super-admin-01");
  assert.equal(deleted, true);
  globalThis.__makkalDailyUpdatesCache = undefined;
  const afterDelete = await DailyUpdateRepository.list({ onlyPublished: false });
  assert.equal(afterDelete.some((x) => x.id === created.id), false);

  const filePath = path.join(process.cwd(), ".makkal-data", "daily-updates.json");
  assert.ok(fs.existsSync(filePath));
  console.log("✔ Admin delete permanently removes item from persistent store");

  console.log("\nALL DAILY UPDATES PERSISTENCE CHECKS PASSED! 🎉\n");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
