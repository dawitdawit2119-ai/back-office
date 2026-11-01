"use client";

import { useState } from "react";
import { ExternalLink, FileQuestion, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { previewKind } from "../../lib/format";

/** Image inline (zoom / rotate), PDF in an <object> with iframe fallback, otherwise an open-in-new-tab link. */
export function DocumentPreview({
  url,
  ext,
  contentType,
  title,
}: {
  url: string | null | undefined;
  ext?: string | null;
  contentType?: string | null;
  title: string;
}) {
  const { t } = useTranslation("verification");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [imgError, setImgError] = useState(false);

  if (!url) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground">
        <FileQuestion className="h-8 w-8" aria-hidden />
        {t("preview_no_file")}
      </div>
    );
  }

  const kind = previewKind(url, ext, contentType);

  const openLink = (
    <Button asChild size="sm" variant="outline">
      <a href={url} target="_blank" rel="noopener noreferrer">
        <ExternalLink className="mr-1 h-4 w-4" />
        {t("preview_open_new_tab")}
      </a>
    </Button>
  );

  return (
    <div className="flex h-full min-h-[320px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2 border-b bg-white px-2 py-1.5 dark:bg-zinc-950">
        <span className="truncate text-xs text-muted-foreground">{title}</span>
        <div className="flex items-center gap-1">
          {kind === "image" && !imgError && (
            <>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label={t("preview_zoom_out")}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setZoom((z) => Math.min(4, z + 0.25))} aria-label={t("preview_zoom_in")}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label={t("preview_rotate")}>
                <RotateCw className="h-4 w-4" />
              </Button>
            </>
          )}
          {openLink}
        </div>
      </div>

      <div className="relative flex-1 overflow-auto">
        {kind === "image" && !imgError ? (
          <div className="flex min-h-full items-start justify-center p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- presigned S3 URL, not an optimisable asset */}
            <img
              src={url}
              alt={title}
              onError={() => setImgError(true)}
              style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transformOrigin: "top center" }}
              className="max-w-full transition-transform"
            />
          </div>
        ) : kind === "pdf" ? (
          <object data={url} type="application/pdf" className="h-full min-h-[70vh] w-full" aria-label={title}>
            <iframe src={url} title={title} className="h-full min-h-[70vh] w-full" />
          </object>
        ) : (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
            <FileQuestion className="h-8 w-8" aria-hidden />
            <p>{imgError ? t("preview_failed") : t("preview_unsupported")}</p>
            {openLink}
          </div>
        )}
      </div>
    </div>
  );
}
