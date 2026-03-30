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
  Edit,
  Trash2,
  FileText,
  ChevronRight,
  ChevronLeft,
  Ship,
  Calendar,
  MapPin,
  Package,
  Loader2,
  AlertTriangle,
  Eye,
  MoreHorizontal,
  Building2,
  Mail,
  Phone,
  Ban,
  Box,
} from "lucide-react";
import { useTranslation } from "react-i18next";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AssignmentBar } from "../components/assignment-bar";
import { EditAssignmentModal } from "../components/edit-assignment-modal";
import { ShipItemDocumentsModal } from "../components/ship-item-documents-modal";
import { ShipItemTrackingSheet } from "../components/ship-item-tracking-sheet";
import { ShipmentTrackingSheet } from "../components/shipment-tracking-sheet";
import type { Container } from "../components/container-selector";
import type { Transporter } from "../components/transporter-selector";
import type {
  TransporterQuote,
  Quote,
  SuggestedTransporter,
  ApiContainer,
} from "../../server/types";
import { useSuggestedTransporters } from "../../server/hooks/use-suggested-transporters";
import { useShipDetail } from "../../server/hooks/use-ship-detail";
import { useShipDocuments } from "../../server/hooks/use-ship-documents";

import { useAssignTransporter } from "../../server/hooks/use-assign-transporter";
import { useUpdateShipItem } from "../../server/hooks/use-update-ship-item";
import { useDeleteShipItem } from "../../server/hooks/use-delete-ship-item";
import { useShipContainers } from "../../server/hooks/use-ship-containers";
import { useShipItems } from "../../server/hooks/use-ship-items";
import { useRejectedShipItems } from "../../server/hooks/use-rejected-ship-items";
import { useConfirmPrice } from "../../server/hooks/use-confirm-price";
import { toast } from "sonner";
import { TransporterQuoteCard } from "../components/transporter-quote-card";
import { useTransporterQuotes } from "../../server/hooks/use-transporter-quotes";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { handleApiError } from "@/lib/error-handler";
function ContainerDetailPopover({
  container,
  className,
}: {
  container: ApiContainer;
  className?: string;
}) {
  const { t } = useTranslation();
  const size = (container.container_size || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const type = (container.container_type || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono transition-colors cursor-pointer",
            "hover:bg-brand-primary/10 hover:border-brand-primary/30 hover:text-brand-primary",
            className,
          )}
        >
          {container.container_number ?? "—"}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-0 overflow-hidden"
        align="start"
        sideOffset={6}
      >
        <div className="bg-zinc-50 dark:bg-zinc-900 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Box className="h-4 w-4 text-brand-primary" />
            <span className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100">
              {container.container_number}
            </span>
          </div>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("container_size")}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {size || "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("type")}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {type || "—"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("gross_weight")}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {container.gross_weight != null
                  ? `${container.gross_weight.toLocaleString()} ${container.gross_weight_unit || "kg"}`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("tare_weight")}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {container.tare_weight != null
                  ? `${container.tare_weight.toLocaleString()} ${container.gross_weight_unit || "kg"}`
                  : "—"}
              </p>
            </div>
          </div>
          {container.container_details?.commodity &&
            container.container_details.commodity.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                  {t("commodity")}
                </p>
                <div className="flex flex-wrap gap-1">
                  {container.container_details.commodity.map((c, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="text-xs capitalize"
                    >
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          {container.container_details?.instruction && (
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("instruction")}
              </p>
              <p className="text-zinc-700 dark:text-zinc-300 text-xs">
                {container.container_details.instruction}
              </p>
            </div>
          )}
          {container.recommended_truck_type && (
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-0.5">
                {t("recommended_truck_type")}
              </p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100 capitalize">
                {container.recommended_truck_type.replace(/_/g, " ")}
              </p>
            </div>
          )}
          <div className="flex items-center gap-4 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider font-bold text-zinc-400">
                {t("status")}
              </span>
              <Badge variant="outline" className="text-[10px] capitalize">
                {(container.status || "—").replace(/_/g, " ")}
              </Badge>
            </div>
            {container.is_returning && (
              <Badge
                variant="outline"
                className="text-[10px] bg-amber-50 text-amber-700 border-amber-200"
              >
                {t("returning")}
              </Badge>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface Assignment {
  /** From API (ship-item id); required for PATCH */
  shipItemId?: number;
  date: Date;
  containers: Container[];
  transporter: string;
  price: number;
  /** Ship item status from API (e.g. started, delivered) */
  status?: string;
}

interface ShipmentDetailViewProps {
  shipmentId: string;
}

export const ShipmentDetailView = ({ shipmentId }: ShipmentDetailViewProps) => {
  const { t } = useTranslation();
  // Fetch ship details first (needed to decide if we fetch transporter data)
  const {
    data: ship,
    isLoading: isShipLoading,
    isError: isShipError,
    error: shipError,
  } = useShipDetail(shipmentId);

  const showTransporterSuggestions =
    !!ship && ship.status !== "accepted_by_shipper";

  // Fetch suggested transporters (disabled when ship accepted by shipper)
  const { data: suggestedTransportersData, isError: isTransportersError } =
    useSuggestedTransporters(shipmentId, {
      enabled: showTransporterSuggestions,
    });

  // Fetch transporter quotes (disabled when ship accepted by shipper)
  const {
    data: transporterQuotes,
    isLoading: isQuotesLoading,
    isError: isQuotesError,
    error: quotesError,
  } = useTransporterQuotes(shipmentId, {
    enabled: showTransporterSuggestions,
  });

  // Fetch ship documents (CS read-only)
  const { data: shipDocumentsData } = useShipDocuments(shipmentId);

  // Fetch ship containers from GET /cs/ship/{ship_id}/containers (secondary source, fallback)
  const {
    data: shipContainers,
    isLoading: isContainersLoading,
    isError: isContainersError,
    error: containersError,
  } = useShipContainers(shipmentId, {
    assigned_on_ship_item: false,
    per_page: 100,
  });

  // Fetch assignment history from GET /ship-item?ship_id={shipmentId}
  const shipIdNum = parseInt(shipmentId, 10);
  const { data: shipItemsData } = useShipItems({
    ship_id: Number.isNaN(shipIdNum) ? undefined : shipIdNum,
    per_page: 100,
  });

  // Rejected ship items pagination state
  const [rejectedPage, setRejectedPage] = useState(1);
  const rejectedPerPage = 10;

  const {
    data: rejectedItemsData,
    isLoading: isRejectedLoading,
    isFetching: isRejectedFetching,
  } = useRejectedShipItems({
    ship_id: Number.isNaN(shipIdNum) ? undefined : shipIdNum,
    page: rejectedPage,
    per_page: rejectedPerPage,
  });

  // Handle all query errors
  useEffect(() => {
    if (isTransportersError && suggestedTransportersData === undefined) {
      // Logic inside handleApiError already handles ApiError vs Error
    }
  }, [isTransportersError, suggestedTransportersData]);

  useEffect(() => {
    const error = isShipError
      ? shipError
      : isQuotesError
        ? quotesError
        : isContainersError
          ? containersError
          : null;
    if (error) {
      handleApiError(error);
    }
  }, [
    isShipError,
    isQuotesError,
    isContainersError,
    shipError,
    quotesError,
    containersError,
  ]);

  // Assignment mutations
  const { mutate: assignTransporter } = useAssignTransporter();
  const { mutate: updateShipItem } = useUpdateShipItem();
  const { mutate: deleteShipItem, isPending: isDeleting } = useDeleteShipItem();

  // Confirm price mutation
  const { mutate: confirmPrice, isPending: isConfirming } = useConfirmPrice();

  const availableTransporters: Transporter[] = useMemo(() => {
    // 1. Map from quote API (priority)
    const fromQuotes =
      transporterQuotes?.map((tq: TransporterQuote) => {
        // Get active quotes (case-insensitive)
        const activeQuotes =
          tq.price_quotes?.filter(
            (q: Quote) =>
              (q.status || "").toUpperCase() === "ACTIVE" &&
              new Date(q.valid_to) >= new Date(),
          ) || [];

        // Calculate weight range from all quotes (active or not) to be more helpful
        const allQuotes = tq.price_quotes || [];
        const minWeight =
          allQuotes.length > 0
            ? Math.min(...allQuotes.map((q: Quote) => q.gross_weight_min || 0))
            : 0;
        const maxWeight =
          allQuotes.length > 0
            ? Math.max(...allQuotes.map((q: Quote) => q.gross_weight_max || 0))
            : 0;

        // Get base price from first active quote, or fallback to organization amount
        let basePrice = activeQuotes.length > 0 ? activeQuotes[0].amount : 0;
        if (basePrice === 0 && tq.organization?.amount) {
          basePrice = Number(tq.organization.amount);
        }

        return {
          id: tq.organization.id,
          name: tq.organization.name,
          email: tq.organization.email || "",
          phone: tq.organization.phone || "",
          containersCovered: 0,
          basePrice,
          minWeight,
          maxWeight,
          availableTrucks: tq.organization.available_trucks ?? 0,
          nearestDistance: tq.organization.nearest_distance,
        };
      }) || [];

    // 2. Map from suggested transporters (fallback/merging)
    const fromSuggested =
      suggestedTransportersData?.map((st: SuggestedTransporter) => ({
        id: st.id,
        name: st.name,
        email: st.email || "",
        phone: st.phone || "",
        containersCovered: st.containers_covered || 0,
        basePrice: 0,
        minWeight: 0,
        maxWeight: 0,
        availableTrucks: st.available_trucks ?? 0,
        nearestDistance: st.nearest_distance,
      })) || [];

    // Merge: prioritize data from quotes if same transporter exists
    const merged = [...fromQuotes];
    fromSuggested.forEach((st) => {
      if (!merged.find((t) => t.id === st.id)) {
        merged.push(st);
      }
    });

    console.log("[DEBUG] Final Available Transporters:", merged);

    return merged;
  }, [transporterQuotes, suggestedTransportersData]);

  const [containers, setContainers] = useState<Container[]>([]);

  // Update containers state when API data is loaded
  useEffect(() => {
    let rawContainers: ApiContainer[] | undefined = undefined;
    let sourcePrefix = "";

    if (ship?.containers && Array.isArray(ship.containers)) {
      rawContainers = ship.containers;
      sourcePrefix = "Ship Detail";
    } else if (shipContainers) {
      if (Array.isArray(shipContainers)) {
        rawContainers = shipContainers;
        sourcePrefix = "API Array";
      } else if (
        typeof shipContainers === "object" &&
        "items" in shipContainers &&
        Array.isArray((shipContainers as { items: unknown }).items)
      ) {
        rawContainers = (shipContainers as { items: ApiContainer[] }).items;
        sourcePrefix = "API Items";
      } else if (
        typeof shipContainers === "object" &&
        "data" in shipContainers &&
        Array.isArray((shipContainers as { data: unknown }).data)
      ) {
        rawContainers = (shipContainers as { data: ApiContainer[] }).data;
        sourcePrefix = "API Data Wrapper";
      }
    }

    const loading = isShipLoading || isContainersLoading;

    // Log as a string for easier copying from console
    console.log(
      `[DEBUG] Syncing Containers from ${sourcePrefix || "None"}. Loading: ${loading}, Raw Count: ${rawContainers?.length ?? "N/A"}`,
    );

    if (rawContainers && !loading) {
      const mappedContainers: Container[] = rawContainers.map((c) => {
        const statusValue = (c.status || "").toString().toLowerCase();
        // Be more inclusive with "available" statuses
        const isAvailable =
          statusValue === "available" ||
          statusValue === "ready" ||
          statusValue === "pending" ||
          statusValue === "created" ||
          statusValue === "price_requested" ||
          statusValue === "" ||
          !c.status;

        console.log(
          `[DEBUG] Mapping Container id=${c.id}, Raw Status: "${c.status}", Is Available: ${isAvailable}`,
        );

        return {
          id: String(c.id),
          containerName: c.container_number || undefined,
          numericId: c.id,
          type:
            `${c.container_size || ""} ${c.container_type || ""}`
              .trim()
              .replace(/_/g, " ")
              .toUpperCase() || "CARGO",
          weight: c.gross_weight || 0,
          weightUnit: c.gross_weight_unit || undefined,
          contents: c.container_details?.commodity?.[0] || "Unknown",
          status: (isAvailable ? "price-requested" : "assigned") as
            | "price-requested"
            | "assigned",
          isReturning: !!c.is_returning,
          returnLocationInfo: c.return_location_info || null,
        };
      });

      console.log(
        `[DEBUG] Successfully mapped ${mappedContainers.length} containers. Price Requested: ${mappedContainers.filter((c) => c.status === "price-requested").length}`,
      );
      setContainers(mappedContainers);
    }
  }, [ship?.containers, shipContainers, isShipLoading, isContainersLoading]);

  // Derive available (unassigned) containers for selector
  const availableContainers = useMemo(() => {
    return containers.filter((c) => c.status === "price-requested");
  }, [containers]);

  // Assignment History from GET /ship-item?ship_id={shipmentId}
  const displayAssignments = useMemo((): Assignment[] => {
    const items = shipItemsData?.items ?? [];
    return items.map((item) => {
      const rawContainers = (item.containers ?? []) as ApiContainer[];
      const mappedContainers: Container[] = rawContainers.map((c) => {
        const statusValue = (c.status || "").toString().toLowerCase();
        const isAvailable =
          statusValue === "available" ||
          statusValue === "ready" ||
          statusValue === "pending" ||
          statusValue === "created" ||
          statusValue === "price_requested" ||
          statusValue === "" ||
          !c.status;
        return {
          id: String(c.id),
          containerName: c.container_number || undefined,
          numericId: c.id,
          type:
            `${c.container_size || ""} ${c.container_type || ""}`
              .trim()
              .replace(/_/g, " ")
              .toUpperCase() || "CARGO",
          weight: c.gross_weight || 0,
          contents: c.container_details?.commodity?.[0] || "Unknown",
          status: (isAvailable ? "price-requested" : "assigned") as
            | "price-requested"
            | "assigned",
          isReturning: !!c.is_returning,
          returnLocationInfo: c.return_location_info || null,
        };
      });
      // Resolve transporter name: use API name, or lookup by transporter_id so edit modal Select has a matching option
      const transporterName =
        item.transporter_name ??
        (item.transporter_id != null
          ? availableTransporters.find((t) => t.id === item.transporter_id)
              ?.name
          : null) ??
        "—";
      return {
        shipItemId: item.id,
        date: new Date(item.created_at),
        containers: mappedContainers,
        transporter: transporterName,
        price: parseFloat(String(item.computed_price)) || 0,
        status: item.status ?? undefined,
      };
    });
  }, [shipItemsData?.items, availableTransporters]);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [viewDocsIndex, setViewDocsIndex] = useState<number | null>(null);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [trackingShipItemId, setTrackingShipItemId] = useState<number | null>(
    null,
  );
  const [trackingSheetOpen, setTrackingSheetOpen] = useState(false);
  const [shipmentTrackingOpen, setShipmentTrackingOpen] = useState(false);

  // Containers selectable in edit modal: current assignment's + available (price-requested), deduped
  const editModalContainers = useMemo(() => {
    if (editingIndex === null) return [];
    const assignment = displayAssignments[editingIndex];
    if (!assignment) return [];
    const byId = new Map<string, Container>();
    assignment.containers.forEach((c) => byId.set(c.id, c));
    availableContainers.forEach((c) => byId.set(c.id, c));
    return Array.from(byId.values());
  }, [editingIndex, displayAssignments, availableContainers]);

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

    // UI passes container string IDs (API id as string, e.g. "27"); we use stored numericId for the API
    assignment.containers.forEach((uiId) => {
      const container = containers.find((c) => c.id === uiId);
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
      transporter_id:
        assignment.transporter.id || assignment.transporterId || 0,
      container_ids: numericContainerIds,
      computed_price: assignment.price,
    };

    assignTransporter(payload, {
      onSuccess: () => {
        // Ship items query is invalidated in useAssignTransporter; refetch will update Assignment History
        // Update container status locally so Price Requested table updates
        setContainers((prev) =>
          prev.map((c) =>
            assignment.containers.includes(c.id)
              ? { ...c, status: "assigned" as const }
              : c,
          ),
        );
      },
    });
  };

  const handleEdit = (index: number) => {
    setEditingIndex(index);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (data: {
    transporter: string;
    price: number;
    containerIds: number[];
  }) => {
    if (editingIndex === null) {
      setIsEditModalOpen(false);
      return;
    }
    const assignment = displayAssignments[editingIndex];
    if (!assignment?.shipItemId) {
      setIsEditModalOpen(false);
      setEditingIndex(null);
      return;
    }
    const transporter = availableTransporters.find(
      (t) => t.name === data.transporter,
    );
    const transporterId = transporter?.id ?? 0;
    updateShipItem(
      {
        shipItemId: assignment.shipItemId,
        data: {
          transporter_id: transporterId,
          container_ids: data.containerIds,
          computed_price: data.price,
        },
      },
      {
        onSettled: () => {
          setIsEditModalOpen(false);
          setEditingIndex(null);
        },
      },
    );
  };

  const handleRemoveClick = (index: number) => {
    setRemovingIndex(index);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmRemove = () => {
    if (removingIndex === null) return;
    const assignment = displayAssignments[removingIndex];
    if (!assignment?.shipItemId) {
      setIsDeleteDialogOpen(false);
      setRemovingIndex(null);
      return;
    }
    deleteShipItem(assignment.shipItemId, {
      onSettled: () => {
        setIsDeleteDialogOpen(false);
        setRemovingIndex(null);
      },
    });
  };

  const handleViewDocs = (index: number) => {
    setViewDocsIndex(index);
    setIsDocsModalOpen(true);
  };

  const handleTrack = (index: number) => {
    const shipItemId = displayAssignments[index]?.shipItemId ?? null;
    if (shipItemId != null) {
      setTrackingShipItemId(shipItemId);
      setTrackingSheetOpen(true);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["cs"]}>
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8 pt-4 md:pt-6 lg:pt-8 min-w-0">
        {/* Header with Breadcrumb */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      href="/dashboard/cs"
                      className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      {t("dashboard")}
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
                      {t("transporter_assignment")}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-4 w-4" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage>{t("shipment_details")}</BreadcrumbPage>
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
                    {t("shipment_details")}
                  </h1>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    {t("shipment_id")}:{" "}
                    <span className="font-mono font-medium">
                      {isShipLoading ? "..." : ship?.ship_number || shipmentId}
                    </span>
                  </p>
                </div>
              </div>
            </div>
            {ship &&
              (ship.status === "accepted_by_shipper" ||
                ship.status === "allocated" ||
                ship.status === "ready_for_pickup" ||
                ship.status === "in_transit" ||
                ship.status === "delivered" ||
                ship.status === "completed") && (
                <Button
                  onClick={() => setShipmentTrackingOpen(true)}
                  className="bg-brand-primary hover:bg-brand-primary/90 text-white font-medium"
                >
                  <MapPin className="h-4 w-4 mr-2" />
                  {t("track_shipment")}
                </Button>
              )}
          </div>
        </div>

        {/* Banner when ship is accepted by shipper */}
        {!isShipLoading && ship && ship.status === "accepted_by_shipper" && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-800 dark:bg-amber-950/40"
          >
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="font-medium text-amber-900 dark:text-amber-100">
                {t("shipment_accepted_banner")}
              </p>
              <p className="mt-1 text-amber-800 dark:text-amber-200">
                {t("confirmed_shipment_notice")}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col xl:flex-row gap-6 min-w-0">
          {/* Left Column */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Ship Information */}
            <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <Ship className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                  {t("ship_voyage_info")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-col space-y-8">
                  {/* Journey Path Visual */}
                  <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 py-4">
                    {/* Origin Node */}
                    <div className="flex flex-col items-center md:items-start text-center md:text-left z-10 w-full md:w-1/3">
                      <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5">
                        <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                        {ship?.origin?.toLowerCase().includes("djibouti")
                          ? t("origin_port")
                          : t("origin")}
                      </div>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 capitalize leading-tight mb-1">
                        {isShipLoading ? (
                          <Skeleton className="h-7 w-40" />
                        ) : (
                          ship?.origin?.replace(/_/g, " ") || "N/A"
                        )}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
                        <Calendar className="h-3 w-3" />
                        {isShipLoading ? (
                          <Skeleton className="h-4 w-24" />
                        ) : ship?.pickup_date ? (
                          new Date(ship.pickup_date).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric", year: "numeric" },
                          )
                        ) : (
                          "N/A"
                        )}
                      </div>
                    </div>

                    {/* Decorative Line & Icon */}
                    <div className="flex-1 flex items-center justify-center relative w-full md:w-auto my-4 md:my-0">
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-full h-[2px] bg-gradient-to-r from-brand-primary/10 via-brand-primary/40 to-brand-primary/10 rounded-full" />
                      </div>
                      <div className="relative z-10 bg-white dark:bg-zinc-950 p-3 rounded-full border border-brand-primary/20 shadow-sm">
                        <Ship className="h-6 w-6 text-brand-primary animate-pulse" />
                      </div>
                    </div>

                    {/* Destination Node */}
                    <div className="flex flex-col items-center md:items-end text-center md:text-right z-10 w-full md:w-1/3">
                      <div className="flex items-center gap-2 md:flex-row-reverse text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5">
                        <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                        {ship?.destination?.toLowerCase().includes("djibouti")
                          ? t("destination_port")
                          : t("destination")}
                      </div>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 capitalize leading-tight mb-1">
                        {isShipLoading ? (
                          <Skeleton className="h-7 w-40" />
                        ) : (
                          ship?.destination?.replace(/_/g, " ") || "N/A"
                        )}
                      </h3>
                      <div className="flex items-center gap-1.5 md:flex-row-reverse text-xs text-zinc-500 font-medium">
                        <Calendar className="h-3 w-3" />
                        {isShipLoading ? (
                          <Skeleton className="h-4 w-24" />
                        ) : ship?.delivery_date ? (
                          new Date(ship.delivery_date).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric", year: "numeric" },
                          )
                        ) : (
                          "N/A"
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Summary & Status Bar */}
                  <div className="flex items-center justify-between px-6 py-3.5 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                          {t("status")}
                        </span>
                        {isShipLoading ? (
                          <Skeleton className="h-6 w-24 rounded-full" />
                        ) : (
                          ship && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "capitalize text-[10px] px-2.5 py-0.5 h-6 font-bold",
                                ship.status === "created" &&
                                  "bg-zinc-50 text-zinc-700 border-zinc-200",
                                "bg-zinc-50 text-zinc-700 border-zinc-200",
                                ship.status === "price_requested" &&
                                  "bg-amber-50 text-amber-700 border-amber-200",
                                "bg-amber-50 text-amber-700 border-amber-200",
                                ship.status === "priced" &&
                                  "bg-blue-50 text-blue-700 border-blue-200",
                                "bg-blue-50 text-blue-700 border-blue-200",
                                ship.status === "accepted_by_shipper" &&
                                  "bg-green-50 text-green-700 border-green-200",
                                "bg-green-50 text-green-700 border-green-200",
                                ship.status === "rejected_by_shipper" &&
                                  "bg-red-50 text-red-700 border-red-200",
                                "bg-red-50 text-red-700 border-red-200",
                                ship.status === "allocated" &&
                                  "bg-indigo-50 text-indigo-700 border-indigo-200",
                                "bg-indigo-50 text-indigo-700 border-indigo-200",
                                ship.status === "ready_for_pickup" &&
                                  "bg-violet-50 text-violet-700 border-violet-200",
                                "bg-violet-50 text-violet-700 border-violet-200",
                                ship.status === "in_transit" &&
                                  "bg-emerald-50 text-emerald-700 border-emerald-200",
                                "bg-emerald-50 text-emerald-700 border-emerald-200",
                                ship.status === "delivered" &&
                                  "bg-brand-primary/10 text-brand-primary border-brand-primary/20",
                                "bg-brand-primary/10 text-brand-primary border-brand-primary/20",
                                ship.status === "completed" &&
                                  "bg-zinc-900 text-white border-zinc-900",
                                "bg-zinc-900 text-white border-zinc-900",
                              )}
                            >
                              {t(`ship_statuses.${ship.status}`)}
                            </Badge>
                          )
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                          {t("voyage_status")}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          <Package className="h-3.5 w-3.5 text-zinc-400" />
                          {ship?.status === "assigned"
                            ? t("in_schedule")
                            : t("pending_preparation")}
                        </div>
                      </div>
                    </div>
                    {/* Add any secondary action or additional ship property here */}
                    <div className="hidden sm:flex text-[11px] text-zinc-400 font-medium italic">
                      {t("express_freight")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Shipper + Associated Documents on one row */}
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Shipper Information - from GET /cs/ship/{id} */}
              {!isShipLoading && ship?.shipper && (
                <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm lg:flex-1 lg:min-w-0">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                      {t("shipper")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <div className="flex flex-col gap-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {ship.shipper.name}
                      </p>
                      {ship.shipper.email && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                          <Mail className="h-4 w-4 shrink-0" />
                          <a
                            href={`mailto:${ship.shipper.email}`}
                            className="hover:underline"
                          >
                            {ship.shipper.email}
                          </a>
                        </p>
                      )}
                      {ship.shipper.phone && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
                          <Phone className="h-4 w-4 shrink-0" />
                          <a
                            href={`tel:${ship.shipper.phone}`}
                            className="hover:underline"
                          >
                            {ship.shipper.phone}
                          </a>
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Associated Documents - from GET /cs/{ship_id}/documents */}
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm lg:flex-1 lg:min-w-0">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    {t("associated_documents")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(shipDocumentsData?.documents ?? []).map((doc) => {
                      const label =
                        doc.document_type === "PACKING_LIST"
                          ? t("packing_list")
                          : doc.document_type === "BILL_OF_LADING"
                            ? t("bill_of_lading")
                            : doc.document_type
                                .replace(/_/g, " ")
                                .toLowerCase()
                                .replace(/\b\w/g, (c) => c.toUpperCase());
                      const color =
                        doc.document_type === "PACKING_LIST"
                          ? "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400"
                          : "text-blue-600 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400";
                      return (
                        <div
                          key={doc.id}
                          className="group relative flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-brand-primary/50 hover:shadow-md transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2.5 rounded-lg", color)}>
                              <FileText className="h-5 w-5" />
                            </div>
                            <div>
                              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 block">
                                {label}
                              </span>
                              {doc.status && (
                                <span className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                                  {doc.status}
                                </span>
                              )}
                            </div>
                          </div>
                          {doc.presigned_url ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 text-zinc-400 hover:text-brand-primary hover:bg-brand-primary/5 rounded-full transition-colors shrink-0"
                              title={`${t("view")} ${label}`}
                              onClick={() =>
                                window.open(
                                  doc.presigned_url,
                                  "_blank",
                                  "noopener,noreferrer",
                                )
                              }
                            >
                              <Eye className="h-5 w-5" />
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                    {shipDocumentsData &&
                      shipDocumentsData.documents.length === 0 && (
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 col-span-full">
                          {t("no_documents")}
                        </p>
                      )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Price Requested Containers - hidden when ship is accepted_by_shipper */}
            {ship && ship.status !== "accepted_by_shipper" && (
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="h-5 w-5 text-brand-primary" />
                      {t("price_requested_containers")}
                      <Badge
                        variant="secondary"
                        className="ml-2 bg-brand-primary/10 text-brand-primary border-transparent h-5 text-[10px] font-bold"
                      >
                        {availableContainers.length}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isContainersLoading ? (
                    <>
                      <div className="grid grid-cols-1 gap-3 md:hidden">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div
                            key={i}
                            className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50 space-y-3"
                          >
                            <div className="flex justify-between">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-5 w-16" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <Skeleton className="h-3 w-12" />
                              <Skeleton className="h-3 w-20" />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden xl:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50 dark:bg-zinc-900/50 hover:bg-transparent">
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                {t("container_name")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Type
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Weight
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Contents
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Status
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {Array.from({ length: 3 }).map((_, i) => (
                              <TableRow key={i}>
                                <TableCell>
                                  <Skeleton className="h-4 w-20" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-4 w-32" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-4 w-12" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-4 w-32" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-5 w-20 rounded-full" />
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  ) : availableContainers.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
                      <p className="mt-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">
                        {t("no_containers_remaining")}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                        {t("all_containers_assigned")}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-3 md:hidden">
                        {availableContainers.map((container) => (
                          <div
                            key={container.id}
                            className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                  {container.containerName ?? container.id}
                                </p>
                                <p className="text-[10px] text-zinc-500">
                                  {container.type}
                                </p>
                              </div>
                              <Badge
                                variant="outline"
                                className="bg-brand-primary/10 text-brand-primary border-brand-primary/20"
                              >
                                {t("available")}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              <div>
                                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                                  <p className="text-[10px] uppercase tracking-wider text-zinc-800 dark:text-zinc-300 font-bold">
                                    {t("weight")}
                                  </p>
                                </div>
                                <p className="text-xs px-2">
                                  {container.weight}
                                  {container.weightUnit
                                    ? ` ${container.weightUnit}`
                                    : ""}
                                </p>
                              </div>
                              <div>
                                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                                  <p className="text-[10px] uppercase tracking-wider text-zinc-800 dark:text-zinc-300 font-bold">
                                    {t("contents")}
                                  </p>
                                </div>
                                <p className="text-xs truncate px-2">
                                  {container.contents}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden xl:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50 dark:bg-zinc-900/50 hover:bg-transparent">
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                {t("container_name")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Type
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Weight
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Contents
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                Status
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {availableContainers.map((container) => (
                              <TableRow key={container.id}>
                                <TableCell className="font-medium font-mono text-zinc-900 dark:text-zinc-100">
                                  {container.containerName ?? container.id}
                                </TableCell>
                                <TableCell>{container.type}</TableCell>
                                <TableCell>
                                  {container.weight}
                                  {container.weightUnit
                                    ? ` ${container.weightUnit}`
                                    : ""}
                                </TableCell>
                                <TableCell>{container.contents}</TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className="bg-brand-primary/10 text-brand-primary border-brand-primary/20"
                                  >
                                    {t("price_requested")}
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
            )}

            {/* Assignment History - from GET /ship-item?ship_id={shipmentId} */}
            {(isShipLoading || displayAssignments.length > 0) && (
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      {t("assignment_history")}
                      {!isShipLoading && (
                        <Badge
                          variant="outline"
                          className="ml-2 bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
                        >
                          {displayAssignments.length}
                        </Badge>
                      )}
                    </CardTitle>
                    {!isShipLoading &&
                      ship &&
                      (ship.status === "priced" ||
                        ship.status === "accepted_by_shipper") && (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800"
                        >
                          {t("priced")}
                        </Badge>
                      )}
                    {!isShipLoading &&
                      ship &&
                      ship.status !== "priced" &&
                      ship.status !== "accepted_by_shipper" && (
                        <TooltipProvider>
                          <Tooltip delayDuration={0}>
                            <TooltipTrigger asChild>
                              <div className="inline-block">
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => confirmPrice(shipmentId)}
                                  disabled={
                                    isConfirming ||
                                    availableContainers.length > 0
                                  }
                                  className="bg-brand-primary hover:bg-brand-primary/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isConfirming ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : null}
                                  {t("confirm_price")}
                                </Button>
                              </div>
                            </TooltipTrigger>
                            {(isConfirming ||
                              availableContainers.length > 0) && (
                              <TooltipContent>
                                <p>
                                  {availableContainers.length > 0
                                    ? t("please_assign_all_containers")
                                    : t("processing")}
                                </p>
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </TooltipProvider>
                      )}
                  </div>
                </CardHeader>
                <CardContent>
                  {isShipLoading ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 md:hidden">
                        {Array.from({ length: 2 }).map((_, i) => (
                          <div
                            key={i}
                            className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50 space-y-3"
                          >
                            <div className="flex justify-between">
                              <Skeleton className="h-4 w-full" />
                              <Skeleton className="h-4 w-3/4" />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden md:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50 dark:bg-zinc-900/50 hover:bg-transparent">
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                {t("assignment_date")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                {t("containers")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                                {t("status")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest text-right">
                                {t("price")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest text-right">
                                {t("actions")}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {Array.from({ length: 2 }).map((_, i) => (
                              <TableRow key={i}>
                                <TableCell>
                                  <Skeleton className="h-4 w-24" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-4 w-32" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-5 w-16" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-4 w-16 ml-auto" />
                                </TableCell>
                                <TableCell>
                                  <Skeleton className="h-8 w-16 ml-auto" />
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-4 xl:hidden">
                        {displayAssignments.map((assignment, index) => (
                          <div
                            key={index}
                            className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <Calendar className="h-3.5 w-3.5" />
                                <span className="text-xs">
                                  {assignment.date.toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {assignment.status && (
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "capitalize text-[10px]",
                                      assignment.status.toLowerCase() ===
                                        "delivered" &&
                                        "bg-emerald-50 text-emerald-700 border-emerald-200",
                                      assignment.status.toLowerCase() ===
                                        "started" &&
                                        "bg-blue-50 text-blue-700 border-blue-200",
                                    )}
                                  >
                                    {assignment.status.replace(/_/g, " ")}
                                  </Badge>
                                )}
                                <span className="font-bold">
                                  {assignment.price.toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <div className="mb-4">
                              <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                                <p className="text-[10px] uppercase text-zinc-800 dark:text-zinc-300 font-bold">
                                  {t("containers")}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-1 px-2">
                                {assignment.containers.map((c) => (
                                  <Badge
                                    key={c.id}
                                    variant="outline"
                                    className="font-mono text-[10px] px-1 h-5"
                                  >
                                    {c.containerName ?? "—"}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {assignment.shipItemId != null && (
                              <div className="flex gap-2 pt-2 border-t">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="w-full h-8"
                                    >
                                      <span className="sr-only">Open menu</span>
                                      <MoreHorizontal className="h-4 w-4" />
                                      <span className="ml-2">
                                        {t("actions")}
                                      </span>
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={() => handleViewDocs(index)}
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      <span>{t("view_docs")}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleTrack(index)}
                                    >
                                      <MapPin className="mr-2 h-4 w-4" />
                                      <span>{t("track")}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleEdit(index)}
                                      disabled={
                                        ship?.status === "accepted_by_shipper"
                                      }
                                    >
                                      <Edit className="mr-2 h-4 w-4" />
                                      <span>{t("edit")}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => handleRemoveClick(index)}
                                      className="text-red-600"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>{t("remove")}</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="hidden xl:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50 dark:bg-zinc-900/50 hover:bg-transparent">
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider whitespace-nowrap">
                                {t("date")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider">
                                {t("containers")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider">
                                {t("status")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider text-right whitespace-nowrap">
                                {t("price_etb_label")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider text-right">
                                {t("actions")}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {displayAssignments.map((assignment, index) => (
                              <TableRow key={index}>
                                <TableCell className="whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                                    <span className="text-sm">
                                      {assignment.date.toLocaleDateString()}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-wrap gap-1">
                                    {assignment.containers.map((c) => (
                                      <Badge
                                        key={c.id}
                                        variant="outline"
                                        className="font-mono text-[11px]"
                                      >
                                        {c.containerName ?? "—"}
                                      </Badge>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {assignment.status ? (
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "capitalize text-xs",
                                        assignment.status.toLowerCase() ===
                                          "delivered" &&
                                          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400",
                                        assignment.status.toLowerCase() ===
                                          "started" &&
                                          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400",
                                      )}
                                    >
                                      {assignment.status.replace(/_/g, " ")}
                                    </Badge>
                                  ) : (
                                    <span className="text-muted-foreground text-xs">
                                      —
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="font-semibold text-right whitespace-nowrap">
                                  <div className="flex items-center gap-1 justify-end">
                                    <span className="text-[10px] font-bold text-zinc-400">
                                      ETB
                                    </span>
                                    {assignment.price.toLocaleString()}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  {assignment.shipItemId != null ? (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          className="h-8 w-8 p-0"
                                        >
                                          <span className="sr-only">
                                            Open menu
                                          </span>
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                          onClick={() => handleTrack(index)}
                                          className="gap-2 cursor-pointer font-medium"
                                        >
                                          <MapPin className="h-4 w-4 text-zinc-500" />
                                          {t("track")}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => handleViewDocs(index)}
                                          className="gap-2 cursor-pointer font-medium"
                                        >
                                          <FileText className="h-4 w-4 text-zinc-500" />
                                          {t("documents")}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {ship?.status !==
                                          "accepted_by_shipper" && (
                                          <>
                                            <DropdownMenuItem
                                              onClick={() => handleEdit(index)}
                                              className="gap-2 cursor-pointer font-medium"
                                            >
                                              <Edit className="h-4 w-4 text-zinc-500" />
                                              {t("edit")}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleRemoveClick(index)
                                              }
                                              className="gap-2 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20 font-semibold"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                              {t("remove")}
                                            </DropdownMenuItem>
                                          </>
                                        )}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  ) : (
                                    <span className="text-xs text-zinc-400">
                                      —
                                    </span>
                                  )}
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
            )}

            {/* Rejected Ship Items */}
            {(isRejectedLoading ||
              (rejectedItemsData?.items?.length ?? 0) > 0) && (
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Ban className="h-5 w-5 text-red-500" />
                    {t("rejected_items")}
                    {!isRejectedLoading && (
                      <Badge
                        variant="outline"
                        className="ml-2 bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-800"
                      >
                        {rejectedItemsData?.total ?? 0}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isRejectedLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <div
                          key={i}
                          className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50 space-y-3"
                        >
                          <div className="flex justify-between">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      {/* Mobile cards */}
                      <div className="grid grid-cols-1 gap-4 xl:hidden">
                        {(rejectedItemsData?.items ?? []).map((item) => {
                          const itemContainers = (item.containers ??
                            []) as ApiContainer[];
                          const resolvedTransporter =
                            item.transporter_name ??
                            (item.transporter_id != null
                              ? availableTransporters.find(
                                  (t) => t.id === item.transporter_id,
                                )?.name
                              : null) ??
                            "—";
                          return (
                            <div
                              key={item.id}
                              className="p-4 border border-red-100 dark:border-red-900/30 rounded-lg bg-red-50/30 dark:bg-red-950/10"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                  <Calendar className="h-3.5 w-3.5" />
                                  <span className="text-xs">
                                    {new Date(
                                      item.updated_at,
                                    ).toLocaleDateString()}
                                  </span>
                                </div>
                                <Badge
                                  variant="outline"
                                  className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 text-[10px]"
                                >
                                  {t("ship_statuses.rejected_by_shipper")}
                                </Badge>
                              </div>
                              <div className="mb-3">
                                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 px-2 py-1 rounded mb-1">
                                  <p className="text-[10px] uppercase text-zinc-800 dark:text-zinc-300 font-bold">
                                    {t("containers")}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1 px-2">
                                  {itemContainers.map((c) => (
                                    <ContainerDetailPopover
                                      key={c.id}
                                      container={c}
                                      className="text-[10px] h-5 border-zinc-200"
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="flex justify-between items-center pt-2 border-t border-red-100 dark:border-red-900/30">
                                <span className="text-xs text-zinc-500">
                                  {t("transporter_label")}:{" "}
                                  {resolvedTransporter}
                                </span>
                                <span className="font-bold text-sm">
                                  <span className="text-[10px] font-bold text-zinc-400 mr-1">
                                    {item.currency || "ETB"}
                                  </span>
                                  {parseFloat(
                                    String(item.computed_price),
                                  ).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop table */}
                      <div
                        className={cn(
                          "hidden xl:block rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto transition-opacity",
                          isRejectedFetching && "opacity-70",
                        )}
                      >
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-50 dark:bg-zinc-900/50 hover:bg-transparent">
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider whitespace-nowrap">
                                {t("date")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider">
                                {t("containers")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider">
                                {t("transporter_label")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider text-right whitespace-nowrap">
                                {t("price_etb_label")}
                              </TableHead>
                              <TableHead className="font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-wider">
                                {t("status")}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(rejectedItemsData?.items ?? []).map((item) => {
                              const itemContainers = (item.containers ??
                                []) as ApiContainer[];
                              const resolvedTransporter =
                                item.transporter_name ??
                                (item.transporter_id != null
                                  ? availableTransporters.find(
                                      (t) => t.id === item.transporter_id,
                                    )?.name
                                  : null) ??
                                "—";
                              return (
                                <TableRow key={item.id}>
                                  <TableCell className="whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                                      <span className="text-sm">
                                        {new Date(
                                          item.updated_at,
                                        ).toLocaleDateString()}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                      {itemContainers.map((c) => (
                                        <ContainerDetailPopover
                                          key={c.id}
                                          container={c}
                                          className="text-[11px] border-zinc-200"
                                        />
                                      ))}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-sm">
                                    {resolvedTransporter}
                                  </TableCell>
                                  <TableCell className="font-semibold text-right whitespace-nowrap">
                                    <div className="flex items-center gap-1 justify-end">
                                      <span className="text-[10px] font-bold text-zinc-400">
                                        {item.currency || "ETB"}
                                      </span>
                                      {parseFloat(
                                        String(item.computed_price),
                                      ).toLocaleString()}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Badge
                                      variant="outline"
                                      className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 capitalize text-xs"
                                    >
                                      {t("ship_statuses.rejected_by_shipper")}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Pagination */}
                      {(rejectedItemsData?.pages ?? 1) > 1 && (
                        <div className="flex items-center justify-between pt-4">
                          <p className="text-sm text-zinc-500">
                            {t("page")} {rejectedItemsData?.page ?? 1} {t("of")}{" "}
                            {rejectedItemsData?.pages ?? 1}
                          </p>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setRejectedPage((p) => Math.max(1, p - 1))
                              }
                              disabled={rejectedPage <= 1}
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setRejectedPage((p) =>
                                  Math.min(
                                    rejectedItemsData?.pages ?? 1,
                                    p + 1,
                                  ),
                                )
                              }
                              disabled={
                                rejectedPage >= (rejectedItemsData?.pages ?? 1)
                              }
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Available Transporters (hidden when ship accepted by shipper) */}
          {showTransporterSuggestions && (
            <div className="xl:w-80 xl:shrink-0 space-y-6">
              <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm sticky top-6">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Ship className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    {t("available_transporters")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                  {isQuotesLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-zinc-400" />
                      <p className="mt-2 text-sm text-zinc-500">
                        {t("loading_quotes")}
                      </p>
                    </div>
                  ) : isQuotesError ? (
                    <div className="text-center py-8 text-sm text-red-500">
                      {t("fail_load_quotes")}
                    </div>
                  ) : !transporterQuotes || transporterQuotes.length === 0 ? (
                    <div className="text-center py-8 text-sm text-zinc-500 font-medium">
                      {t("no_quotes")}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transporterQuotes.map(
                        (quoteData: TransporterQuote, index: number) => (
                          <TransporterQuoteCard key={index} data={quoteData} />
                        ),
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Floating Assignment Bar - hidden when ship accepted by shipper */}
        {ship && ship.status !== "accepted_by_shipper" && (
          <AssignmentBar
            containers={containers}
            transporters={availableTransporters}
            onConfirm={handleConfirmAssignment}
          />
        )}

        {/* Modals & Dialogs */}
        <EditAssignmentModal
          open={isEditModalOpen}
          onOpenChange={setIsEditModalOpen}
          assignment={
            editingIndex !== null ? displayAssignments[editingIndex] : null
          }
          transporters={availableTransporters}
          availableContainersForEdit={editModalContainers}
          onSave={handleSaveEdit}
        />

        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <DialogTitle className="text-lg font-semibold">
                  {t("remove_assignment")}
                </DialogTitle>
              </div>
              <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400 pt-2">
                {t("remove_assignment_confirm")}
              </DialogDescription>
              {removingIndex !== null && displayAssignments[removingIndex] && (
                <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg border border-zinc-200 dark:border-zinc-800 text-sm space-y-1.5">
                  <div>
                    <span className="text-zinc-500">
                      {t("transporter_label")}:{" "}
                    </span>
                    <span className="font-medium">
                      {displayAssignments[removingIndex].transporter}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">
                      {t("containers_label")}:{" "}
                    </span>
                    <span className="font-medium">
                      {displayAssignments[removingIndex].containers.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">{t("price")}: </span>
                    <span className="font-medium">
                      ETB{" "}
                      {displayAssignments[removingIndex].price.toLocaleString()}
                    </span>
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
                {t("cancel")}
              </Button>
              <Button
                type="button"
                onClick={handleConfirmRemove}
                disabled={isDeleting}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white disabled:opacity-70"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("deleting")}
                  </>
                ) : (
                  t("remove_assignment")
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Documents Modal */}
        <ShipItemDocumentsModal
          open={isDocsModalOpen}
          onOpenChange={(next) => {
            setIsDocsModalOpen(next);
            if (!next) setViewDocsIndex(null);
          }}
          shipItemId={
            viewDocsIndex === null
              ? null
              : (displayAssignments[viewDocsIndex]?.shipItemId ?? null)
          }
        />

        <ShipItemTrackingSheet
          shipItemId={trackingShipItemId}
          open={trackingSheetOpen}
          onOpenChange={setTrackingSheetOpen}
        />

        <ShipmentTrackingSheet
          shipmentId={shipmentId}
          open={shipmentTrackingOpen}
          onOpenChange={setShipmentTrackingOpen}
        />
      </div>
    </ProtectedRoute>
  );
};
