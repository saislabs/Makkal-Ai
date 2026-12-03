/**
 * MAKKAL AI – Database Seeding Utility
 * Populates Cloud Firestore with authentic, verified Tamil Nadu public service datasets.
 */

import { adminDb } from "@/lib/firebase/admin";
import { SERVICES_DATA, SCHEMES_DATA, CATEGORIES, GOVERNMENT_SOURCES } from "@/data/mock";

export async function seedFirestoreDatabase() {
  if (!adminDb) {
    console.log("[Seed] Firestore Admin DB not available. Skipping remote seeding.");
    return { success: false, reason: "FIRESTORE_NOT_AVAILABLE" };
  }

  console.log("[Seed] Starting Cloud Firestore population...");

  // 1. Seed Categories
  const catBatch = adminDb.batch();
  for (const cat of CATEGORIES) {
    const ref = adminDb.collection("categories").doc(cat.id);
    catBatch.set(ref, cat, { merge: true });
  }
  await catBatch.commit();
  console.log(`[Seed] Seeded ${CATEGORIES.length} categories.`);

  // 2. Seed Services
  const srvBatch = adminDb.batch();
  for (const srv of SERVICES_DATA) {
    const ref = adminDb.collection("services").doc(srv.id);
    srvBatch.set(
      ref,
      {
        ...srv,
        status: "published",
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }
  await srvBatch.commit();
  console.log(`[Seed] Seeded ${SERVICES_DATA.length} public services.`);

  // 3. Seed Schemes
  const schBatch = adminDb.batch();
  for (const sch of SCHEMES_DATA) {
    const ref = adminDb.collection("schemes").doc(sch.id);
    schBatch.set(
      ref,
      {
        ...sch,
        status: "published",
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }
  await schBatch.commit();
  console.log(`[Seed] Seeded ${SCHEMES_DATA.length} welfare schemes.`);

  // 4. Seed Government Sources
  const srcBatch = adminDb.batch();
  for (const src of GOVERNMENT_SOURCES) {
    const ref = adminDb.collection("governmentSources").doc(src.id);
    srcBatch.set(ref, src, { merge: true });
  }
  await srcBatch.commit();
  console.log(`[Seed] Seeded ${GOVERNMENT_SOURCES.length} official government sources.`);

  // 5. Seed Super Admin User
  await adminDb.collection("adminUsers").doc("superadmin-01").set(
    {
      uid: "superadmin-01",
      email: "admin@makkal.tn.gov.in",
      displayName: "Principal GovTech Admin",
      role: "SUPER_ADMIN",
      department: "Tamil Nadu e-Governance Agency (TNeGA)",
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );
  console.log("[Seed] Seeded default Super Admin user.");

  // 6. Seed System Settings (aligned with SystemSettings schema)
  await adminDb.collection("systemSettings").doc("general").set(
    {
      platform_name: "MAKKAL AI – Tamil Nadu Public Service AI Assistant",
      tagline_ta: "அரசு சேவைகள் இப்போது உங்கள் கையில்!",
      tagline_en: "Discover. Understand. Access.",
      verification_authority: "SAISNOVA Technologies Editorial Cell",
      official_disclaimer:
        "MAKKAL AI is an independent civic guidance platform providing verified public information from Government of Tamil Nadu gazettes and portals. It is not an official government entity.",
      default_helpline: "1100",
      official_portal_url: "https://www.tn.gov.in",
      maintenance_mode: false,
      ai_temperature: 0.2,
      ai_grounding_threshold: 0.85,
      allowed_upload_types: ["application/pdf", "image/jpeg", "image/png"],
      max_upload_size_mb: 10,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );

  await adminDb.collection("_systemMeta").doc("collections").set(
    {
      services: true,
      schemes: true,
      categories: true,
      governmentSources: true,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return { success: true, message: "Database seeding completed successfully." };
}
