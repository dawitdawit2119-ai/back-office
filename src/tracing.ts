"use client";

import { WebTracerProvider } from "@opentelemetry/sdk-trace-web";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { getWebAutoInstrumentations } from "@opentelemetry/auto-instrumentations-web";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { W3CTraceContextPropagator } from "@opentelemetry/core";

function initTracing() {
  if (typeof window === "undefined") return;

  const otelTracesEndpoint =
    process.env.NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
  if (!otelTracesEndpoint) return;

  const propagateTraceHeaderCorsUrls = [
    /.*api-lb-dev.*/,
    /.*api-lb-prod.*/,
    /.*wetruck\.ai.*/,
  ];

  const resource = resourceFromAttributes({
    "service.name":
      process.env.NEXT_PUBLIC_OTEL_SERVICE_NAME ?? "back-office-frontend",
  });

  const provider = new WebTracerProvider({
    resource,
    spanProcessors: [
      new BatchSpanProcessor(
        new OTLPTraceExporter({
          url: otelTracesEndpoint,
        }),
      ),
    ],
  });

  provider.register({
    propagator: new W3CTraceContextPropagator(),
  });

  registerInstrumentations({
    instrumentations: [
      getWebAutoInstrumentations({
        "@opentelemetry/instrumentation-fetch": {
          propagateTraceHeaderCorsUrls,
        },
        "@opentelemetry/instrumentation-xml-http-request": {
          propagateTraceHeaderCorsUrls,
        },
      }),
    ],
  });
}

initTracing();
