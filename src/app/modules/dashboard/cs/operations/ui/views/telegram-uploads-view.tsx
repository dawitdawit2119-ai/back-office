"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Eye, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchTelegramUploadFile } from "../../server/api";
import {
  useOrganizations,
  useReviewTelegramUpload,
  useTelegramUploads,
} from "../../server/hooks";
import {
  SHIP_ITEM_DOCUMENT_TYPES,
  TELEGRAM_UPLOAD_STATUSES,
  type ShipItemDocumentType,
  type TelegramUpload,
  type TelegramUploadFilters,
} from "../../server/types";
import {
  ALL,
  DataState,
  ErrorState,
  Field,
  FilterBar,
  FilterSelect,
  OrgName,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  Textarea,
  formatDateTime,
  parseOptionalInt,
  useOrgNameMap,
  type Tone,
} from "../components/shared";

const STATUS_TONE: Record<string, Tone> = {
  pending: "amber",
  confirmed: "green",
  rejected: "red",
};

export function TelegramUploadsView() {
  const { t } = useTranslation("operations");
  const [filters, setFilters] = useState<TelegramUploadFilters>({
    page: 1,
    per_page: 20,
    status: "pending",
  });
  const [itemInput, setItemInput] = useState("");
  const [preview, setPreview] = useState<TelegramUpload | null>(null);
  const [confirming, setConfirming] = useState<TelegramUpload | null>(null);
  const [rejecting, setRejecting] = useState<TelegramUpload | null>(null);

  const query = useTelegramUploads(filters);
  const transporters = useOrganizations("transporter");
  const names = useOrgNameMap(transporters.data);
  const items = query.data?.items ?? [];

  const update = (patch: Partial<TelegramUploadFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("telegram_title")}
        description={t("telegram_description")}
        onRefresh={() => query.refetch()}
        refreshing={query.isFetching}
      />

      <FilterBar>
        <FilterSelect
          label={t("status")}
          value={filters.status}
          options={TELEGRAM_UPLOAD_STATUSES}
          renderLabel={(v) => t(`upload_status_${v}`)}
          onChange={(v) => update({ status: v })}
        />
        <Field label={t("ship_item_id")}>
          <Input
            className="h-9 w-32 bg-background"
            inputMode="numeric"
            value={itemInput}
            onChange={(e) => setItemInput(e.target.value)}
            onBlur={() => update({ ship_item_id: parseOptionalInt(itemInput) })}
            onKeyDown={(e) =>
              e.key === "Enter" && update({ ship_item_id: parseOptionalInt(itemInput) })
            }
          />
        </Field>
      </FilterBar>

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_uploads")}
          emptyDescription={t("no_uploads_help")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("received")}</TableHead>
                  <TableHead>{t("transporter")}</TableHead>
                  <TableHead>{t("shipment")}</TableHead>
                  <TableHead>{t("file")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDateTime(u.created_at)}
                      <div className="text-xs text-muted-foreground">
                        {u.from_driver_id
                          ? t("from_driver_n", { id: u.from_driver_id })
                          : u.from_user_id
                            ? t("from_user_n", { id: u.from_user_id })
                            : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <OrgName id={u.organization_id} names={names} />
                    </TableCell>
                    <TableCell className="text-sm">
                      {t("ship_n", { id: u.ship_id })}
                      <div className="text-xs text-muted-foreground">
                        {t("item_n", { id: u.ship_item_id })}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>
                        {u.file_kind}
                        {u.mime_type ? (
                          <span className="text-xs text-muted-foreground"> · {u.mime_type}</span>
                        ) : null}
                      </div>
                      {u.caption && (
                        <div className="max-w-xs truncate text-xs italic text-muted-foreground" title={u.caption}>
                          “{u.caption}”
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Pill tone={STATUS_TONE[u.status] ?? "gray"}>
                        {t(`upload_status_${u.status}`)}
                      </Pill>
                      {u.document_type && (
                        <div className="mt-1 text-xs text-muted-foreground">
                          {t(`doc_type_${u.document_type}`)}
                        </div>
                      )}
                      {u.review_note && (
                        <div className="max-w-[200px] truncate text-xs text-muted-foreground" title={u.review_note}>
                          {u.review_note}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end gap-1.5 lg:flex-row lg:justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setPreview(u)}>
                          <Eye className="h-4 w-4" />
                          {t("preview")}
                        </Button>
                        {(u.status === "pending" ||
                          (u.status === "confirmed" && !u.ship_item_document_id)) && (
                          <Button variant="outline" size="sm" onClick={() => setConfirming(u)}>
                            <Check className="h-4 w-4" />
                            {t("confirm")}
                          </Button>
                        )}
                        {u.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setRejecting(u)}
                          >
                            <X className="h-4 w-4" />
                            {t("reject")}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={filters.page}
            pages={query.data?.pages ?? 1}
            total={query.data?.total ?? 0}
            onPage={(p) => update({ page: p })}
            disabled={query.isFetching}
          />
        </DataState>
      </Panel>

      <PreviewDialog upload={preview} onClose={() => setPreview(null)} />
      <Dialog open={!!confirming} onOpenChange={(o) => !o && setConfirming(null)}>
        <DialogContent>
          {confirming && (
            <ConfirmForm key={confirming.id} upload={confirming} onClose={() => setConfirming(null)} />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          {rejecting && (
            <RejectForm key={rejecting.id} upload={rejecting} onClose={() => setRejecting(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PreviewDialog({ upload, onClose }: { upload: TelegramUpload | null; onClose: () => void }) {
  const { t } = useTranslation("operations");
  return (
    <Dialog open={!!upload} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("preview_upload")}</DialogTitle>
          <DialogDescription>
            {upload
              ? `${t("ship_n", { id: upload.ship_id })} · ${t("item_n", { id: upload.ship_item_id })}`
              : null}
          </DialogDescription>
        </DialogHeader>
        {upload && <PreviewBody key={upload.id} upload={upload} />}
      </DialogContent>
    </Dialog>
  );
}

function PreviewBody({ upload }: { upload: TelegramUpload }) {
  const { t } = useTranslation("operations");
  const [state, setState] = useState<{
    url: string | null;
    type: string | null;
    error: unknown;
    loading: boolean;
  }>({ url: null, type: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    fetchTelegramUploadFile(upload.id)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setState({
          url: objectUrl,
          type: blob.type || upload.mime_type,
          error: null,
          loading: false,
        });
      })
      .catch((e) => {
        if (!cancelled) setState({ url: null, type: null, error: e, loading: false });
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [upload.id, upload.mime_type, attempt]);

  if (state.loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (state.error || !state.url) {
    return (
      <ErrorState
        error={state.error}
        onRetry={() => {
          setState({ url: null, type: null, error: null, loading: true });
          setAttempt((a) => a + 1);
        }}
      />
    );
  }
  const isPdf = state.type === "application/pdf";
  return (
    <div className="space-y-2">
      {isPdf ? (
        <iframe src={state.url} title={t("preview_upload")} className="h-[70vh] w-full rounded border" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={state.url}
          alt={upload.caption ?? t("preview_upload")}
          className="mx-auto max-h-[70vh] rounded border object-contain"
        />
      )}
      {upload.caption && <p className="text-sm italic text-muted-foreground">“{upload.caption}”</p>}
      <a href={state.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
        {t("open_in_new_tab")}
      </a>
    </div>
  );
}

const AUTO = ALL;

function ConfirmForm({ upload, onClose }: { upload: TelegramUpload; onClose: () => void }) {
  const { t } = useTranslation("operations");
  const [docType, setDocType] = useState<string>(upload.document_type ?? AUTO);
  const [containerInput, setContainerInput] = useState(
    upload.container_id ? String(upload.container_id) : "",
  );
  const [note, setNote] = useState("");
  const review = useReviewTelegramUpload();
  const containerId = parseOptionalInt(containerInput);
  const containerInvalid = containerInput.trim() !== "" && containerId === undefined;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("confirm_upload")}</DialogTitle>
        <DialogDescription>{t("confirm_upload_help")}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-3">
        <Field label={t("document_type_optional")}>
          <Select value={docType} onValueChange={setDocType}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={AUTO}>{t("doc_type_auto")}</SelectItem>
              {SHIP_ITEM_DOCUMENT_TYPES.map((d) => (
                <SelectItem key={d} value={d}>
                  {t(`doc_type_${d}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("container_id_optional")}>
          <Input
            inputMode="numeric"
            value={containerInput}
            onChange={(e) => setContainerInput(e.target.value)}
          />
          {containerInvalid && <span className="text-xs text-destructive">{t("err_integer")}</span>}
        </Field>
        <Field label={t("note_optional")}>
          <Textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={review.isPending}>
          {t("cancel")}
        </Button>
        <Button
          disabled={review.isPending || containerInvalid}
          onClick={() =>
            review.mutate(
              {
                id: upload.id,
                payload: {
                  status: "confirmed",
                  note: note.trim() || null,
                  document_type: docType === AUTO ? null : (docType as ShipItemDocumentType),
                  container_id: containerId ?? null,
                },
              },
              { onSuccess: onClose },
            )
          }
        >
          {review.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("confirm")}
        </Button>
      </DialogFooter>
    </>
  );
}

function RejectForm({ upload, onClose }: { upload: TelegramUpload; onClose: () => void }) {
  const { t } = useTranslation("operations");
  const [note, setNote] = useState("");
  const review = useReviewTelegramUpload();
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("reject_upload")}</DialogTitle>
        <DialogDescription>{t("reject_upload_help")}</DialogDescription>
      </DialogHeader>
      <Field label={t("reason")}>
        <Textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={review.isPending}>
          {t("cancel")}
        </Button>
        <Button
          variant="destructive"
          disabled={review.isPending}
          onClick={() =>
            review.mutate(
              { id: upload.id, payload: { status: "rejected", note: note.trim() || null } },
              { onSuccess: onClose },
            )
          }
        >
          {review.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("reject")}
        </Button>
      </DialogFooter>
    </>
  );
}
