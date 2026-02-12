"use client";

import { useState, useMemo } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useShips } from "../../server/hooks/use-ships";
import type { Ship } from "../../server/types";
import { Skeleton } from "@/components/ui/skeleton";
import { handleApiError } from "@/lib/error-handler";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

export const AssignTransporterView = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [destinationFilter, setDestinationFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Fetch ships from API with filters
  const {
    data: shipsData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useShips({
    page,
    per_page: perPage,
    status: statusFilter === "all" ? undefined : statusFilter,
    origin: originFilter,
    destination: destinationFilter,
    search: searchQuery,
  });

  // Handle errors using the central error handler
  useEffect(() => {
    if (isError && error) {
      handleApiError(error);
    }
  }, [isError, error]);

  // Use ships directly from API response
  const ships = useMemo(() => shipsData?.items || [], [shipsData?.items]);

  // No client side filtering needed anymore
  const filteredShips = ships;

  
  const uniqueOrigins = useMemo(() => {
    const origins = new Set(ships.map((s: Ship) => s.origin));
    return Array.from(origins).sort() as string[];
  }, [ships]);

  const uniqueDestinations = useMemo(() => {
    const destinations = new Set(ships.map((s: Ship) => s.destination));
    return Array.from(destinations).sort() as string[];
  }, [ships]);

  // Pagination details from API
  const totalPages = shipsData?.pages || 1;
  const totalItems = shipsData?.total || 0;
  const startIndex = (page - 1) * perPage;
  const endIndex = startIndex + ships.length;
  // Ships for display is just what we fetched
  const paginatedShips = ships;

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
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                Transporter Assignment
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Review ships and assign transporters for price confirmation
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-fit"
          >
            <RefreshCw
              className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center mt-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Search by ship number, origin, or destination..."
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
              value={originFilter}
              onValueChange={(value) => {
                setOriginFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full xl:w-[180px]">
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
              <SelectTrigger className="w-full xl:w-[180px]">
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
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full xl:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="created">Created</SelectItem>
                <SelectItem value="price_requested">Price Requested</SelectItem>
                <SelectItem value="priced">Priced</SelectItem>
                <SelectItem value="accepted_by_shipper">Accepted By Shipper</SelectItem>
                <SelectItem value="rejected_by_shipper">Rejected By Shipper</SelectItem>
                <SelectItem value="allocated">Allocated</SelectItem>
                <SelectItem value="ready_for_pickup">Ready For Pickup</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Shipment Results */}
        <>
          {/* Mobile Cards View */}
          <div className="grid grid-cols-1 gap-4 xl:hidden">
            {isLoading ? (
              // Mobile Loading Skeletons
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <CardHeader className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Skeleton className="h-3 w-12" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-3 w-12" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    </div>
                    <Skeleton className="h-9 w-full mt-2" />
                  </CardContent>
                </Card>
              ))
            ) : isError ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <Package className="mx-auto h-12 w-12 text-zinc-400" />
                    <p className="mt-4 text-sm text-red-500">
                      Error loading ships:{" "}
                      {error instanceof Error ? error.message : "Unknown error"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : filteredShips.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <Package className="mx-auto h-12 w-12 text-zinc-400" />
                    <p className="mt-4 text-sm text-zinc-500">No ships found</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              paginatedShips.map((ship: Ship) => (
                <Card key={ship.id} className="overflow-hidden">
                  <CardHeader className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {ship.id}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "whitespace-nowrap",
                          ship.status === "created" &&
                          "bg-zinc-50 text-zinc-700 border-zinc-200",
                          ship.status === "price_requested" &&
                          "bg-amber-50 text-amber-700 border-amber-200",
                          ship.status === "priced" &&
                          "bg-blue-50 text-blue-700 border-blue-200",
                          ship.status === "accepted_by_shipper" &&
                          "bg-green-50 text-green-700 border-green-200",
                          ship.status === "rejected_by_shipper" &&
                          "bg-red-50 text-red-700 border-red-200",
                          ship.status === "allocated" &&
                          "bg-indigo-50 text-indigo-700 border-indigo-200",
                          ship.status === "ready_for_pickup" &&
                          "bg-violet-50 text-violet-700 border-violet-200",
                          ship.status === "in_transit" &&
                          "bg-emerald-50 text-emerald-700 border-emerald-200",
                          ship.status === "delivered" &&
                          "bg-brand-primary/10 text-brand-primary border-brand-primary/20",
                          ship.status === "completed" &&
                          "bg-zinc-900 text-white border-zinc-900",
                        )}
                      >
                        {ship.status
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                          <p className="text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300 font-bold">
                            Origin
                          </p>
                        </div>
                        <p className="text-sm font-medium px-2">
                          {ship.origin}
                        </p>
                      </div>
                      <div>
                        <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                          <p className="text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300 font-bold">
                            Destination
                          </p>
                        </div>
                        <p className="text-sm font-medium px-2">
                          {ship.destination}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                          <p className="text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300 font-bold">
                            Departure
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 px-2">
                          <Calendar className="h-3 w-3" />
                          <span className="text-xs">
                            {ship.departure_date || ship.pickup_date
                              ? new Date(
                                ship.departure_date || ship.pickup_date || "",
                              ).toLocaleDateString()
                              : "N/A"}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                          <p className="text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300 font-bold">
                            Arrival
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 px-2">
                          <Calendar className="h-3 w-3" />
                          <span className="text-xs">
                            {ship.arrival_date || ship.delivery_date
                              ? new Date(
                                ship.arrival_date || ship.delivery_date || "",
                              ).toLocaleDateString()
                              : "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/cs/assign-transporter/${ship.id}`}
                      className="block pt-2"
                    >
                      <Button className="w-full" size="sm">
                        Review & Assign
                        <ArrowRight className="ml-2 h-3 w-3" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Desktop Shipments Table */}
          <div className="hidden xl:block rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-zinc-50 dark:bg-zinc-900 z-10 border-b border-zinc-200 dark:border-zinc-800">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Shipment ID
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Origin
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Destination
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Departure Date
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Arrival Date
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest bg-transparent">
                      Status
                    </TableHead>
                    <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest text-right bg-transparent">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    // Table Loading Skeletons
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-32" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-32" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </TableCell>
                        <TableCell className="text-right">
                          <Skeleton className="h-8 w-24 ml-auto" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : isError ? (
                    <TableCell
                      colSpan={7}
                      className="h-32 text-center text-red-500"
                    >
                      Error loading ships:{" "}
                      {error instanceof Error ? error.message : "Unknown error"}
                    </TableCell>
                  ) : filteredShips.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="h-32 text-center text-zinc-500"
                      >
                        No ships found
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedShips.map((ship: Ship) => (
                      <TableRow key={ship.id}>
                        <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">
                          {ship.id}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-zinc-900 dark:text-zinc-100 capitalize">
                          {ship.origin.replace(/_/g, " ")}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-zinc-900 dark:text-zinc-100 capitalize">
                          {ship.destination.replace(/_/g, " ")}
                        </TableCell>
                        <TableCell className="text-zinc-600 dark:text-zinc-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            <span className="text-sm">
                              {ship.departure_date || ship.pickup_date
                                ? new Date(
                                  ship.departure_date ||
                                  ship.pickup_date ||
                                  "",
                                ).toLocaleDateString()
                                : "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-zinc-600 dark:text-zinc-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            <span className="text-sm">
                              {ship.arrival_date || ship.delivery_date
                                ? new Date(
                                  ship.arrival_date ||
                                  ship.delivery_date ||
                                  "",
                                ).toLocaleDateString()
                                : "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "whitespace-nowrap",
                              ship.status === "created" &&
                              "bg-zinc-50 text-zinc-700 border-zinc-200",
                              ship.status === "price_requested" &&
                              "bg-amber-50 text-amber-700 border-amber-200",
                              ship.status === "priced" &&
                              "bg-blue-50 text-blue-700 border-blue-200",
                              ship.status === "accepted_by_shipper" &&
                              "bg-green-50 text-green-700 border-green-200",
                              ship.status === "rejected_by_shipper" &&
                              "bg-red-50 text-red-700 border-red-200",
                              ship.status === "allocated" &&
                              "bg-indigo-50 text-indigo-700 border-indigo-200",
                              ship.status === "ready_for_pickup" &&
                              "bg-violet-50 text-violet-700 border-violet-200",
                              ship.status === "in_transit" &&
                              "bg-emerald-50 text-emerald-700 border-emerald-200",
                              ship.status === "delivered" &&
                              "bg-brand-primary/10 text-brand-primary border-brand-primary/20",
                              ship.status === "completed" &&
                              "bg-zinc-900 text-white border-zinc-900",
                            )}
                          >
                            {ship.status
                              .replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase())}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Link
                            href={`/dashboard/cs/assign-transporter/${ship.id}`}
                          >
                            <Button size="sm" variant="default">
                              Review & Assign
                              <ArrowRight className="ml-2 h-3 w-3" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {filteredShips.length > 0 && (
              <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    Showing {startIndex + 1} to {endIndex} of {totalItems} ship
                    {totalItems !== 1 ? "s" : ""}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      Rows per page:
                    </span>
                    <Select
                      value={perPage.toString()}
                      onValueChange={handlePerPageChange}
                    >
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
                                variant={
                                  pageNum === page ? "default" : "outline"
                                }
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
                              <span
                                key={pageNum}
                                className="px-2 text-zinc-400"
                              >
                                ...
                              </span>
                            );
                          }
                          return null;
                        },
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
      </div>
    </ProtectedRoute>
  );
};
