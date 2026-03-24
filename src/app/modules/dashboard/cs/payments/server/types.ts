export interface ManualPaymentDetails {
    reference_id: string | null;
    reference_doc: string | null;
    reference_doc_ext: string | null;
    reference_url: string | null;
    date: string | null;
    note: string | null;
    presigned_url: string | null;
}

export interface PaymentResponse {
    id: number;
    payment_type: string;           // "commission"
    total: string;                  // "1500.00"
    vat: string;                    // "225.00"
    payment_method: string;         // "tele_birr"
    transaction_receipt: string | null;    // "TXN-000001-20240218"
    paid: boolean;                  // true/false
    confirmation_method: string;    // "manual" | "system"
    manual_payment_details: ManualPaymentDetails | null;
    total_str: string;
    vat_str: string;
    created_at?: string;
    updated_at?: string;
}

export interface PaginatedPaymentResponse {
    status: boolean;
    message: string | null;
    items: PaymentResponse[];
    total: number;
    page: number;
    per_page: number;
    pages: number;
}

export interface PaymentFilters {
    page?: number;
    per_page?: number;
    ship_id?: string;
    transporter_id?: string;
    confirmation_method?: string;
    paid?: boolean;
}

