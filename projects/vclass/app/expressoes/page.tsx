"use client";

import { useEffect, useRef, useState } from "react";
import AvatarCanvas, { AvatarCanvasHandle } from "@/components/AvatarCanvas";
import type { AvatarController } from "@/lib/AvatarController";
import { EMOTIONS, type Emotion } from "@/lib/emotions";
import { stripAudioTags } from "@/lib/emotionTags";
import { fetchExpressiveSpeech, playExpressiveSpeech, type ExpressiveSpeech } from "@/lib/expressiveSpeech";

// Página de amostra, separada da conversa: serve para avaliar o rosto do boneco.

const LABELS: Record<Emotion, { icon: string; name: string; tag: string }> = {
  neutral: { icon: "😐", name: "Neutra", tag: "[neutral]" },
  happy: { icon: "😄", name: "Alegria", tag: "[happy]" },
  angry: { icon: "😠", name: "Raiva", tag: "[angry]" },
  sad: { icon: "😢", name: "Tristeza", tag: "[sad]" },
  surprised: { icon: "😲", name: "Surpresa", tag: "[surprised]" },
  relaxed: { icon: "😌", name: "Calma", tag: "[calm]" },
};

const LINES: { icon: string; title: string; text: string }[] = [
  { icon: "😄", title: "Alegria", text: "[happy] You got the job? That is amazing news! I am so proud of you!" },
  { icon: "😠", title: "Raiva", text: "[angry] You are late again! I have been waiting here for two hours!" },
  { icon: "😢", title: "Tristeza", text: "[sad] My best friend moved away yesterday. I really miss her already." },
  { icon: "😲", title: "Surpresa", text: "[surprised] Wait, what? You ate the whole pizza by yourself?" },
  {
    icon: "🎭",
    title: "Tudo junto",
    text: "[surprised] Oh! Is this gift for me? [happy] Thank you, I love it! [sad] But it is broken... [angry] Who did this to my present?",
  },
];

export default function ExpressionsSample() {
  const avatarRef = useRef<AvatarCanvasHandle>(null);
  const [controller, setController] = useState<AvatarController | null>(null);
  const [emotion, setEmotion] = useState<Emotion>("neutral");
  const [text, setText] = useState(LINES[4].text);
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [error, setError] = useState<string | null>(null);
  // Ouvir de novo a mesma fala não gasta créditos outra vez.
  const cache = useRef(new Map<string, ExpressiveSpeech>());

  useEffect(() => {
    const interval = setInterval(() => {
      const ctrl = avatarRef.current?.controller ?? null;
      if (ctrl) { setController(ctrl); clearInterval(interval); }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const busy = status !== "idle" || !controller;

  const showFace = (next: Emotion) => {
    controller?.setEmotion(next);
    setEmotion(next);
  };

  const speak = async (line: string) => {
    if (busy || !controller || !line.trim()) return;
    setText(line);
    setError(null);
    setStatus("loading");
    try {
      let speech = cache.current.get(line);
      if (!speech) {
        speech = await fetchExpressiveSpeech(line);
        cache.current.set(line, speech);
      }
      setStatus("playing");
      await playExpressiveSpeech(speech, controller, setEmotion);
    } catch (err) {
      console.error("Expressive speech failed:", err);
      setError("Não consegui gerar a voz agora. Os botões de rosto continuam funcionando.");
    } finally {
      setStatus("idle");
    }
  };

  const button =
    "rounded-xl border border-zinc-800 bg-zinc-900 text-sm transition-colors enabled:hover:border-violet-500 disabled:opacity-50";

  return (
    <main className="flex flex-col md:flex-row h-screen bg-zinc-950 text-white overflow-hidden">
      <div className="h-1/2 md:h-auto md:flex-1 relative min-w-0 overflow-hidden">
        <AvatarCanvas ref={avatarRef} />
        <p className="absolute top-4 left-4 rounded-full bg-zinc-900/80 px-4 py-2 text-sm" aria-live="polite">
          {controller ? `${LABELS[emotion].icon} ${LABELS[emotion].name}` : "Carregando o boneco..."}
        </p>
      </div>

      <aside className="flex-1 md:flex-none md:w-96 overflow-y-auto border-t md:border-t-0 md:border-l border-zinc-800 p-6 space-y-6">
        <header>
          <h1 className="text-lg font-medium">Expressões do boneco</h1>
          <p className="text-sm text-zinc-400">Amostra: o rosto muda junto com a emoção da voz.</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-sm text-zinc-400">Só o rosto</h2>
          <div className="grid grid-cols-3 gap-2">
            {EMOTIONS.map((e) => (
              <button
                key={e}
                disabled={busy}
                aria-pressed={emotion === e}
                onClick={() => showFace(e)}
                className={`${button} py-3 aria-pressed:border-violet-500 aria-pressed:bg-violet-950`}
              >
                <span className="block text-xl">{LABELS[e].icon}</span>
                {LABELS[e].name}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm text-zinc-400">Com voz</h2>
          {LINES.map((line) => (
            <button
              key={line.title}
              disabled={busy}
              onClick={() => speak(line.text)}
              className={`${button} w-full px-4 py-3 text-left`}
            >
              <span className="font-medium">{line.icon} {line.title}</span>
              <span className="block text-xs text-zinc-400">{stripAudioTags(line.text)}</span>
            </button>
          ))}
        </section>

        <section className="space-y-2">
          <label htmlFor="fala" className="text-sm text-zinc-400">Sua própria fala, em inglês</label>
          <textarea
            id="fala"
            value={text}
            maxLength={500}
            rows={4}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-sm outline-none focus:border-violet-500"
          />
          <div className="flex flex-wrap gap-2">
            {EMOTIONS.map((e) => (
              <button
                key={e}
                title={`Colocar ${LABELS[e].name.toLowerCase()} no fim do texto`}
                onClick={() => setText((t) => `${t.trimEnd()} ${LABELS[e].tag} `.trimStart())}
                className={`${button} px-2 py-1 text-xs`}
              >
                {LABELS[e].icon} {LABELS[e].tag}
              </button>
            ))}
          </div>
          <button
            disabled={busy || !text.trim()}
            onClick={() => speak(text)}
            className="w-full rounded-xl bg-violet-600 py-3 text-sm font-medium transition-colors enabled:hover:bg-violet-500 disabled:opacity-50"
          >
            {status === "loading" ? "Gerando a voz..." : status === "playing" ? "Falando..." : "▶ Falar"}
          </button>
          {error && <p role="alert" className="text-sm text-amber-400">{error}</p>}
        </section>
      </aside>
    </main>
  );
}
