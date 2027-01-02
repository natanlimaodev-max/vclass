"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/useConversation";
import { renderFurigana } from "@/lib/furigana";
import { stripFurigana } from "@/lib/text";
import ExplainModal from "./ExplainModal";

interface Props {
  history: ChatMessage[];
  language: string;
  onReplay: (text: string) => void;
}

export default function ChatPanel({ history, language, onReplay }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [explaining, setExplaining] = useState<{ sentence: string; content?: string } | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.length]);

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {history.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div className="flex flex-col gap-1 max-w-[80%]">
              <div
                className={`px-4 py-2 rounded-2xl text-sm chat-bubble ${
                  msg.role === "user"
                    ? "bg-violet-600 text-white rounded-br-sm"
                    : "bg-zinc-800 text-zinc-100 rounded-bl-sm"
                }`}
              >
                {msg.role === "assistant" ? renderFurigana(msg.content) : msg.content}
              </div>
              {msg.role === "user" && msg.grammarCheck?.ok === false && (
                <div className="flex flex-wrap justify-end gap-2 px-1 text-xs text-amber-400">
                  <span role="status">{msg.grammarCheck.blocking ? "Grammar issue" : "Grammar tip"}</span>
                  {msg.grammarCheck.explanation && (
                    <button
                      className="underline hover:text-amber-200"
                      onClick={() => setExplaining({
                        sentence: msg.content,
                        content: msg.grammarCheck?.explanation ?? undefined,
                      })}
                    >
                      see correction
                    </button>
                  )}
                </div>
              )}
              {msg.role === "assistant" && (
                <div className="flex gap-3 px-1">
                  <button
                    onClick={() => onReplay(msg.spoken ?? msg.content)}
                    className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    ▶ replay
                  </button>
                  <button
                    onClick={() => setExplaining({
                      sentence: stripFurigana(msg.content),
                      content: msg.explainContent ?? undefined,
                    })}
                    className="text-xs text-zinc-500 hover:text-violet-400 transition-colors"
                  >
                    ? explain
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {explaining && (
        <ExplainModal
          sentence={explaining.sentence}
          content={explaining.content}
          language={language}
          onClose={() => setExplaining(null)}
        />
      )}
    </>
  );
}
