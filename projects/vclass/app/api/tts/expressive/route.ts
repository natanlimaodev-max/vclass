import { NextResponse } from "next/server";
import { apiRoute, HttpError, readJson, requireText } from "@/lib/server/http";
import { stripReadings, type Alignment } from "@/lib/emotionTags";

const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";

export const maxDuration = 60;

/**
 * Speech that follows audio tags such as [happy], returned with the time of each
 * character so the avatar can change its face at the right moment.
 */
export const POST = apiRoute(async (req) => {
  const body = await readJson(req);
  const text = stripReadings(requireText(body.text, "text", 2000));
  const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new HttpError("ELEVENLABS_API_KEY is not configured", 500);

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      // Older models such as eleven_multilingual_v2 read the tags out loud.
      body: JSON.stringify({ text, model_id: "eleven_v4" }),
      signal: AbortSignal.timeout(60_000),
    }
  ).catch((err) => {
    console.error("ElevenLabs expressive TTS request failed:", err);
    throw new HttpError("Could not reach the speech service", 502);
  });

  if (!res.ok) {
    console.error("ElevenLabs expressive TTS error:", res.status);
    throw new HttpError(`Speech service error (${res.status})`, 502, res.status);
  }

  const data = (await res.json()) as { audio_base64: string; alignment: Alignment | null };
  return NextResponse.json({ audioBase64: data.audio_base64, alignment: data.alignment });
});
