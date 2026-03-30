export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED" | string;

export interface PopShipItemSummary {
  id: number;
  shipment_id: number;
  customer_name: string;
  price: number;
  currency: string;
}

export interface PopSearchDocument {
  id: number;
  ship_item_id: number;
  document_type: string;
  file_path: string;
  file_name: string;
  file_ext: string;
  status: DocumentStatus;
  upload_date: string;
  uploader: string;
  container_id: number | null;
  deleted: boolean;
  ship_item?: PopShipItemSummary;
}

export interface PopDocumentDetail {
  id: number;
  ship_item_id: number;
  document_type: string;
  file_path: string;
  file_name: string;
  file_ext: string;
  status: DocumentStatus;
  upload_date: string;
  uploader: string;
  container_id: number | null;
  deleted: boolean;
}

export interface PopStatusSummary {
  ship_item_id: number;
  document_type: string;
  status_counts: Record<string, number>;
  total_documents: number;
}

export interface PopHistoryEntry {
  action: string;
  timestamp: string;
  user: string;
  user_role: string;
  details: string;
}

export interface PopDocumentHistory {
  document_id: number;
  history: PopHistoryEntry[];
}

export interface PopPaymentSummary {
  ship_item_id: number;
  shipment_id: number;
  customer_name: string;
  total_amount: number;
  currency: string;
  payment_status: string;
  payment_documents: Array<{
    id: number;
    document_type: string;
    file_name: string;
    status: string;
    upload_date: string;
    uploader: string;
    verified_by?: string;
    verified_date?: string;
  }>;
  payment_timeline: Array<Record<string, unknown>>;
}

export interface PopRequiredCheckResponse {
  ship_item_id: number;
  has_required_documents: boolean;
  required_document_types: string[];
  allowed_statuses: string[];
  found_document_types: string[];
  missing_document_types: string[];
}

export interface PopSearchResponse {
  documents: PopSearchDocument[];
  total: number;
  limit: number;
  offset: number;
}
