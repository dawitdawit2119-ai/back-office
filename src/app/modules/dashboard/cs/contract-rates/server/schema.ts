import { z } from "zod";
import {
  CONTAINER_SIZES,
  CONTRACT_STATUSES,
  LOCATIONS,
  PRICE_UNITS,
  type ContractRate,
} from "./types";

/** Form values are strings (inputs); errors are translation keys of the `pricing` namespace. */
export const contractRateFormSchema = z
  .object({
    shipper_id: z.string().min(1, "cr_err_shipper_required"),
    transporter_id: z.string(),
    origin: z.enum(LOCATIONS, { error: "cr_err_origin_required" }),
    destination: z.enum(LOCATIONS, { error: "cr_err_destination_required" }),
    container_size: z.enum(CONTAINER_SIZES, { error: "cr_err_size_required" }),
    price: z
      .string()
      .min(1, "cr_err_price_required")
      .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, "cr_err_price_positive"),
    price_unit: z.enum(PRICE_UNITS),
    currency: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[A-Za-z]{3}$/.test(v), "cr_err_currency"),
    valid_from: z.string().min(1, "cr_err_valid_from_required"),
    valid_to: z.string(),
    monthly_volume_commitment: z
      .string()
      .refine(
        (v) => v.trim() === "" || (Number.isInteger(Number(v)) && Number(v) >= 1),
        "cr_err_volume",
      ),
    status: z.enum(CONTRACT_STATUSES),
    notes: z.string().max(1000, "cr_err_notes_length"),
  })
  .superRefine((v, ctx) => {
    if (v.origin && v.destination && v.origin === v.destination) {
      ctx.addIssue({ code: "custom", path: ["destination"], message: "cr_err_same_route" });
    }
    if (v.valid_to && v.valid_from && toEndIso(v.valid_to) <= toStartIso(v.valid_from)) {
      ctx.addIssue({ code: "custom", path: ["valid_to"], message: "cr_err_valid_to_after" });
    }
    if (v.status === "active" && v.valid_to && new Date(toEndIso(v.valid_to)) < new Date()) {
      ctx.addIssue({ code: "custom", path: ["valid_to"], message: "cr_err_active_ended" });
    }
  });

export type ContractRateFormValues = z.input<typeof contractRateFormSchema>;
export type ContractRateFormErrors = Partial<Record<keyof ContractRateFormValues | "root", string>>;

/** Local date (yyyy-mm-dd) -> ISO at local start of day. */
export function toStartIso(date: string): string {
  return new Date(`${date}T00:00:00`).toISOString();
}

/** Local date (yyyy-mm-dd) -> ISO at local end of day. */
export function toEndIso(date: string): string {
  return new Date(`${date}T23:59:59`).toISOString();
}

/** ISO -> local yyyy-mm-dd for date inputs. */
export function isoToDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function emptyFormValues(): ContractRateFormValues {
  return {
    shipper_id: "",
    transporter_id: "",
    origin: "" as ContractRateFormValues["origin"],
    destination: "" as ContractRateFormValues["destination"],
    container_size: "" as ContractRateFormValues["container_size"],
    price: "",
    price_unit: "per_load",
    currency: "ETB",
    valid_from: isoToDateInput(new Date().toISOString()),
    valid_to: "",
    monthly_volume_commitment: "",
    status: "active",
    notes: "",
  };
}

export function formValuesFromRate(r: ContractRate): ContractRateFormValues {
  return {
    shipper_id: String(r.shipper_id),
    transporter_id: r.transporter_id ? String(r.transporter_id) : "",
    origin: r.origin,
    destination: r.destination,
    container_size: r.container_size,
    price: String(r.price),
    price_unit: r.price_unit,
    currency: r.currency || "",
    valid_from: isoToDateInput(r.valid_from),
    valid_to: isoToDateInput(r.valid_to),
    monthly_volume_commitment: r.monthly_volume_commitment
      ? String(r.monthly_volume_commitment)
      : "",
    status: r.status,
    notes: r.notes || "",
  };
}
