"use client";

import { useState, useMemo } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Package,
  Calendar,
  Filter,
  ArrowRight,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { useShipItems } from "../../server/hooks/use-ship-items";
import {
  mapShipItemToShipment,
  type MappedShipment,
} from "../../server/mappers";

export const AssignTransporterView = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [destinationFilter, setDestinationFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Fetch ship items from API
  const {
    data: shipItemsData,
    isLoading,
    isError,
    error,
  } = useShipItems({
    page,
    per_page: perPage,
    status: statusFilter !== "all" ? statusFilter : null,
  });

  // Transform ship items to shipments
  const shipments = useMemo(() => {
    if (!shipItemsData?.items) return [];
    return shipItemsData.items.map(mapShipItemToShipment);
  }, [shipItemsData]);

  // Get unique origins and destinations for filters
  const uniqueOrigins = useMemo(() => {
    const origins = new Set(shipments.map((s: MappedShipment) => s.origin));
    return Array.from(origins).sort() as string[];
  }, [shipments]);

  const uniqueDestinations = useMemo(() => {
    const destinations = new Set(
      shipments.map((s: MappedShipment) => s.destination)
    );
    return Array.from(destinations).sort() as string[];
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    return shipments.filter((shipment: MappedShipment) => {
      // Search filter
      const matchesSearch =
        searchQuery === "" ||
        shipment.shipmentNumber
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        shipment.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shipment.destination.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === "all" || shipment.status === statusFilter;

      // Origin filter (client-side since API might not have it)
      const matchesOrigin =
        originFilter === "all" || shipment.origin === originFilter;

      // Destination filter (client-side since API might not have it)
      const matchesDestination =
        destinationFilter === "all" ||
        shipment.destination === destinationFilter;

      return matchesSearch && matchesStatus && matchesOrigin && matchesDestination;
    });
  }, [searchQuery, statusFilter, originFilter, destinationFilter, shipments]);

  // Pagination for filtered results
  const totalPages = Math.ceil(filteredShipments.length / perPage);
  const startIndex = (page - 1) * perPage;
  const endIndex = startIndex + perPage;
  const paginatedShipments = filteredShipments.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  const handleFilterChange = () => {
    setPage(1);
  };

  // Reset to page 1 when per page changes
  const handlePerPageChange = (value: string) => {
    setPerPage(Number(value));
    setPage(1);
  };

  return (
    <ProtectedRoute allowedRoles={["cs"]}>
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Transporter Assignment
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Review shipments and assign transporters for price confirmation
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Search by shipment number, origin, or destination..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilterChange();
              }}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full md:w-[160px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="price_requested">Price Requested</SelectItem>
                <SelectItem value="priced">Priced</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={originFilter}
              onValueChange={(value) => {
                setOriginFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Origin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Origins</SelectItem>
                {uniqueOrigins.map((origin: string) => (
                  <SelectItem key={origin} value={origin}>
                    {origin}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={destinationFilter}
              onValueChange={(value) => {
                setDestinationFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Destination" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Destinations</SelectItem>
                {uniqueDestinations.map((destination: string) => (
                  <SelectItem key={destination} value={destination}>
                    {destination}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Loading/Error States */}
        {isLoading ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-zinc-400" />
                <p className="mt-4 text-sm text-zinc-500">
                  Loading shipments...
                </p>
              </div>
            </CardContent>
          </Card>
        ) : isError ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Package className="mx-auto h-12 w-12 text-zinc-400" />
                <p className="mt-4 text-sm text-red-500">
                  Error loading shipments:{" "}
                  {error instanceof Error ? error.message : "Unknown error"}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : filteredShipments.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Package className="mx-auto h-12 w-12 text-zinc-400" />
                <p className="mt-4 text-sm text-zinc-500">No shipments found</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Shipments Table with Pagination */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-white dark:bg-zinc-900 z-10">
                    <TableRow>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Shipment Number
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Origin
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Destination
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Departure Date
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Arrival Date
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Containers
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest bg-white dark:bg-zinc-900">
                        Status
                      </TableHead>
                      <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest text-right bg-white dark:bg-zinc-900">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedShipments.map((shipment: MappedShipment) => (
                      <TableRow key={shipment.id}>
                        <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">
                          {shipment.shipmentNumber}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {shipment.origin}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {shipment.destination}
                        </TableCell>
                        <TableCell className="text-zinc-600 dark:text-zinc-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            <span className="text-sm">
                              {new Date(
                                shipment.departureDate
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-zinc-600 dark:text-zinc-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            <span className="text-sm">
                              {new Date(
                                shipment.arrivalDate
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="h-3 w-3 text-zinc-400" />
                            <span className="text-sm text-zinc-600 dark:text-zinc-400">
                              {shipment.assignedContainers}/
                              {shipment.totalContainers}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              shipment.status === "price_requested"
                                ? "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800"
                                : shipment.status === "priced"
                                ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
                                : shipment.status === "assigned"
                                ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
                                : "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800"
                            }
                          >
                            {shipment.status === "price_requested" && "Price Requested"}
                            {shipment.status === "priced" && "Priced"}
                            {shipment.status === "assigned" && "Assigned"}
                            {shipment.status === "in_transit" && "In Transit"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Link
                            href={`/dashboard/cs/assign-transporter/${shipment.id}`}
                          >
                            <Button size="sm" variant="default">
                              Review & Assign
                              <ArrowRight className="ml-2 h-3 w-3" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              {filteredShipments.length > 0 && (
                <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    Showing {startIndex + 1} to {Math.min(endIndex, filteredShipments.length)} of{" "}
                    {filteredShipments.length} shipment{filteredShipments.length !== 1 ? "s" : ""}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">Rows per page:</span>
                    <Select value={perPage.toString()} onValueChange={handlePerPageChange}>
                      <SelectTrigger className="w-[70px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (pageNum) => {
                          // Show first page, last page, current page, and pages around current
                          if (
                            pageNum === 1 ||
                            pageNum === totalPages ||
                            (pageNum >= page - 1 && pageNum <= page + 1)
                          ) {
                            return (
                              <Button
                                key={pageNum}
                                variant={pageNum === page ? "default" : "outline"}
                                size="sm"
                                onClick={() => setPage(pageNum)}
                                className="min-w-[2.5rem]"
                              >
                                {pageNum}
                              </Button>
                            );
                          } else if (
                            pageNum === page - 2 ||
                            pageNum === page + 2
                          ) {
                            return (
                              <span key={pageNum} className="px-2 text-zinc-400">
                                ...
                              </span>
                            );
                          }
                          return null;
                        }
                      )}
                    </div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
};

