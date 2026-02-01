/**
 * Global Type Definitions for WeTruck Admin/CS Portal
 */

// User Types
export type UserRole = "admin" | "cs" | "shipper" | "transporter";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  employeeId?: string;
  status?: "active" | "suspended" | "inactive";
  createdAt?: string;
  updatedAt?: string;
}

// Order Types
export type OrderStatus =
  | "initiated"
  | "priced"
  | "accepted"
  | "canceled"
  | "sub_orders_created"
  | "assigned"
  | "commission_paid"
  | "advance_paid"
  | "dispatched"
  | "in_transit"
  | "delivered"
  | "settled"
  | "closed";

export interface Order {
  id: string;
  shipperId: string;
  route: "Route A" | "Route B";
  numContainers: number;
  containerWeight: number;
  totalWeight: number;
  status: OrderStatus;
  price?: number;
  createdAt: string;
  updatedAt: string;
}

// Transporter Types
export interface Transporter {
  id: string;
  name: string;
  email: string;
  phone: string;
  fleetSize: number;
  activeOrders: number;
  rating?: number;
  createdAt: string;
}

// Truck Types
export interface Truck {
  id: string;
  transporterId: string;
  licensePlate: string;
  capacity: number;
  type: string;
  status: "active" | "inactive" | "maintenance";
  gpsEnabled: boolean;
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: string;
  };
}

// Driver Types
export interface Driver {
  id: string;
  transporterId: string;
  truckId?: string;
  name: string;
  licenseNumber: string;
  phone: string;
  experience: number;
  status: "available" | "assigned" | "inactive";
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Auth Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// GPS Tracking Types
export interface GPSLocation {
  lat: number;
  lng: number;
  timestamp: string;
  speed?: number;
  heading?: number;
}

export interface GPSTrackingData {
  orderId: string;
  truckId: string;
  locations: GPSLocation[];
  lastUpdate: string;
}

// Analytics Types
export interface DashboardStats {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalRevenue: number;
  activeTransporters: number;
  totalUsers: number;
}

// Organization Types
export type OrganizationType = "shipper" | "transporter";

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  contactEmail: string;
  contactPhone: string;
  address?: string;
  status?: "active" | "suspended" | "inactive";
  createdAt?: string;
  updatedAt?: string;
}

export interface OrganizationDocument {
  id: string;
  organizationId: string;
  documentType: string;
  fileUrl: string;
  fileName?: string;
  uploadedAt: string;
  status?: "pending" | "approved" | "rejected";
}
