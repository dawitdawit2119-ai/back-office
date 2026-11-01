/** Contract rates (src/api/schemas/pricing.py). */

export const LOCATIONS = [
  "Addis Ababa",
  "Adama",
  "Dukem",
  "Bishoftu",
  "Hawassa",
  "Shashemene",
  "Djibouti",
  "Djibouti Port",
  "debre_zeit",
] as const;
export type Location = (typeof LOCATIONS)[number];

export const CONTAINER_SIZES = ["twenty_feet", "forty_feet"] as const;
export type ContainerSize = (typeof CONTAINER_SIZES)[number];

export const PRICE_UNITS = ["per_load", "per_container"] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];

export const CONTRACT_STATUSES = ["draft", "active", "inactive", "expired"] as const;
export type ContractRateStatus = (typeof CONTRACT_STATUSES)[number];

export interface ContractRate {
  id: number;
  shipper_id: number;
  transporter_id?: number | null;
  origin: Location;
  destination: Location;
  container_size: ContainerSize;
  price: string | number;
  price_unit: PriceUnit;
  currency: string;
  valid_from: string;
  valid_to?: string | null;
  monthly_volume_commitment?: number | null;
  status: ContractRateStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractRateListResponse {
  status: boolean;
  message?: string | null;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ContractRate[];
}

export interface ContractRateFilters {
  page?: number;
  per_page?: number;
  shipper_id?: number;
  transporter_id?: number;
  origin?: string;
  destination?: string;
  container_size?: string;
  status?: string;
}

export interface ContractRateCreate {
  shipper_id: number;
  transporter_id?: number | null;
  origin: Location;
  destination: Location;
  container_size: ContainerSize;
  price: number;
  price_unit: PriceUnit;
  currency?: string;
  valid_from: string;
  valid_to?: string | null;
  monthly_volume_commitment?: number | null;
  status: ContractRateStatus;
  notes?: string | null;
}

/** PATCH accepts only these fields (shipper, route and size are fixed). */
export type ContractRateUpdate = Partial<
  Pick<
    ContractRateCreate,
    | "transporter_id"
    | "price"
    | "price_unit"
    | "currency"
    | "valid_from"
    | "valid_to"
    | "monthly_volume_commitment"
    | "status"
    | "notes"
  >
>;

export interface ContractRateMutationResponse {
  status: boolean;
  success_message?: string | null;
  error_message?: string | null;
  result?: ContractRate | null;
}

export interface OrgOption {
  id: number;
  name: string;
}
