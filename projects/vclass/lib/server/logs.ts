import { after } from "next/server";

export interface ApiLog {
  grammar?: {
    language: string;
    level?: string;
    result: "accepted" | "warning" | "rejected" | "no_prompt" | "invalid_response";
  };
  error?: "validation" | "rate_limit" | "configuration" | "upstream" | "internal";
  upstreamStatus?: number;
}

/** Só envia atributos conhecidos. Mensagens de erro e corpos podem conter conversas. */
export function logRequest(path: string, status: number, duration: number, log: ApiLog) {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT;
  if (!endpoint) return;

  const route = /^\/api\/(chat|explain|grammar|stt|tts)$/.test(path) ? path : "unknown";
  const skipped = log.grammar?.result === "invalid_response" || log.grammar?.result === "no_prompt";
  const severity = status >= 500 ? "ERROR" : status >= 400 || skipped ? "WARN" : "INFO";
  const timeUnixNano = `${Date.now()}000000`;

  after(async () => {
    const attributes = [
      { key: "http.route", value: { stringValue: route } },
      { key: "http.response.status_code", value: { intValue: String(status) } },
      { key: "duration_ms", value: { intValue: String(duration) } },
    ];
    if (log.error) attributes.push({ key: "error.type", value: { stringValue: log.error } });
    if (log.upstreamStatus) {
      attributes.push({ key: "upstream.status_code", value: { intValue: String(log.upstreamStatus) } });
    }
    if (log.grammar) {
      const { language, level, result } = log.grammar;
      attributes.push({ key: "grammar.result", value: { stringValue: result } });
      attributes.push({ key: "grammar.language", value: { stringValue: language } });
      if (level) attributes.push({ key: "grammar.level", value: { stringValue: level } });
    }
    const record = {
      timeUnixNano,
      severityText: severity,
      severityNumber: { ERROR: 17, WARN: 13, INFO: 9 }[severity],
      body: { stringValue: [route, status, log.error ?? log.grammar?.result].filter(Boolean).join(" ") },
      attributes,
    };
    const resourceLogs = [{
      resource: { attributes: [{ key: "service.name", value: { stringValue: "vclass" } }] },
      scopeLogs: [{ scope: { name: "vclass.api" }, logRecords: [record] }],
    }];
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceLogs }),
        redirect: "error",
        signal: AbortSignal.timeout(2000),
      });
      if (!res.ok) console.warn("SigNoz recusou o registro", res.status);
    } catch {
      console.warn("Falha ao enviar registro ao SigNoz");
    }
  });
}
