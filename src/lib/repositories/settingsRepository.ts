import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

export interface SystemSettings {
  platform_name: string;
  tagline_ta: string;
  tagline_en: string;
  verification_authority: string;
  official_disclaimer: string;
  default_helpline: string;
  official_portal_url: string;
  maintenance_mode: boolean;
  ai_temperature: number;
  ai_grounding_threshold: number;
  allowed_upload_types: string[];
  max_upload_size_mb: number;
  updated_at: string;
}

const DEFAULT_SETTINGS: SystemSettings = {
  platform_name: "MAKKAL AI – Tamil Nadu Public Service AI Assistant",
  tagline_ta: "அரசு சேவைகள் இப்போது உங்கள் கையில்!",
  tagline_en: "Discover. Understand. Access.",
  verification_authority: "SAISNOVA Technologies Editorial Cell",
  official_disclaimer: "MAKKAL AI is an independent civic guidance platform providing verified public information from Government of Tamil Nadu gazettes and portals. It is not an official government entity.",
  default_helpline: "1100",
  official_portal_url: "https://www.tn.gov.in",
  maintenance_mode: false,
  ai_temperature: 0.2,
  ai_grounding_threshold: 0.85,
  allowed_upload_types: ["application/pdf", "image/jpeg", "image/png"],
  max_upload_size_mb: 10,
  updated_at: new Date().toISOString(),
};

let inMemorySettings: SystemSettings = { ...DEFAULT_SETTINGS };

export class SettingsRepository {
  static async get(): Promise<SystemSettings> {
    assertFirestoreForProduction("SettingsRepository.get");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const doc = await withDevFirestoreTimeout(
          db.collection("systemSettings").doc("general").get(),
          "SettingsRepository.get"
        );
        if (doc.exists) {
          return doc.data() as SystemSettings;
        }
      } catch (err) {
        handleFirestoreError("SettingsRepository.get", err);
      }
    }
    return inMemorySettings;
  }

  static async update(data: Partial<SystemSettings>): Promise<SystemSettings> {
    assertFirestoreForProduction("SettingsRepository.update");
    const current = await this.get();
    const updated: SystemSettings = stripUndefined({
      ...current,
      ...data,
      updated_at: new Date().toISOString(),
    });

    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("systemSettings").doc("general").set(updated, { merge: true }),
          "SettingsRepository.update"
        );
      } catch (err) {
        handleFirestoreError("SettingsRepository.update", err);
      }
    }
    inMemorySettings = updated;
    return updated;
  }
}
