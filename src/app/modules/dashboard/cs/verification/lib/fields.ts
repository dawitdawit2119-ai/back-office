/**
 * Declared-fields form helpers: the form edits strings; confirmed_fields are sent typed (§2):
 * lists for container_numbers, numbers for amount / total_gross_weight_kg, YYYY-MM-DD dates.
 */
import { z } from "zod";
import { fieldsForDocType, type FieldDef } from "./constants";
import { asStringList } from "./normalize";
import { BANKS, type FieldValues } from "./types";

export type Draft = Record<string, string>;

/** Known fields for the type plus any extra keys the uploader sent (shown as text). */
export function draftFieldDefs(docType: string, values: FieldValues | null | undefined): FieldDef[] {
  const defs = [...fieldsForDocType(docType)];
  for (const key of Object.keys(values ?? {})) {
    if (!defs.some((d) => d.key === key)) defs.push({ key, kind: "text", optional: true });
  }
  return defs;
}

function valueToString(def: FieldDef, v: unknown): string {
  if (v === null || v === undefined) return "";
  if (def.kind === "list") return asStringList(v).join("\n");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function toDraft(defs: FieldDef[], values: FieldValues | null | undefined): Draft {
  const out: Draft = {};
  for (const def of defs) out[def.key] = valueToString(def, values?.[def.key]);
  return out;
}

/** Typed values from the draft; empty optional fields are dropped. */
export function fromDraft(defs: FieldDef[], draft: Draft, original: FieldValues | null | undefined): FieldValues {
  const out: FieldValues = {};
  for (const def of defs) {
    const raw = (draft[def.key] ?? "").trim();
    if (!raw) continue;
    if (def.kind === "list") out[def.key] = asStringList(raw.toUpperCase());
    else if (def.kind === "number") out[def.key] = Number(raw.replace(/,/g, ""));
    else if (typeof original?.[def.key] === "object" && original?.[def.key] !== null) {
      // Unknown structured value we rendered as JSON: keep it if it still parses.
      try {
        out[def.key] = JSON.parse(raw);
      } catch {
        out[def.key] = raw;
      }
    } else out[def.key] = raw;
  }
  return out;
}

export function draftsEqual(a: Draft, b: Draft): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if ((a[k] ?? "").trim() !== (b[k] ?? "").trim()) return false;
  return true;
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const tinSchema = z.string().regex(/^\d{10}$/);
const numberSchema = z
  .string()
  .transform((s) => Number(s.replace(/,/g, "")))
  .pipe(z.number().nonnegative());
const bankSchema = z.enum(BANKS);

/** Error key per field (`err_field_*` translation keys), only for fields that have a value or are required. */
export function validateDraft(defs: FieldDef[], draft: Draft): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const def of defs) {
    const raw = (draft[def.key] ?? "").trim();
    if (!raw) {
      if (!def.optional) errors[def.key] = "err_field_required";
      continue;
    }
    let ok = true;
    if (def.kind === "date") ok = dateSchema.safeParse(raw).success;
    else if (def.kind === "digits10") ok = tinSchema.safeParse(raw).success;
    else if (def.kind === "number") ok = numberSchema.safeParse(raw).success;
    else if (def.kind === "bank") ok = bankSchema.safeParse(raw).success;
    else if (def.kind === "list") ok = asStringList(raw).length > 0;
    if (!ok) errors[def.key] = `err_field_${def.kind}`;
  }
  return errors;
}
