# CS Proof of Payment - All Endpoints

## Overview
Complete list of all Customer Support (CS) endpoints related to Proof of Payment (PoP) operations. CS users have read-only access for support purposes.

## Base URL
```
http://localhost:8000/api/v1/ship-item
```

---

## 1. Get Documents for Ship Item (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/documents/cs
```

### Description
Retrieve all documents for a specific ship item from Customer Support perspective. CS users can view but not modify documents.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| container_id | Integer | No | Filter by specific container ID |
| document_type | String | No | Filter by document type (e.g., "PROOF_OF_PAYMENT") |
| status | String | No | Filter by status (PENDING, APPROVED, REJECTED) |

**Example Requests:**
```bash
# Get all documents for CS view
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/cs \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Filter by status
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/cs?status=PENDING \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Filter by document type
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/cs?document_type=PROOF_OF_PAYMENT \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Multiple filters
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/456/documents/cs?status=REJECTED&document_type=PROOF_OF_PAYMENT&container_id=123" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
[
  {
    "id": 123,
    "ship_item_id": 456,
    "document_type": "PROOF_OF_PAYMENT",
    "file_path": "https://s3.amazonaws.com/bucket/proof_payment_123.pdf",
    "file_name": "payment_receipt.pdf",
    "file_ext": "pdf",
    "status": "PENDING",
    "upload_date": "2024-03-29T10:30:00Z",
    "uploader": "Shipper",
    "container_id": null,
    "deleted": false
  },
  {
    "id": 124,
    "ship_item_id": 456,
    "document_type": "PROOF_OF_PAYMENT",
    "file_path": "https://s3.amazonaws.com/bucket/proof_payment_124.jpg",
    "file_name": "bank_transfer.jpg",
    "file_ext": "jpg",
    "status": "APPROVED",
    "upload_date": "2024-03-28T15:45:00Z",
    "uploader": "Transporter",
    "container_id": 123,
    "deleted": false
  }
]
```

### Error Responses
```json
// 403 Forbidden
{
  "error": "Access denied - insufficient permissions",
  "code": "ACCESS_DENIED",
  "status_code": 403
}

// 404 Not Found
{
  "error": "Ship item not found",
  "code": "SHIP_ITEM_NOT_FOUND",
  "status_code": 404
}
```

---

## 2. Get Single Document (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/documents/{document_id}
```

### Description
Retrieve detailed information about a specific document. CS users can access document details for support purposes.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Example Request:**
```bash
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/123 \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "id": 123,
  "ship_item_id": 456,
  "document_type": "PROOF_OF_PAYMENT",
  "file_path": "https://s3.amazonaws.com/bucket/proof_payment_123.pdf",
  "file_name": "payment_receipt.pdf",
  "file_ext": "pdf",
  "status": "PENDING",
  "upload_date": "2024-03-29T10:30:00Z",
  "uploader": "Shipper",
  "container_id": null,
  "deleted": false
}
```

### Error Responses
```json
// 404 Not Found
{
  "error": "Document not found",
  "code": "DOCUMENT_NOT_FOUND",
  "status_code": 404
}

// 403 Forbidden
{
  "error": "Access denied - insufficient permissions",
  "code": "ACCESS_DENIED",
  "status_code": 403
}
```

---

## 3. Document Status Summary (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/documents/status-summary
```

### Description
Get status summary of documents for a ship item (counts by status). CS users can view summary for support reporting.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Example Request:**
```bash
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/status-summary \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "ship_item_id": 456,
  "document_type": "PROOF_OF_PAYMENT",
  "status_counts": {
    "PENDING": 2,
    "APPROVED": 5,
    "REJECTED": 1
  },
  "total_documents": 8
}
```

---

## 4. Check Required Documents (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/documents/required-check
```

### Description
Check if ship item has all required documents of specific type. CS users can verify completeness for support.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| document_types | String | Yes | Comma-separated document types |
| allowed_statuses | String | No | Comma-separated allowed statuses |

