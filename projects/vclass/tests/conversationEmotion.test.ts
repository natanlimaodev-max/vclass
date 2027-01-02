import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import type { AvatarController } from "@/lib/AvatarController";
import { fetchConversationSpeech } from "@/lib/expressiveSpeech";
import { buildSystemPrompt } from "@/lib/server/shared";
import { useConversation } from "@/lib/useConversation";

vi.mock("@/lib/lipSync", () => ({
  playWithLipSync: async (_audio: Blob, _onMouth: unknown, onTime: (t: number) => void) => {
    [0, 1, 2].forEach(onTime);
  },
}));

const scenario = { language: "english", level: "A2", type: "free", scenario: "test", label: "Test" };
const spoken = "[surprised] Oh! [happy] Thanks!";

afterEach(() => vi.unstubAllGlobals());

it("muda o rosto durante a resposta e não manda as marcas para a explicação", async () => {
  const characters = Array.from(spoken);
  const fetch = vi.fn(async (url: string, init: { body: string }) => {
    void init;
    if (url === "/api/chat") return Response.json({ content: spoken });
    if (url === "/api/tts/expressive") {
      return Response.json({
        audioBase64: btoa("audio"),
        alignment: { characters, character_start_times_seconds: characters.map((_, i) => i / 16) },
      });
    }
    return Response.json({ ok: true, explanation: null });
  });
  vi.stubGlobal("fetch", fetch);
  const setEmotion = vi.fn();
  const controller = { setEmotion, setMouth: vi.fn() } as unknown as AvatarController;

  let send!: ReturnType<typeof useConversation>["sendMessage"];
  function Conversation() {
    send = useConversation(scenario, controller).sendMessage;
    return null;
  }
  renderToStaticMarkup(createElement(Conversation));
  await send("It is a gift");

  expect(setEmotion.mock.calls.map(([e]) => e)).toEqual(["surprised", "happy", "neutral"]);
  const body = (path: string) => JSON.parse(fetch.mock.calls.find(([url]) => url === path)![1].body);
  expect(body("/api/tts/expressive").text).toBe(spoken);
  expect(body("/api/explain").sentence).toBe("Oh! Thanks!");
});

it("usa a voz simples, com o primeiro rosto, se a expressiva falhar", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ error: "Fora do ar" }, { status: 502 }))
    .mockResolvedValueOnce(new Response("audio")));
  expect((await fetchConversationSpeech(spoken)).cues).toEqual([{ time: 0, emotion: "surprised" }]);
});

it.each([["english", "A2"], ["japanese", "N5"]])("pede as emoções ao modelo em %s", (language, level) => {
  expect(buildSystemPrompt({ language, level, scenario: "haircut" })).toContain("[surprised]");
});
