import {
  INITIAL_DISTRICTS_DATA,
  INITIAL_DOCUMENT_GUIDES,
  INITIAL_GUIDES_DATA,
  INITIAL_JOBS_DATA,
  INITIAL_SCHOLARSHIPS_DATA,
} from "@/lib/data/seo-content";
import {
  DistrictProfile,
  DocumentGuideRecord,
  GovernmentJob,
  GuideArticleRecord,
  ScholarshipRecord,
  SeoEntityType,
  SeoMetadataFields,
} from "@/types/seo";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";
import { ServiceRepository } from "./serviceRepository";
import { SchemeRepository } from "./schemeRepository";

const globalForSeo = globalThis as unknown as {
  __makkalJobs?: GovernmentJob[];
  __makkalScholarships?: ScholarshipRecord[];
  __makkalDocGuides?: DocumentGuideRecord[];
  __makkalGuides?: GuideArticleRecord[];
  __makkalDistricts?: DistrictProfile[];
};

function memJobs(): GovernmentJob[] {
  if (!globalForSeo.__makkalJobs) {
    globalForSeo.__makkalJobs = INITIAL_JOBS_DATA.map((j) => ({ ...j }));
  }
  return globalForSeo.__makkalJobs;
}

function memScholarships(): ScholarshipRecord[] {
  if (!globalForSeo.__makkalScholarships) {
    globalForSeo.__makkalScholarships = INITIAL_SCHOLARSHIPS_DATA.map((s) => ({ ...s }));
  }
  return globalForSeo.__makkalScholarships;
}

function memDocGuides(): DocumentGuideRecord[] {
  if (!globalForSeo.__makkalDocGuides) {
    globalForSeo.__makkalDocGuides = INITIAL_DOCUMENT_GUIDES.map((d) => ({ ...d }));
  }
  return globalForSeo.__makkalDocGuides;
}

function memGuides(): GuideArticleRecord[] {
  if (!globalForSeo.__makkalGuides) {
    globalForSeo.__makkalGuides = INITIAL_GUIDES_DATA.map((g) => ({ ...g }));
  }
  return globalForSeo.__makkalGuides;
}

function memDistricts(): DistrictProfile[] {
  if (!globalForSeo.__makkalDistricts) {
    globalForSeo.__makkalDistricts = INITIAL_DISTRICTS_DATA.map((d) => ({ ...d }));
  }
  return globalForSeo.__makkalDistricts;
}

async function loadCollectionWithSeed<T extends { id: string }>(
  collectionName: string,
  seedData: T[],
  fallbackMem: () => T[]
): Promise<T[]> {
  const db = getActiveAdminDb();
  if (!db) {
    assertFirestoreForProduction(`SeoContentRepository:${collectionName}`);
    return fallbackMem();
  }
  try {
    const snap = await withDevFirestoreTimeout(
      db.collection(collectionName).get(),
      `SeoContentRepository:${collectionName}.get`
    );
    if (!snap.empty) {
      return snap.docs.map((d) => d.data() as T);
    }
    const initialized = await isCollectionInitialized(collectionName);
    if (initialized) return [];

    const batch = db.batch();
    for (const item of seedData) {
      batch.set(db.collection(collectionName).doc(item.id), stripUndefined(item as Record<string, any>));
    }
    await withDevFirestoreTimeout(batch.commit(), `SeoContentRepository:${collectionName}.seed`);
    await markCollectionInitialized(collectionName);
    return seedData.map((item) => ({ ...item }));
  } catch (err) {
    handleFirestoreError(`SeoContentRepository:${collectionName}`, err);
    return fallbackMem();
  }
}

export class SeoContentRepository {
  static async listJobs(includeDrafts = false): Promise<GovernmentJob[]> {
    const list = await loadCollectionWithSeed("jobs", INITIAL_JOBS_DATA, memJobs);
    return list
      .filter((j) => includeDrafts || j.status !== "draft")
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
  }

  static async getJobBySlug(slug: string, includeDrafts = false): Promise<GovernmentJob | null> {
    const jobs = await this.listJobs(includeDrafts);
    return jobs.find((j) => j.slug === slug || j.id === slug) || null;
  }

  static async saveJob(job: GovernmentJob): Promise<GovernmentJob> {
    const cleaned = stripUndefined(job as Record<string, any>) as GovernmentJob;
    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("jobs").doc(cleaned.id).set(cleaned, { merge: true }),
          "SeoContentRepository.saveJob"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("SeoContentRepository.saveJob", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("SeoContentRepository.saveJob");
      const list = memJobs();
      const idx = list.findIndex((x) => x.id === cleaned.id);
      if (idx >= 0) list[idx] = cleaned;
      else list.unshift(cleaned);
    }
    return cleaned;
  }

  static async listScholarships(includeDrafts = false): Promise<ScholarshipRecord[]> {
    const list = await loadCollectionWithSeed("scholarships", INITIAL_SCHOLARSHIPS_DATA, memScholarships);
    return list.filter((s) => includeDrafts || s.status === "published");
  }

