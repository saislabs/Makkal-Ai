import { NextRequest } from "next/server";
import path from "node:path";
import { adminStorage } from "@/lib/firebase/admin";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { authorizeAdmin } from "@/lib/security/admin-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { validateBinaryUploadMagicBytes } from "@/lib/excel/import-utils";
import { AuditRepository } from "@/lib/repositories/auditRepository";

const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

const FOLDER_MAX_BYTES: Record<string, number> = {
  documents: 5 * 1024 * 1024, // Matches storage.rules: 5MB
  images: 2 * 1024 * 1024, // Matches storage.rules: 2MB
};

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;
  const admin = auth.admin;

  const limit = await checkRateLimit(`admin_upload:${admin.uid}`, 30, 60 * 1000);
  if (!limit.success) {
    return apiError(
      `Upload rate limit reached. Please wait ${limit.resetInSeconds} seconds.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = ((formData.get("folder") as string) || "documents").trim();
    if (rawFolder !== "documents" && rawFolder !== "images") {
      return apiError("Invalid upload folder. Allowed folders: documents, images.", "BAD_REQUEST", 400);
    }
    const folder = rawFolder;

    if (!file) {
      return apiError("No file uploaded", "BAD_REQUEST", 400);
    }

    const ext = path.extname(file.name || "").toLowerCase();
    const allowedExts = ALLOWED_MIME_TYPES[file.type];
    if (!allowedExts || !allowedExts.includes(ext)) {
      return apiError(
        `Unsupported or mismatched file type/extension (${file.type}, ${ext}). Allowed: PDF, JPEG, PNG, WEBP`,
        "UNSUPPORTED_MEDIA_TYPE",
        415
      );
    }

    const maxBytes = FOLDER_MAX_BYTES[folder];
    if (file.size > maxBytes) {
      return apiError(
        `File size exceeds maximum limit of ${Math.round(maxBytes / 1024 / 1024)}MB for ${folder}.`,
        "PAYLOAD_TOO_LARGE",
        413
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    if (!validateBinaryUploadMagicBytes(fileBuffer, file.type, ext)) {
      return apiError(
        "File signature does not match declared file format.",
        "INVALID_FILE_SIGNATURE",
        400
      );
    }

    const baseName = path.basename(file.name);
    const safeName = baseName.replace(/[^a-zA-Z0-9.-]/g, "_").slice(0, 100);
    const filePath = `${folder}/${Date.now()}_${safeName}`;

    if (!adminStorage) {
      return apiError(
        "Firebase Storage is not configured on this server.",
        "STORAGE_UNCONFIGURED",
        503
      );
    }

    const bucket = adminStorage.bucket();
    const fileRef = bucket.file(filePath);
    await fileRef.save(fileBuffer, {
      metadata: {
        contentType: file.type,
        metadata: {
          uploadedBy: admin.uid,
          originalName: safeName,
        },
      },
    });

    let fileUrl = `gs://${bucket.name}/${filePath}`;
    try {
      const [signedUrl] = await fileRef.getSignedUrl({
        action: "read",
        expires: Date.now() + 365 * 24 * 60 * 60 * 1000,
      });
      fileUrl = signedUrl;
    } catch {
      // Fallback when running under local Firebase Storage Emulator without private signing key
      const emulatorHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
      if (emulatorHost) {
        fileUrl = `http://${emulatorHost}/v0/b/${bucket.name}/o/${encodeURIComponent(filePath)}?alt=media`;
      }
    }

    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "storage",
      documentId: filePath,
      details: `Uploaded file (${file.type}, ${file.size} bytes) to ${folder}/`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(
      {
        url: fileUrl,
        path: filePath,
        fileName: safeName,
        sizeBytes: file.size,
        mimeType: file.type,
      },
      "File uploaded to Firebase Storage successfully",
      undefined,
      201
    );
  } catch (err: any) {
    return apiServerError("File upload failed", err?.message);
  }
}
