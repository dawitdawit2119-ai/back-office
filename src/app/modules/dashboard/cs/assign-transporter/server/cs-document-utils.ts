import type { ShipItemDocument } from "./types";

/** Prefer presigned URL; only use file_path when it is already an absolute URL (API often returns relative paths). */
export function getCsDocumentViewUrl(doc: ShipItemDocument): string | null {
  const presigned = doc.presigned_url?.trim();
  if (presigned) return presigned;
  const fp = doc.file_path?.trim();
  if (fp && /^https?:\/\//i.test(fp)) return fp;
  return null;
}

function normalizeExt(ext: string): string {
  const e = ext.trim();
  return e.startsWith(".") ? e.slice(1) : e;
}

export function getCsDocumentDisplayName(doc: ShipItemDocument): string {
  const name = doc.file_name || doc.filename;
  if (name?.trim()) return name.trim();
  const ext = normalizeExt(doc.file_ext || "");
  const baseType = doc.document_type?.trim() || "document";
  return ext ? `${baseType}.${ext}` : baseType;
}

export function normalizeDocumentStatusForUi(
  status: string,
): "pending" | "approved" | "rejected" | "other" {
  const u = status.toUpperCase();
  if (u === "PENDING") return "pending";
  if (u === "APPROVED") return "approved";
  if (u === "REJECTED") return "rejected";
  const l = status.toLowerCase();
  if (l === "pending") return "pending";
  if (l === "approved") return "approved";
  if (l === "rejected") return "rejected";
  return "other";
}
