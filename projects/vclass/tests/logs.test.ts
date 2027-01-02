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
const request = (sentence = "private-sentence", language = "japanese") => new NextRequest("http://localhost/api/grammar?private=query", {
  method: "POST",
  headers: { authorization: "private-header", "x-real-ip": "192.0.2.100" },
  body: JSON.stringify({ sentence, language, level: language === "english" ? "A2" : "N5" }),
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
  const content = JSON.stringify({ ok: false, blocking: true, correction: "private-fix", explanation: "private-explanation" });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }))
    .mockResolvedValueOnce(Response.json({}));
  const response = await POST(request());
  expect(await response.json()).toEqual({ ok: false, blocking: true, checked: true, explanation: "private-explanation" });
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

it("avisa sem bloquear nem registrar a frase ou a correção", async () => {
  const content = JSON.stringify({ ok: false, blocking: false, correction: "She has a car", explanation: "private-tip" });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }))
    .mockResolvedValueOnce(Response.json({}));
  const response = await POST(request("She have a car", "english"));
  expect(await response.json()).toEqual({ ok: false, blocking: false, checked: true, explanation: "private-tip" });
  await pending.mock.calls[0][0]();
  const body = send.mock.calls[1][1].body;
  expect(body).toContain('"stringValue":"warning"');
  expect(body).not.toMatch(/private|She ha/);
});

it.each([
  ["english", "we met at the cafe", "We met at the café."],
  ["english", "I like cafe\u0301", "I like cafe"],
  ["japanese", "Tokyo ni ikimasu", "Tōkyō ni ikimasu"],
])("ignora correção só de acentuação em %s mesmo se o modelo pedir bloqueio", async (language, sentence, correction) => {
  const content = JSON.stringify({ ok: false, blocking: true, correction, explanation: "accent" });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }));
  const response = await POST(request(sentence, language));
  expect(await response.json()).toEqual({ ok: true, checked: true, explanation: null });
});

it("preserva a diferença entre kana e só bloqueia por indicação explícita", async () => {
  const content = JSON.stringify({ ok: false, correction: "私が", explanation: "Partícula" });
  send.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }));
  const response = await POST(request("私か"));
  expect(await response.json()).toMatchObject({ ok: false, blocking: false });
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
