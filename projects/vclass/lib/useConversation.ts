"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { ScenarioMeta } from "./scenarios";
import type { Message } from "./types";
import type { AvatarController } from "./AvatarController";
import { speakWithBrowser } from "./browserSpeech";
import { firstEmotion, stripAudioTags } from "./emotionTags";
import { fetchConversationSpeech, playExpressiveSpeech } from "./expressiveSpeech";
import { stripFurigana } from "./text";

export type ConversationStatus =
  | "idle" | "checking" | "loading" | "playing" | "recording" | "transcribing";

export interface GrammarCheck {
  ok: boolean;
  blocking?: boolean;
  explanation: string | null;
}

export interface GrammarFlagged {
  text: string;
  check: GrammarCheck;
  audioBase64?: string;
}

export interface ChatMessage extends Message {
  /** The assistant's line with its emotion tags, for the voice and the model; `content` is what is shown. */
  spoken?: string;
  audioUrl?: string;
  audioBase64?: string;
  explainContent?: string;
  grammarCheck?: GrammarCheck;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/** POST JSON and return the parsed body, throwing an Error with the server's message on failure. */
async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

export function useConversation(
  scenario: ScenarioMeta,
  controller: AvatarController | null = null
) {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ConversationStatus>("idle");
  const [pendingTranscript, setPendingTranscript] = useState("");
  const [grammarFlagged, setGrammarFlagged] = useState<GrammarFlagged | null>(null);
  const [error, setError] = useState<string | null>(null);

  const historyRef = useRef<ChatMessage[]>([]);
  useEffect(() => { historyRef.current = history; }, [history]);

  const controllerRef = useRef<AvatarController | null>(controller);
  useEffect(() => { controllerRef.current = controller; }, [controller]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const initiatedRef = useRef(false);
  const pendingUserAudioRef = useRef<string | null>(null);

  const playAudio = useCallback(async (text: string): Promise<{ url: string; base64: string } | null> => {
    setStatus("playing");
    try {
      const speech = await fetchConversationSpeech(text);
      const url = URL.createObjectURL(speech.audio);
      const base64 = await blobToBase64(speech.audio);

      const ctrl = controllerRef.current;
      if (ctrl) {
        await playExpressiveSpeech(speech, ctrl);
      } else {
        const audio = new Audio(url);
        await new Promise<void>((resolve) => {
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          audio.play().catch(() => resolve());
        });
      }
      return { url, base64 };
    } catch (err) {
      // Speech service unavailable (e.g. out of credits): use the browser's own voice.
      console.warn("Speech service failed, using the browser voice:", errorMessage(err));
      const ctrl = controllerRef.current;
      try {
        ctrl?.setEmotion(firstEmotion(text));
        await speakWithBrowser(
          stripFurigana(text), // drops every bracket, emotion tags included
          scenario.language,
          ctrl ? (v) => ctrl.setMouth(v) : undefined
        );
      } catch (fallbackErr) {
        setError(`${errorMessage(err)}. ${errorMessage(fallbackErr)}`);
      } finally {
        ctrl?.setEmotion("neutral");
      }
      return null;
    } finally {
      setStatus("idle");
    }
  }, [scenario.language]);

  const replayAudio = useCallback(async (text: string) => {
    await playAudio(text);
  }, [playAudio]);

  /**
   * Ask the LLM for the next assistant turn given the conversation so far,
   * then fetch the explanation and play the audio in parallel.
   */
  const assistantTurn = useCallback(async (messages: ChatMessage[]) => {
    setStatus("loading");
    setError(null);
    try {
      const { content: spoken } = await postJSON<{ content: string }>("/api/chat", {
        history: messages.map((m) => ({ role: m.role, content: m.spoken ?? m.content })),
        language: scenario.language,
        level: scenario.level,
        scenario: scenario.scenario,
      });
      const content = stripAudioTags(spoken);
      const reply: ChatMessage = { role: "assistant", content, spoken };
      setHistory([...messages, reply]);

      const explainPromise = postJSON<{ explanation: string }>("/api/explain", {
        sentence: stripFurigana(content),
        language: scenario.language,
      })
        .then((d) => d.explanation)
        .catch(() => null);

      const audioResult = await playAudio(spoken);
      const explainContent = await explainPromise;

      setHistory((prev) =>
        prev.map((m) =>
          m === reply
            ? {
                ...m,
                audioUrl: audioResult?.url ?? m.audioUrl,
                audioBase64: audioResult?.base64 ?? m.audioBase64,
                explainContent: explainContent ?? m.explainContent,
              }
            : m
        )
      );
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }, [scenario, playAudio]);

  // Core LLM submission — called after grammar is resolved
  const submitToLLM = useCallback(async (
    userText: string,
    grammarCheck: GrammarCheck,
    audioBase64?: string,
  ) => {
    setPendingTranscript("");
    const userMsg: ChatMessage = { role: "user", content: userText, audioBase64, grammarCheck };
    const messages = [...historyRef.current, userMsg];
    setHistory(messages);
    await assistantTurn(messages);
  }, [assistantTurn]);

  // Send message — grammar check first, then LLM or flag
  const sendMessage = useCallback(async (userText: string) => {
    if (!userText) return;

    // Consume pending user audio
    const audioBase64 = pendingUserAudioRef.current ?? undefined;
    pendingUserAudioRef.current = null;

    setStatus("checking");
    setError(null);
    let grammarCheck: GrammarCheck;
    try {
      grammarCheck = await postJSON<GrammarCheck>("/api/grammar", {
        sentence: userText,
        language: scenario.language,
        level: scenario.level,
      });
    } catch {
      // If the check itself fails, don't block the conversation.
      grammarCheck = { ok: true, explanation: null };
    }

    if (grammarCheck.ok || !grammarCheck.blocking) {
      await submitToLLM(userText, grammarCheck, audioBase64);
    } else {
      setGrammarFlagged({ text: userText, check: grammarCheck, audioBase64 });
      setStatus("idle");
    }
  }, [scenario, submitToLLM]);

  // Envia a frase original sem repetir a análise.
  const sendFlagged = useCallback(async () => {
    if (!grammarFlagged) return;
    const { text, check, audioBase64 } = grammarFlagged;
    setGrammarFlagged(null);
    await submitToLLM(text, check, audioBase64);
  }, [grammarFlagged, submitToLLM]);

  // First bot turn — the assistant opens the conversation
  const start = useCallback(() => {
    if (initiatedRef.current) return;
    initiatedRef.current = true;
    setHistory([]);
    assistantTurn([]);
  }, [assistantTurn]);

  /** Retry after an error: re-run the last turn that didn't get an answer. */
  const retry = useCallback(async () => {
    const current = historyRef.current;
    const last = current[current.length - 1];
    if (!last || last.role === "user") {
      await assistantTurn(current);
    } else {
      setError(null);
    }
  }, [assistantTurn]);

  const startRecording = useCallback(async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was denied or is unavailable");
      return;
    }
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      setStatus("transcribing");
      try {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        blobToBase64(blob).then((b64) => { pendingUserAudioRef.current = b64; }).catch(() => {});
        const form = new FormData();
        form.append("file", blob, "recording.webm");
        form.append("language", scenario.language);
        const res = await fetch("/api/stt", { method: "POST", body: form });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Transcription failed");
        const transcript = (data.transcript as string | undefined)?.trim();
        if (transcript) {
          setGrammarFlagged(null); // clear old flag — new attempt incoming
          setPendingTranscript(transcript);
        }
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setStatus("idle");
      }
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    setStatus("recording");
  }, [scenario.language]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
  }, []);

  const clearGrammarFlagged = useCallback(() => setGrammarFlagged(null), []);
  const dismissError = useCallback(() => setError(null), []);

  return {
    history, status, pendingTranscript, grammarFlagged, error,
    start, sendMessage, sendFlagged, clearGrammarFlagged, retry, replayAudio, dismissError,
    startRecording, stopRecording, setPendingTranscript,
  };
}
