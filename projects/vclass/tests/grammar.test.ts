import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import ChatPanel from "@/components/ChatPanel";
import { useConversation } from "@/lib/useConversation";

const scenario = { language: "english", level: "A2", type: "free", scenario: "test", label: "Test" };
const sentence = "She have a car";
const tip = { ok: false, blocking: false, explanation: "Use has." };

afterEach(() => vi.unstubAllGlobals());

it.each([false, true])("só interrompe o envio se a revisão for necessária (blocking=%s)", async (blocking) => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ ...tip, blocking }))
    .mockResolvedValueOnce(Response.json({ error: "Fim do teste" }, { status: 503 }));
  vi.stubGlobal("fetch", fetch);

  let send!: ReturnType<typeof useConversation>["sendMessage"];
  function Conversation() {
    send = useConversation(scenario).sendMessage;
    return null;
  }
  renderToStaticMarkup(createElement(Conversation));
  await send(sentence);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(
    blocking ? ["/api/grammar"] : ["/api/grammar", "/api/chat"]
  );
  if (!blocking) {
    expect(JSON.parse(fetch.mock.calls[1][1].body).history).toEqual([{ role: "user", content: sentence }]);
  }
});

it("mantém o aviso na mensagem original mesmo depois da resposta", () => {
  const html = renderToStaticMarkup(createElement(ChatPanel, {
    language: "english",
    onReplay: vi.fn(),
    history: [
      { role: "user", content: sentence, grammarCheck: tip },
      { role: "assistant", content: "What color is it?" },
      { role: "user", content: "Blue", grammarCheck: { ok: true, explanation: null } },
    ],
  }));
  expect(html).toMatch(/She have a car.*Grammar tip.*see correction.*What color is it/);
  expect(html.match(/Grammar tip/g)).toHaveLength(1);
});