**Example Request:**
```bash
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/456/documents/required-check?document_types=PROOF_OF_PAYMENT&allowed_statuses=APPROVED" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "ship_item_id": 456,
  "has_required_documents": true,
  "required_document_types": ["PROOF_OF_PAYMENT"],
  "allowed_statuses": ["APPROVED"],
  "found_document_types": ["PROOF_OF_PAYMENT"],
  "missing_document_types": []
}
```

---

## 5. Search Documents Across Ship Items (CS View)

### Endpoint
```
GET /api/v1/ship-item/documents/search
```

### Description
Search for documents across multiple ship items. CS users can search for customer documents for support inquiries.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| search_term | String | Yes | Search term (ship item ID, customer name, etc.) |
| document_type | String | No | Filter by document type |
| status | String | No | Filter by status |
| limit | Integer | No | Max results (default: 50) |
| offset | Integer | No | Pagination offset (default: 0) |

**Example Requests:**
```bash
# Search by ship item ID
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?search_term=456&document_type=PROOF_OF_PAYMENT" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Search by customer name
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?search_term=John+Doe&status=PENDING" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Paginated search
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?search_term=payment&document_type=PROOF_OF_PAYMENT&limit=20&offset=0" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "documents": [
    {
      "id": 123,
      "ship_item_id": 456,
      "document_type": "PROOF_OF_PAYMENT",
      "file_path": "https://s3.amazonaws.com/bucket/proof_payment_123.pdf",
      "file_name": "payment_receipt.pdf",
      "file_ext": "pdf",
      "status": "PENDING",
      "upload_date": "2024-03-29T10:30:00Z",
      "uploader": "Shipper",
      "container_id": null,
      "deleted": false,
      "ship_item": {
        "id": 456,
        "shipment_id": 789,
        "customer_name": "John Doe",
        "price": 50000.00,
        "currency": "ETB"
      }
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```

---

## 6. Get Document History (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/documents/{document_id}/history
```

### Description
Get audit history of document changes. CS users can view document lifecycle for support investigations.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Example Request:**
```bash
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/123/history \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "document_id": 123,
  "history": [
    {
      "action": "UPLOAD",
      "timestamp": "2024-03-29T10:30:00Z",
      "user": "Shipper",
      "user_role": "SHIPPER",
      "details": "Document uploaded: payment_receipt.pdf"
    },
    {
      "action": "STATUS_CHANGE",
      "timestamp": "2024-03-29T11:15:00Z",
      "user": "Transporter",
      "user_role": "TRANSPORTER",
      "details": "Status changed from PENDING to APPROVED"
    },
    {
      "action": "VIEW",
      "timestamp": "2024-03-29T12:00:00Z",
      "user": "CS Agent",
      "user_role": "CS",
      "details": "Document viewed for support inquiry"
    }
  ]
}
```

---

## 7. Export Documents Report (CS View)

### Endpoint
```
GET /api/v1/ship-item/documents/export
```

### Description
Export documents data for reporting purposes. CS users can generate reports for management.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| document_type | String | No | Filter by document type |
| status | String | No | Filter by status |
| date_from | String | No | Start date (YYYY-MM-DD) |
| date_to | String | No | End date (YYYY-MM-DD) |
| format | String | No | Export format (csv, json) - default: csv |

**Example Requests:**
```bash
# Export all payment proofs as CSV
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/export?document_type=PROOF_OF_PAYMENT&format=csv" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Export rejected documents for date range
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/export?status=REJECTED&date_from=2024-03-01&date_to=2024-03-31&format=json" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
// For CSV format
Content-Type: text/csv
Content-Disposition: attachment; filename="documents_export.csv"

id,ship_item_id,document_type,status,file_name,upload_date,uploader
123,456,PROOF_OF_PAYMENT,PENDING,payment_receipt.pdf,2024-03-29T10:30:00Z,Shipper
124,456,PROOF_OF_PAYMENT,APPROVED,bank_transfer.jpg,2024-03-28T15:45:00Z,Transporter

