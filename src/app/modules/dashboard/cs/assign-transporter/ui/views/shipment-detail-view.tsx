"use client";

import { useState, useEffect, useMemo } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  Download,
  Eye,
  Edit,
  Trash2,
  FileText,
  ChevronRight,
  Ship,
  Calendar,
  MapPin,
  Package,
  DollarSign,
  Phone,
  Mail,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AssignmentBar } from "../components/assignment-bar";
import { EditAssignmentModal } from "../components/edit-assignment-modal";
import type { Container } from "../components/container-selector";
import type { Transporter } from "../components/transporter-selector";
import { useSuggestedTransporters } from "../../server/hooks/use-suggested-transporters";
import { useShipDetail } from "../../server/hooks/use-ship-detail";

import { useAssignTransporter } from "../../server/hooks/use-assign-transporter";
import { useShipContainers } from "../../server/hooks/use-ship-containers";
import { useConfirmPrice } from "../../server/hooks/use-confirm-price";
import { toast } from "sonner";
import { TransporterQuoteCard } from "../components/transporter-quote-card";
import { useTransporterQuotes } from "../../server/hooks/use-transporter-quotes";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface Assignment {
  date: Date;
  containers: Container[];
  transporter: string;
  price: number;
}

interface ShipmentDetailViewProps {
  shipmentId: string;
}

