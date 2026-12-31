import crypto from "node:crypto";
import { ServiceRepository } from "./serviceRepository";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

export interface DepartmentRecord {
  id: string;
  name_en: string;
  name_ta: string;
  code?: string;
  services_count?: number;
  contact_email?: string;
  website_url?: string;
}

const DEFAULT_DEPARTMENTS: DepartmentRecord[] = [
  { id: "dept-rev", name_en: "Revenue and Disaster Management Department", name_ta: "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை", services_count: 0 },
  { id: "dept-soc", name_en: "Social Welfare and Women Empowerment Department", name_ta: "சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை", services_count: 0 },
  { id: "dept-agr", name_en: "Agriculture and Farmers Welfare Department", name_ta: "வேளாண்மை மற்றும் உழவர் நலத்துறை", services_count: 0 },
  { id: "dept-edu", name_en: "Higher Education Department", name_ta: "உயர் கல்வித் துறை", services_count: 0 },
  { id: "dept-hea", name_en: "Health and Family Welfare Department", name_ta: "மக்கள் நல்வாழ்வு மற்றும் குடும்ப நலத்துறை", services_count: 0 },
  { id: "dept-lab", name_en: "Labour Welfare and Skill Development Department", name_ta: "தொழிலாளர் நலன் மற்றும் திறன் மேம்பாட்டுத் துறை", services_count: 0 },
  { id: "dept-tnega", name_en: "Tamil Nadu e-Governance Agency (TNeGA)", name_ta: "தமிழ்நாடு மின்னாளுமை முகமை", services_count: 0 },
];

let inMemoryDepartments = [...DEFAULT_DEPARTMENTS];

function normalizeDeptName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/\bdepartment\b/gi, "")
    .replace(/\band\b/gi, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export class DepartmentRepository {
  static async list(): Promise<DepartmentRecord[]> {
    assertFirestoreForProduction("DepartmentRepository.list");
    let depts = inMemoryDepartments;
    const db = getActiveAdminDb();
    if (db) {
      try {
        const [snap, initialized] = await Promise.all([
          withDevFirestoreTimeout(db.collection("departments").get(), "DepartmentRepository.list"),
          isCollectionInitialized("departments"),
        ]);
        if (!snap.empty || initialized) {
          depts = snap.docs.map((d) => d.data() as DepartmentRecord);
        }
      } catch (err) {
        handleFirestoreError("DepartmentRepository.list", err);
      }
    }

    const { services } = await ServiceRepository.list({ onlyPublished: true, pageSize: 1000 });
    return depts.map((dept) => {
      const deptNorm = normalizeDeptName(dept.name_en);
      const deptKeyTokens = deptNorm.split(" ").filter((t) => t.length >= 4);
      const deptCode = dept.code?.toLowerCase().trim();
      const count = services.filter((srv) => {
        const srvNorm = normalizeDeptName(srv.department_en);
        if (srvNorm === deptNorm) return true;
        if (deptCode && srv.department_en.toLowerCase().includes(deptCode)) return true;
        if (deptKeyTokens.length >= 2) {
          return deptKeyTokens.slice(0, 2).every((tok) => srvNorm.includes(tok));
        }
        return Boolean(deptNorm) && srvNorm.includes(deptNorm);
      }).length;
      return { ...dept, services_count: count };
    });
  }

  static async getById(id: string): Promise<DepartmentRecord | null> {
    const all = await this.list();
    return all.find((d) => d.id === id) || null;
  }

  static async create(data: Omit<DepartmentRecord, "id">): Promise<DepartmentRecord> {
    assertFirestoreForProduction("DepartmentRepository.create");
    const id = "dept-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newDept: DepartmentRecord = stripUndefined({ ...data, id });
    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("departments").doc(id).set(newDept),
          "DepartmentRepository.create"
        );
        await markCollectionInitialized("departments");
      } catch (err) {
        handleFirestoreError("DepartmentRepository.create", err);
      }
    }
    inMemoryDepartments.push(newDept);
    return newDept;
  }

  static async update(id: string, data: Partial<DepartmentRecord>): Promise<DepartmentRecord | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    const updated = stripUndefined({ ...existing, ...data, id });
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("departments").doc(id).set(updated, { merge: true }),
          "DepartmentRepository.update"
        );
        await markCollectionInitialized("departments");
      } catch (err) {
        handleFirestoreError("DepartmentRepository.update", err);
      }
    }
    inMemoryDepartments = inMemoryDepartments.map((d) => (d.id === id ? updated : d));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    assertFirestoreForProduction("DepartmentRepository.delete");
    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("departments").doc(id).delete(),
          "DepartmentRepository.delete"
        );
        await markCollectionInitialized("departments");
      } catch (err) {
        handleFirestoreError("DepartmentRepository.delete", err);
      }
    }
    inMemoryDepartments = inMemoryDepartments.filter((d) => d.id !== id);
    return true;
  }
}