  static async getScholarshipBySlug(slug: string): Promise<ScholarshipRecord | null> {
    const list = await this.listScholarships(false);
    return list.find((s) => s.slug === slug || s.id === slug) || null;
  }

  static async listDocumentGuides(includeDrafts = false): Promise<DocumentGuideRecord[]> {
    const list = await loadCollectionWithSeed("documentGuides", INITIAL_DOCUMENT_GUIDES, memDocGuides);
    return list.filter((d) => includeDrafts || d.status === "published");
  }

  static async getDocumentGuideBySlug(slug: string): Promise<DocumentGuideRecord | null> {
    const list = await this.listDocumentGuides(false);
    return list.find((d) => d.slug === slug || d.id === slug) || null;
  }

  static async listGuides(includeDrafts = false): Promise<GuideArticleRecord[]> {
    const list = await loadCollectionWithSeed("guides", INITIAL_GUIDES_DATA, memGuides);
    return list.filter((g) => includeDrafts || g.status === "published");
  }

  static async getGuideBySlug(slug: string): Promise<GuideArticleRecord | null> {
    const list = await this.listGuides(false);
    return list.find((g) => g.slug === slug || g.id === slug) || null;
  }

  static async listDistricts(includeDrafts = false): Promise<DistrictProfile[]> {
    const list = await loadCollectionWithSeed("districts", INITIAL_DISTRICTS_DATA, memDistricts);
    return list.filter((d) => includeDrafts || d.status === "published");
  }

  static async getDistrictBySlug(slug: string): Promise<DistrictProfile | null> {
    const list = await this.listDistricts(false);
    return list.find((d) => d.slug === slug.toLowerCase() || d.id === slug) || null;
  }

  /**
   * Unified SEO override updater across all indexable content types in Admin SEO CMS.
   */
  static async updateSeoMetadata(params: {
    entityType: SeoEntityType;
    id: string;
    slug?: string;
    status?: string;
    sourceUrl?: string;
    lastVerifiedDate?: string;
    seo: SeoMetadataFields;
  }): Promise<{ updated: boolean }> {
    const { entityType, id, slug, status, sourceUrl, lastVerifiedDate, seo } = params;

    if (entityType === "service") {
      const existing = await ServiceRepository.getById(id);
      if (!existing) return { updated: false };
      await ServiceRepository.update(id, {
        ...(slug ? { slug } : {}),
        ...(status ? { status: status as any } : {}),
        ...(sourceUrl ? { official_url: sourceUrl } : {}),
        ...(lastVerifiedDate ? { verification_date: lastVerifiedDate } : {}),
        seo: { ...(existing.seo || {}), ...seo },
      });
      return { updated: true };
    }

    if (entityType === "scheme") {
      const existing = await SchemeRepository.getById(id);
      if (!existing) return { updated: false };
      await SchemeRepository.update(id, {
        ...(slug ? { slug } : {}),
        ...(status ? { status: status as any } : {}),
        ...(sourceUrl ? { official_url: sourceUrl } : {}),
        ...(lastVerifiedDate ? { verification_date: lastVerifiedDate } : {}),
        seo: { ...(existing.seo || {}), ...seo },
      });
      return { updated: true };
    }

    const collectionMap: Record<
      Exclude<SeoEntityType, "service" | "scheme">,
      { col: string; getter: () => any[]; seed: any[] }
    > = {
      job: { col: "jobs", getter: memJobs, seed: INITIAL_JOBS_DATA },
      scholarship: { col: "scholarships", getter: memScholarships, seed: INITIAL_SCHOLARSHIPS_DATA },
      document: { col: "documentGuides", getter: memDocGuides, seed: INITIAL_DOCUMENT_GUIDES },
      guide: { col: "guides", getter: memGuides, seed: INITIAL_GUIDES_DATA },
      district: { col: "districts", getter: memDistricts, seed: INITIAL_DISTRICTS_DATA },
    };

    const target = collectionMap[entityType];
    const allItems = await loadCollectionWithSeed<any>(target.col, target.seed, target.getter);
    const current = allItems.find((x) => x.id === id);
    if (!current) return { updated: false };

    const updated = stripUndefined({
      ...current,
      ...(slug ? { slug } : {}),
      ...(status ? { status } : {}),
      ...(sourceUrl ? { source_url: sourceUrl, official_source_url: sourceUrl } : {}),
      ...(lastVerifiedDate ? { last_verified_date: lastVerifiedDate } : {}),
      seo: { ...(current.seo || {}), ...seo },
    });

    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection(target.col).doc(id).set(updated, { merge: true }),
          `SeoContentRepository.updateSeoMetadata:${target.col}`
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("SeoContentRepository.updateSeoMetadata", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("SeoContentRepository.updateSeoMetadata");
      const list = target.getter();
      const idx = list.findIndex((x) => x.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    return { updated: true };
  }
}