export const ShipmentDetailView = ({ shipmentId }: ShipmentDetailViewProps) => {
  // Fetch suggested transporters from API
  const {
    data: suggestedTransportersData,
    isLoading: isTransportersLoading,
    isError: isTransportersError,
  } = useSuggestedTransporters(shipmentId);

  // Fetch ship details
  const {
    data: ship,
    isLoading: isShipLoading,
    isError: isShipError,
  } = useShipDetail(shipmentId);

  // Fetch transporter quotes
  const {
    data: transporterQuotes,
    isLoading: isQuotesLoading,
    isError: isQuotesError,
  } = useTransporterQuotes(shipmentId);

  useEffect(() => {
    if (transporterQuotes) {
      console.log("Transporter Quotes Response:", transporterQuotes);
    }
  }, [transporterQuotes]);



  // Fetch ship containers
  const {
    data: shipContainers,
    isLoading: isContainersLoading,
    isError: isContainersError,
  } = useShipContainers(shipmentId);

  // Assignment mutation
  const { mutate: assignTransporter, isPending: isAssigning } = useAssignTransporter();

  // Confirm price mutation
  const { mutate: confirmPrice, isPending: isConfirming } = useConfirmPrice();

  // Use only transporters from quote API (available transporters with price quotes)
  const availableTransporters: Transporter[] = useMemo(() => {
    // Extract transporters from quote API with weight ranges from active quotes
    const fromQuotes = transporterQuotes?.map(tq => {
      // Get active quotes for this transporter
      const activeQuotes = tq.price_quotes?.filter(q =>
        q.status?.toUpperCase() === 'ACTIVE' &&
        new Date(q.valid_to) >= new Date()
      ) || [];

      // Calculate min/max weight from all active quotes (convert kg to tons)
      const minWeight = activeQuotes.length > 0
        ? Math.min(...activeQuotes.map(q => q.gross_weight_min / 1000))
        : 0;
      const maxWeight = activeQuotes.length > 0
        ? Math.max(...activeQuotes.map(q => q.gross_weight_max / 1000))
        : 0;

      return {
        id: tq.organization.id,
        name: tq.organization.name,
        email: tq.organization.email || '',
        phone: tq.organization.phone || '',
        containersCovered: 0, // Not provided in quote API
        basePrice: 0,
        minWeight,
        maxWeight,
      };
    }) || [];

    console.log("Available Transporters (from quotes only):", fromQuotes);

    return fromQuotes;
  }, [transporterQuotes]);

  const [containers, setContainers] = useState<Container[]>([]);

  // Update containers state when API data is loaded
  useEffect(() => {
    console.log("Ship Containers Raw Data:", shipContainers);
    console.log("Is Loading:", isContainersLoading);

    if (shipContainers && !isContainersLoading) {
      const mappedContainers: Container[] = shipContainers.map((c) => {
        console.log("Container status from API:", c.status);
        return {
          id: c.container_number || `CTN-${c.id}`, // Use container_number for display
          numericId: c.id, // Keep numeric ID for API submission
          type: `${c.container_size} ${c.container_type}`.replace(/_/g, " ").toUpperCase(),
          weight: c.gross_weight,
          contents: c.container_details?.commodity?.[0] || "Unknown",
          // Show as available unless explicitly assigned
          status: (c.status?.toLowerCase() === "assigned" ? "assigned" : "available") as "available" | "assigned",
        };
      });

      console.log("Mapped Containers:", mappedContainers);

      setContainers(prev => {
        if (prev.length === 0) {
          return mappedContainers;
        }
        // Merge updates if containers change status, but basic mapping logic stays
        // For simplicity, we just init if empty. 
        // Real-time updates would need more complex merging logic.
        return prev;
      });
    }
  }, [shipContainers, isContainersLoading]);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const availableContainers = containers.filter(
    (c) => c.status === "available"
  );

  const handleConfirmAssignment = (assignment: {
    containers: string[];
    transporter: Transporter;
    price: number;
    transporterId?: number; // Optional in type, but we expect it
  }) => {
    // Validate we have numeric IDs
    if (!shipmentId) {
      toast.error("Missing shipment ID");
      return;
    }

    // Find numeric container IDs
    const numericContainerIds: number[] = [];
    const assignedContainersObj: Container[] = [];

    // UI passes container string IDs (e.g. "CTN-27"), we need to map back to numeric IDs or stored numericId
    assignment.containers.forEach(uiId => {
      const container = containers.find(c => c.id === uiId);
      if (container && container.numericId) {
        numericContainerIds.push(container.numericId);
        assignedContainersObj.push(container);
      }
    });

    if (numericContainerIds.length === 0) {
      toast.error("No valid containers selected");
      return;
    }

    if (!assignment.transporter.id && !assignment.transporterId) {
      toast.error("Unknown transporter ID");
      return;
    }

    const payload = {
      ship_id: parseInt(shipmentId),
      transporter_id: assignment.transporter.id || assignment.transporterId || 0,
      container_ids: numericContainerIds,
      computed_price: assignment.price
    };

    assignTransporter(payload, {
      onSuccess: () => {
        // Optimistic update or wait for refetch
        // We'll update local state for immediate feedback
        const newAssignment: Assignment = {
          date: new Date(),
          containers: assignedContainersObj,
          transporter: assignment.transporter.name,
          price: assignment.price,
        };

        setAssignments([...assignments, newAssignment]);

        // Update container status
        setContainers(
          containers.map((c) =>
            assignment.containers.includes(c.id)
              ? { ...c, status: "assigned" as const }
              : c
          )
        );
      }
    });
  };

  const handleEdit = (index: number) => {
    setEditingIndex(index);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (data: { transporter: string; price: number }) => {
    if (editingIndex !== null) {
      const updated = [...assignments];
      updated[editingIndex] = {
        ...updated[editingIndex],
        transporter: data.transporter,
        price: data.price,
      };
      setAssignments(updated);
    }
    setIsEditModalOpen(false);
    setEditingIndex(null);
  };

  const handleRemoveClick = (index: number) => {
    setRemovingIndex(index);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmRemove = () => {
    if (removingIndex !== null) {
      const assignment = assignments[removingIndex];
      // Return containers to available
      setContainers(
        containers.map((c) =>
          assignment.containers.some((ac) => ac.id === c.id)
            ? { ...c, status: "available" as const }
            : c
        )
      );
      setAssignments(assignments.filter((_, i) => i !== removingIndex));
      setIsDeleteDialogOpen(false);
      setRemovingIndex(null);
    }
  };

  const documents = [
    { name: "Bill of Lading.pdf", type: "BOL" },
    { name: "Commercial Invoice.pdf", type: "Invoice" },
    { name: "Packing List.pdf", type: "Packing List" },
  ];

  return (
    <ProtectedRoute allowedRoles={["cs"]}>
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8 pt-8 md:pt-10 lg:pt-12">
        {/* Header with Breadcrumb */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="-ml-1" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      href="/dashboard/cs"
                      className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      Dashboard
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-4 w-4" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      href="/dashboard/cs/assign-transporter"
                      className="text-zinc-600 hover:text-brand-primary dark:text-zinc-400 dark:hover:text-brand-accent"
                    >
                      Transporter Assignment
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-4 w-4" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage>Shipment Details</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-brand-primary/10 dark:bg-brand-primary/20">
                  <Ship className="h-5 w-5 text-brand-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    Shipment Details
                  </h1>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    Shipment ID:{" "}
                    <span className="font-mono font-medium">{isShipLoading ? "..." : ship?.ship_number || shipmentId}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {isShipLoading ? (
          <div className="flex flex-1 items-center justify-center p-12">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-zinc-400" />
              <p className="mt-4 text-sm text-zinc-500">Loading shipment details...</p>
            </div>
          </div>
        ) : isShipError ? (
          <div className="flex flex-1 items-center justify-center p-12">
            <div className="text-center max-w-md">
              <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
              <h3 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Error Loading Shipment</h3>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                There was a problem loading the shipment details. Please try again later.
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          </div>
        ) : !ship ? (
          <div className="flex flex-1 items-center justify-center p-12">
            <div className="text-center">
              <Ship className="mx-auto h-12 w-12 text-zinc-300" />
              <h3 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Shipment Not Found</h3>
              <p className="mt-2 text-sm text-zinc-500">The requested shipment could not be found.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left Column */}
            <div className="flex-1 space-y-6">
              {/* Ship Information */}
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Ship className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    Ship & Voyage Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        <MapPin className="h-4 w-4" />
                        Origin Port
                      </div>
                      <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 pl-6 capitalize">
                        {ship.origin.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        <MapPin className="h-4 w-4" />
                        Destination Port
                      </div>
                      <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 pl-6 capitalize">
                        {ship.destination.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        <Calendar className="h-4 w-4" />
                        Pickup Date
                      </div>
                      <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 pl-6">
                        {new Date(ship.pickup_date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        <Calendar className="h-4 w-4" />
                        Delivery Date
                      </div>
                      <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 pl-6">
                        {new Date(ship.delivery_date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Associated Documents */}
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    Associated Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-md bg-zinc-200 dark:bg-zinc-800">
                          <FileText className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 block">
                            Bill of Lading
                          </span>
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                            {ship.shipment_details?.bill_of_lading_number || "N/A"}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-md bg-zinc-200 dark:bg-zinc-800">
                          <FileText className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 block">
                            Pickup Number
                          </span>
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                            {ship.shipment_details?.pickup_number || "N/A"}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-md bg-zinc-200 dark:bg-zinc-800">
                          <FileText className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 block">
                            Delivery Number
                          </span>
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                            {ship.shipment_details?.delivery_number || "N/A"}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Assignment Bar */}
              <AssignmentBar
                containers={containers}
                transporters={availableTransporters}
                onConfirm={handleConfirmAssignment}
              />

              {/* Available Containers */}
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Package className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    Ship Containers
                    <Badge
                      variant="outline"
                      className="ml-2 bg-brand-primary/10 text-brand-primary border-brand-primary/20 dark:bg-brand-primary/20 dark:text-brand-primary dark:border-brand-primary/30"
                    >
                      {availableContainers.length} Available
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {availableContainers.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
                      <p className="mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        No containers remaining
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                        All containers have been assigned
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Containers Grid */}
                      <div className="grid grid-cols-1 gap-3 md:hidden">
                        {availableContainers.map((container) => (
                          <div key={container.id} className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">{container.id}</p>
                                <p className="text-[10px] text-zinc-500">{container.type}</p>
                              </div>
                              <Badge variant="outline" className="bg-brand-primary/10 text-brand-primary border-brand-primary/20">Available</Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              <div>
                                <p className="text-[8px] uppercase tracking-wider text-zinc-400 font-bold">Weight</p>
                                <p className="text-xs">{container.weight} tons</p>
                              </div>
                              <div>
                                <p className="text-[8px] uppercase tracking-wider text-zinc-400 font-bold">Contents</p>
                                <p className="text-xs truncate">{container.contents}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Containers Table */}
                      <div className="hidden md:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50/50 dark:bg-zinc-900/50">
                              <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                                Container ID
                              </TableHead>
                              <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                                Type
                              </TableHead>
                              <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                                Weight (tons)
                              </TableHead>
                              <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                                Contents
                              </TableHead>
                              <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                                Status
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {availableContainers.map((container) => (
                              <TableRow key={container.id}>
                                <TableCell className="font-medium font-mono text-zinc-900 dark:text-zinc-100">
                                  {container.id}
                                </TableCell>
                                <TableCell className="text-zinc-600 dark:text-zinc-400">
                                  {container.type}
                                </TableCell>
                                <TableCell className="text-zinc-600 dark:text-zinc-400">
                                  {container.weight} tons
                                </TableCell>
                                <TableCell className="text-zinc-600 dark:text-zinc-400">
                                  {container.contents}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className="bg-brand-primary/10 text-brand-primary border-brand-primary/20 dark:bg-brand-primary/20 dark:text-brand-primary dark:border-brand-primary/30"
                                  >
                                    Available
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Assignment History */}
              {assignments.length > 0 && (
                <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        Assignment History
                        <Badge
                          variant="outline"
                          className="ml-2 bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
                        >
                          {assignments.length}
                        </Badge>
                      </CardTitle>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => confirmPrice(shipmentId)}
                        disabled={isConfirming}
                        className="bg-brand-primary hover:bg-brand-primary/90 text-white"
                      >
                        {isConfirming ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <DollarSign className="h-4 w-4 mr-2" />
                        )}
                        Confirm Price
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Mobile Assignment History Cards */}
                    <div className="grid grid-cols-1 gap-4 md:hidden">
                      {assignments.map((assignment, index) => (
                        <div key={index} className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                              <Calendar className="h-3.5 w-3.5" />
                              <span className="text-xs">
                                {assignment.date.toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 font-bold text-zinc-900 dark:text-zinc-100">
                              <DollarSign className="h-3.5 w-3.5" />
                              {assignment.price.toLocaleString()}
                            </div>
                          </div>
                          <div className="mb-3">
                            <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-1">Transporter</p>
                            <p className="text-sm font-medium">{assignment.transporter}</p>
                          </div>
                          <div className="mb-4">
                            <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-1">Containers</p>
                            <div className="flex flex-wrap gap-1">
                              {assignment.containers.map((c) => (
                                <Badge
                                  key={c.id}
                                  variant="outline"
                                  className="font-mono text-[10px] px-1 h-5"
                                >
                                  {c.id}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div className="flex gap-2 pt-2 border-t">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(index)}
                              className="flex-1 h-8"
                            >
                              <Edit className="h-3.5 w-3.5 mr-1.5" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveClick(index)}
                              className="flex-1 h-8 text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Assignment History Table */}
                    <div className="hidden md:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-zinc-50/50 dark:bg-zinc-900/50">
                            <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                              Assignment Date
                            </TableHead>
                            <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                              Containers
                            </TableHead>
                            <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                              Transporter
                            </TableHead>
                            <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">
                              Price
                            </TableHead>
                            <TableHead className="font-semibold text-zinc-400 uppercase text-[10px] tracking-widest text-right">
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {assignments.map((assignment, index) => (
                            <TableRow key={index}>
                              <TableCell className="text-zinc-600 dark:text-zinc-400">
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                                  <span className="text-sm">
                                    {assignment.date.toLocaleString("en-US", {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {assignment.containers.map((c) => (
                                    <Badge
                                      key={c.id}
                                      variant="outline"
                                      className="font-mono text-xs bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
                                    >
                                      {c.id}
                                    </Badge>
                                  ))}
                                </div>
                              </TableCell>
                              <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">
                                {assignment.transporter}
                              </TableCell>
                              <TableCell className="font-semibold text-zinc-900 dark:text-zinc-100">
                                <div className="flex items-center gap-1">
                                  <DollarSign className="h-3.5 w-3.5 text-zinc-400" />
                                  {assignment.price.toLocaleString()}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-2 justify-end">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEdit(index)}
                                    className="h-8"
                                  >
                                    <Edit className="h-3.5 w-3.5 mr-1.5" />
                                    Edit
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleRemoveClick(index)}
                                    className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 dark:text-red-400 dark:hover:text-red-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                    Remove
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>


            {/* Right Column */}
            <div className="lg:w-96 space-y-6">
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm sticky top-6">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Ship className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    Available Transporters
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                  {isQuotesLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-zinc-400" />
                      <p className="mt-2 text-sm text-zinc-500">Loading quotes...</p>
                    </div>
                  ) : isQuotesError ? (
                    <div className="text-center py-8">
                      <AlertTriangle className="mx-auto h-8 w-8 text-red-500 opacity-50" />
                      <p className="mt-2 text-sm text-zinc-500">Failed to load quotes</p>
                    </div>
                  ) : !transporterQuotes || transporterQuotes.length === 0 ? (
                    <div className="text-center py-8">
                      <Ship className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
                      <p className="mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        No quotes available
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transporterQuotes.map((quoteData, index) => (
                        <TransporterQuoteCard key={index} data={quoteData} />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

          </div>
        )}

        {/* Edit Modal */}
        <EditAssignmentModal
          open={isEditModalOpen}
          onOpenChange={setIsEditModalOpen}
          assignment={editingIndex !== null ? assignments[editingIndex] : null}
          onSave={handleSaveEdit}
        />

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <DialogTitle className="text-lg font-semibold">
                  Remove Assignment
                </DialogTitle>
              </div>
              <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400 pt-2">
                Are you sure you want to remove this assignment? The containers
                will be returned to the available pool and can be reassigned.
              </DialogDescription>
              {removingIndex !== null && assignments[removingIndex] && (
                <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Transporter:
                      </span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {assignments[removingIndex].transporter}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Containers:
                      </span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {assignments[removingIndex].containers.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Price:
                      </span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        ${assignments[removingIndex].price.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </DialogHeader>
            <DialogFooter className="flex-row gap-3 sm:gap-3 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setRemovingIndex(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmRemove}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white dark:bg-red-600 dark:hover:bg-red-700"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Remove Assignment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
};
