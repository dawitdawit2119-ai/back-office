"use client";

import { useState, useEffect } from "react";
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
import { toast } from "sonner";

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

  // Fetch ship containers
  const {
    data: shipContainers,
    isLoading: isContainersLoading,
    isError: isContainersError,
  } = useShipContainers(shipmentId);

  // Assignment mutation
  const { mutate: assignTransporter, isPending: isAssigning } = useAssignTransporter();

  // Map suggested transporters to the Transporter type expected by the UI
  const availableTransporters: Transporter[] = suggestedTransportersData?.map(st => ({
    id: st.id,
    name: st.name,
    email: st.email,
    phone: st.phone,
    containersCovered: st.containers_covered,
    basePrice: 0, // Not provided in suggestion API
    minWeight: 0,
    maxWeight: 0,
  })) || [];

  const [containers, setContainers] = useState<Container[]>([]);

  // Update containers state when API data is loaded
  useEffect(() => {
    if (shipContainers?.items && !isContainersLoading) {
      const mappedContainers: Container[] = shipContainers.items.map((c) => {
        // Containers that are available for assignment:
        // - "created": newly created container
        // - "price_requested": waiting for price/assignment
        // - "priced": has price, ready for assignment
        // Containers that are NOT available (already assigned/in transit):
        // - "in_transit": already assigned and in transit
        // - "assigned": already assigned to a transporter
        const isAvailable = 
          c.status === "created" || 
          c.status === "price_requested" || 
          c.status === "priced";
        
        return {
          id: c.container_number || `CTN-${c.id}`, // Use container_number for display
          numericId: c.id, // Keep numeric ID for API submission
          type: `${c.container_size} ${c.container_type}`.replace(/_/g, " ").toUpperCase(),
          weight: c.gross_weight,
          contents: c.container_details?.commodity?.[0] || "Unknown",
          status: (isAvailable ? "available" : "assigned") as "available" | "assigned",
          isReturning: c.is_returning || false, // Include returning status
          returnLocationInfo: c.return_location_info || null, // Include return location info
        };
      });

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
                    className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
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
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-primary/10 dark:bg-primary/20">
                  <Ship className="h-5 w-5 text-primary" />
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
                      className="ml-2 bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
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
                    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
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
                                  className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
                                >
                                  Available
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Assignment History */}
              {assignments.length > 0 && (
                <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <CardHeader className="pb-4">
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
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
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
                                  ETB {assignment.price.toLocaleString()}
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
                <CardContent className="space-y-4">
                  {isTransportersLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-zinc-400" />
                      <p className="mt-2 text-sm text-zinc-500">Loading transporters...</p>
                    </div>
                  ) : isTransportersError ? (
                    <div className="text-center py-8">
                      <AlertTriangle className="mx-auto h-8 w-8 text-red-500 opacity-50" />
                      <p className="mt-2 text-sm text-zinc-500">Failed to load transporters</p>
                    </div>
                  ) : availableTransporters.length === 0 ? (
                    <div className="text-center py-8">
                      <Ship className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
                      <p className="mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        No transporters available
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableTransporters.map((transporter, index) => (
                        <div
                          key={transporter.name}
                          className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900/50 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                              {transporter.name}
                            </h4>
                            <Badge
                              variant="outline"
                              className="bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30"
                            >
                              #{index + 1}
                            </Badge>
                          </div>
                          <div className="space-y-2 text-sm">
                            {(transporter.email) && (
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <Mail className="h-3.5 w-3.5 text-zinc-400" />
                                <span className="text-xs truncate" title={transporter.email}>
                                  {transporter.email}
                                </span>
                              </div>
                            )}
                            {(transporter.phone) && (
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <Phone className="h-3.5 w-3.5 text-zinc-400" />
                                <span className="text-xs">
                                  {transporter.phone}
                                </span>
                              </div>
                            )}
                            {(transporter.containersCovered !== undefined) && (
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <Package className="h-3.5 w-3.5 text-zinc-400" />
                                <span className="text-xs">
                                  {transporter.containersCovered} containers covered
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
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
                        ETB {assignments[removingIndex].price.toLocaleString()}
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