// For JSON format
{
  "documents": [
    {
      "id": 123,
      "ship_item_id": 456,
      "document_type": "PROOF_OF_PAYMENT",
      "status": "PENDING",
      "file_name": "payment_receipt.pdf",
      "upload_date": "2024-03-29T10:30:00Z",
      "uploader": "Shipper"
    }
  ],
  "export_date": "2024-03-29T12:00:00Z",
  "total_records": 2
}
```

---

## 8. Get Customer Payment Summary (CS View)

### Endpoint
```
GET /api/v1/ship-item/{ship_item_id}/payment-summary
```

### Description
Get comprehensive payment summary for a ship item. CS users can provide complete payment status to customers.

### Request
**Method:** GET  
**Authentication:** CS JWT required

**Example Request:**
```bash
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/payment-summary \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### Response (200 OK)
```json
{
  "ship_item_id": 456,
  "shipment_id": 789,
  "customer_name": "John Doe",
  "total_amount": 50000.00,
  "currency": "ETB",
  "payment_status": "VERIFIED",
  "payment_documents": [
    {
      "id": 123,
      "document_type": "PROOF_OF_PAYMENT",
      "file_name": "payment_receipt.pdf",
      "status": "APPROVED",
      "upload_date": "2024-03-29T10:30:00Z",
      "uploader": "Shipper",
      "verified_by": "Transporter",
      "verified_date": "2024-03-29T11:15:00Z"
    }
  ],
  "payment_timeline": [
    {
      "event": "PAYMENT_MADE",
      "timestamp": "2024-03-29T10:00:00Z",
      "amount": 50000.00,
      "method": "Bank Transfer"
    },
    {
      "event": "PROOF_UPLOADED",
      "timestamp": "2024-03-29T10:30:00Z",
      "document_id": 123,
      "uploader": "Shipper"
    },
    {
      "event": "PAYMENT_VERIFIED",
      "timestamp": "2024-03-29T11:15:00Z",
      "verified_by": "Transporter"
    }
  ]
}
```

---

## Document Status Information for CS

### Status Values and Meanings
| Status | Description | CS Action Required |
|--------|-------------|-------------------|
| `PENDING` | Awaiting transporter review | Inform customer of review timeline |
| `APPROVED` | Payment verified and accepted | Confirm payment completion |
| `REJECTED` | Payment proof invalid | Explain rejection reason and re-upload process |

### Document Types
| Type | Description | CS Notes |
|------|-------------|-----------|
| PROOF_OF_PAYMENT | Payment receipt or bank transfer proof | Most common customer inquiry |
| CONTAINER_INTERCHANGE_DOCUMENT | Container interchange document | Logistics-related |
| OTHER | Other document types | Case-by-case basis |

## File Access for CS

### File Download
CS users can download documents using the `file_path` URL from document responses:

```bash
# Download document using file_path
curl -O "https://s3.amazonaws.com/bucket/proof_payment_123.pdf" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### File Preview
For PDF files, use browser preview:
```
https://s3.amazonaws.com/bucket/proof_payment_123.pdf
```

## Error Codes Reference

| Code | HTTP Status | Description | CS Action |
|------|-------------|-------------|-----------|
| DOCUMENT_NOT_FOUND | 404 | Document with specified ID not found | Verify document ID |
| SHIP_ITEM_NOT_FOUND | 404 | Ship item with specified ID not found | Check ship item ID |
| ACCESS_DENIED | 403 | User doesn't have permission | Verify CS credentials |
| INVALID_SEARCH_TERM | 400 | Search term too short or invalid | Use longer search term |
| EXPORT_FAILED | 500 | Export generation failed | Try different parameters |
| INVALID_DATE_RANGE | 400 | Invalid date range provided | Check date format |

## CS Workflow Examples

### 1. Customer Payment Status Inquiry
```bash
# Step 1: Get payment summary
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/payment-summary \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Step 2: Get document details if needed
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/123 \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Step 3: Get document history for timeline
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/123/history \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### 2. Customer Dispute Resolution
```bash
# Step 1: Search for customer's documents
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?search_term=John+Doe&document_type=PROOF_OF_PAYMENT" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Step 2: Get rejected documents
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?search_term=John+Doe&status=REJECTED" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Step 3: Get document history for investigation
curl -X GET \
  http://localhost:8000/api/v1/ship-item/456/documents/123/history \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### 3. Monthly Reporting
```bash
# Step 1: Export payment proofs for month
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/export?document_type=PROOF_OF_PAYMENT&date_from=2024-03-01&date_to=2024-03-31&format=csv" \
  -H 'Authorization: Bearer CS_JWT_TOKEN' \
  -o "march_payment_proofs.csv"

