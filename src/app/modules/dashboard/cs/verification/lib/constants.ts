import type { DocType, RuleMode } from "./types";

export const VERIFICATION_BASE = "/dashboard/cs/verification";

export type FieldKind = "text" | "digits10" | "date" | "number" | "list" | "bank";

export type FieldDef = {
  key: string;
  kind: FieldKind;
  optional?: boolean;
  mono?: boolean;
};

/** Declared fields per doc type (§2). Label key: `field_<key>`. */
export const DOC_FIELDS: Record<DocType, FieldDef[]> = {
  trade_licence: [
    { key: "licence_number", kind: "text", mono: true },
    { key: "tin", kind: "digits10", mono: true },
    { key: "registered_name", kind: "text" },
    { key: "expiry_date", kind: "date" },
  ],
  authorised_contact_person_company_id: [
    { key: "id_number", kind: "text", mono: true },
    { key: "full_name", kind: "text" },
    { key: "expiry_date", kind: "date", optional: true },
  ],
  driver_id: [
    { key: "id_number", kind: "text", mono: true },
    { key: "full_name", kind: "text" },
    { key: "expiry_date", kind: "date", optional: true },
  ],
  driver_license: [
    { key: "licence_number", kind: "text", mono: true },
    { key: "licence_class", kind: "text" },
    { key: "expiry_date", kind: "date" },
  ],
  libre: [
    { key: "plate_number", kind: "text", mono: true },
    { key: "vin", kind: "text", mono: true },
    { key: "owner_name", kind: "text" },
  ],
  bill_of_lading: [
    { key: "bl_number", kind: "text", mono: true },
    { key: "container_numbers", kind: "list", mono: true },
    { key: "consignee_name", kind: "text" },
    { key: "vessel_name", kind: "text", optional: true },
    { key: "port_of_loading", kind: "text", optional: true },
  ],
  packing_list: [
    { key: "container_numbers", kind: "list", mono: true },
    { key: "total_gross_weight_kg", kind: "number" },
  ],
  commission_receipt: [
    { key: "reference_id", kind: "text", mono: true },
    { key: "amount", kind: "number" },
    { key: "bank", kind: "bank" },
    { key: "account_suffix", kind: "text", optional: true, mono: true },
    { key: "paid_on", kind: "date" },
  ],
  other: [],
};

export function fieldsForDocType(docType: string): FieldDef[] {
  return (DOC_FIELDS as Record<string, FieldDef[]>)[docType] ?? [];
}

/** SLA defaults (§6). */
export function defaultSlaHours(docType: string): number {
  if (docType === "bill_of_lading" || docType === "packing_list") return 4;
  if (docType === "commission_receipt") return 2;
  return 24;
}

export const DEFAULT_MODE: RuleMode = "shadow";
export const DEFAULT_SPOT_CHECK_RATE = 0.1;
export const DEFAULT_MIN_COMPLETED_SHIPMENTS = 3;

/** Guidance threshold for switching a type to auto (§6 shadow agreement). */
export const AUTO_AGREEMENT_THRESHOLD = 0.98;
/** Below this many shadow decisions the agreement % is not yet meaningful. */
export const AUTO_MIN_DECISIONS = 50;

/** Notes are free text; keep them bounded. */
export const NOTE_MIN_OVERRIDE = 5;
export const NOTE_MAX = 1000;

export const PER_PAGE_OPTIONS = [10, 20, 50, 100];
