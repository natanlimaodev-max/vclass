import { NextResponse } from "next/server";
import { apiRoute, readJson, requireText } from "@/lib/server/http";
import { chatCompletion } from "@/lib/server/openrouter";
import { assertLanguage, knownLevel, renderPrompt } from "@/lib/server/shared";

/** Pull the first {...} block out of a reply, tolerating ```json fences or extra prose. */
function extractJson(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

// Compare só a grafia. Remover todas as marcas Unicode também apagaria o dakuten de が.
function comparableText(text: string) {
  return text.normalize("NFD").toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .replace(/\p{P}/gu, "")
    .replace(/\s+/g, " ").trim();
}

// Upstream calls time out at 60s; let the function live that long on serverless hosts.
export const maxDuration = 60;

export const POST = apiRoute(async (req, log) => {
  const body = await readJson(req);
  const sentence = requireText(body.sentence, "sentence", 2000);
  const language = assertLanguage(body.language);

  const level = knownLevel(language, body.level);

  const prompt = renderPrompt(language, "grammar", sentence, level);
  if (!prompt) {
    log.grammar = { language, level, result: "no_prompt" };
    return NextResponse.json({ ok: true, explanation: null, checked: false });
  }

  // Low temperature: the same sentence should get the same verdict every time.
  const raw = await chatCompletion([{ role: "user", content: prompt }], { temperature: 0 });
  const parsed = extractJson(raw);
  const correction = typeof parsed?.correction === "string" ? parsed.correction.trim() : "";
  const explanation = typeof parsed?.explanation === "string" ? parsed.explanation.trim() : "";
  if (typeof parsed?.ok !== "boolean" || (!parsed.ok && (!correction || !explanation))) {
    // Fail open so the conversation is never blocked, but tell the client the check didn't run.
    log.grammar = { language, level, result: "invalid_response" };
    console.warn("Grammar check returned an invalid verdict");
    return NextResponse.json({ ok: true, explanation: null, checked: false });
  }
  if (parsed.ok || comparableText(sentence) === comparableText(correction)) {
    log.grammar = { language, level, result: "accepted" };
    return NextResponse.json({ ok: true, explanation: null, checked: true });
  }

  const blocking = parsed.blocking === true;
  log.grammar = { language, level, result: blocking ? "rejected" : "warning" };
  return NextResponse.json({
    ok: false,
    blocking,
    explanation,
    checked: true,
  });
});