# Step 2: Get status summary for reporting
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?document_type=PROOF_OF_PAYMENT&limit=1000" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

### 4. Bulk Customer Support
```bash
# Step 1: Get all pending documents for review
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/search?status=PENDING&document_type=PROOF_OF_PAYMENT&limit=50" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'

# Step 2: Process each document (view only)
for doc_id in 123 124 125; do
  curl -X GET \
    http://localhost:8000/api/v1/ship-item/456/documents/$doc_id \
    -H 'Authorization: Bearer CS_JWT_TOKEN'
done

# Step 3: Generate follow-up report
curl -X GET \
  "http://localhost:8000/api/v1/ship-item/documents/export?status=PENDING&document_type=PROOF_OF_PAYMENT&format=csv" \
  -H 'Authorization: Bearer CS_JWT_TOKEN'
```

## Quick Reference

| Operation | Method | Endpoint | Auth Required | Description |
|----------|--------|----------|---------------|-------------|
| View Documents | GET | `/{ship_item_id}/documents/cs` | Yes | View all documents |
| Get Single | GET | `/{ship_item_id}/documents/{id}` | Yes | Get document details |
| Status Summary | GET | `/{ship_item_id}/documents/status-summary` | Yes | Get status counts |
| Required Check | GET | `/{ship_item_id}/documents/required-check` | Yes | Check requirements |
| Search | GET | `/documents/search` | Yes | Search across ship items |
| Document History | GET | `/{ship_item_id}/documents/{id}/history` | Yes | View audit trail |
| Export Report | GET | `/documents/export` | Yes | Generate reports |
| Payment Summary | GET | `/{ship_item_id}/payment-summary` | Yes | Complete payment info |

## CS Support Templates

### Payment Status Response
```
Customer Inquiry: "What's my payment status?"

CS Response using endpoints:
1. GET /{ship_item_id}/payment-summary - Get complete status
2. GET /{ship_item_id}/documents/cs - View all documents
3. GET /{ship_item_id}/documents/{id}/history - Get timeline

Response Template:
"Your payment for shipment #{shipment_id} is {status}.
Payment proof uploaded: {date}
Verified by: {transporter}
Amount: {amount} {currency}"
```

### Payment Rejection Assistance
```
Customer Inquiry: "Why was my payment rejected?"

CS Response using endpoints:
1. GET /{ship_item_id}/documents/cs?status=REJECTED - Find rejected docs
2. GET /{ship_item_id}/documents/{id}/history - Get rejection details
3. GET /{ship_item_id}/payment-summary - Get current status

Response Template:
"Your payment proof was rejected because: {reason}
To resolve this:
1. Upload a clear payment receipt
2. Ensure amount matches ship item price
3. Include transaction reference number
Current status: {status}"
```

## Important Notes for CS

1. **Read-Only Access**: CS users can only view documents, no modifications allowed
2. **Audit Trail**: All CS document access is logged for compliance
3. **File Security**: Document URLs are temporary and require authentication
4. **Customer Privacy**: Ensure customer information is handled according to privacy policies
5. **Support Escalation**: Complex issues should be escalated to appropriate teams
6. **Documentation**: Keep detailed notes of customer interactions for future reference

---

**This document contains all CS proof of payment endpoints with complete request/response examples for customer support operations.**
