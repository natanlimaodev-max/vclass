import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/grammar/route";

const pending = vi.hoisted(() => vi.fn());
vi.mock("next/server", async (original) => ({
  ...await original<typeof import("next/server")>(),
  after: pending,
}));

const endpoint = "http://collector:4318/v1/logs";
const send = vi.fn();
const request = () => new NextRequest("http://localhost/api/grammar?private=query", {
  method: "POST",
  headers: { authorization: "private-header", "x-real-ip": "192.0.2.100" },
  body: JSON.stringify({ sentence: "private-sentence", language: "japanese", level: "N5" }),
});

beforeEach(() => {
  vi.stubEnv("OPENROUTER_API_KEY", "private-token");
  vi.stubEnv("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", endpoint);
  vi.stubGlobal("fetch", send);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it("registra uma rejeição gramatical depois da resposta sem expor a conversa", async () => {
  const content = JSON.stringify({ ok: false, explanation: "private-explanation" });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }))
    .mockResolvedValueOnce(Response.json({}));
  const response = await POST(request());
  expect(await response.json()).toEqual({ ok: false, checked: true, explanation: "private-explanation" });
  expect(send).toHaveBeenCalledTimes(1);
  await pending.mock.calls[0][0]();
  const [url, options] = send.mock.calls[1];
  expect(url).toBe(endpoint);
  expect(options.body).not.toMatch(/private|192\.0\.2\.100/);
  const [logs] = JSON.parse(options.body).resourceLogs;
  expect(logs.resource.attributes).toContainEqual({ key: "service.name", value: { stringValue: "vclass" } });
  const [record] = logs.scopeLogs[0].logRecords;
  expect(record.severityText).toBe("INFO");
  expect(record.attributes).toContainEqual({ key: "grammar.result", value: { stringValue: "rejected" } });
});

it("separa a falha do provedor do status devolvido pela API", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  send.mockResolvedValueOnce(new Response("private-details", { status: 503 }))
    .mockResolvedValueOnce(Response.json({}));
  expect((await POST(request())).status).toBe(502);
  await pending.mock.calls[0][0]();
  const { body } = send.mock.calls[1][1];
  expect(body).not.toContain("private");
  const [record] = JSON.parse(body).resourceLogs[0].scopeLogs[0].logRecords;
  expect(record.severityText).toBe("ERROR");
  expect(record.body.stringValue).toBe("/api/grammar 502 upstream");
  expect(record.attributes).toContainEqual({ key: "upstream.status_code", value: { intValue: "503" } });
});

it("preserva a resposta quando o coletor está fora do ar", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("OPENROUTER_API_KEY", "");
  send.mockRejectedValueOnce(new Error("offline"));
  const response = await POST(request());
  await expect(pending.mock.calls[0][0]()).resolves.toBeUndefined();
  expect(response.status).toBe(500);
});

it("não agenda envio sem um endereço configurado", async () => {
  vi.stubEnv("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", "");
  vi.stubEnv("OPENROUTER_API_KEY", "");
  await POST(request());
  expect(pending).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});
