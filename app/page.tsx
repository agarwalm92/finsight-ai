"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai/ui";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Home() {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status, error, stop } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
    }),
  });

  const isBusy = status === "submitted" || status === "streaming";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();

    if (!text || isBusy) return;

    sendMessage({ text });

    setInput("");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-5 py-8">
        <header className="border-b border-slate-800 pb-6">
          <h1 className="text-3xl font-bold">FinSight AI</h1>

          <p className="mt-2 text-sm text-slate-400">
            Enterprise Regulatory Intelligence Copilot
          </p>

          <div className="mt-4 inline-flex rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
            AI engine connected through secure backend
          </div>
        </header>

        <section className="flex-1 space-y-5 py-8">
          {messages.length === 0 && (
            <div className="py-20 text-center">
              <h2 className="text-xl font-semibold">Welcome to FinSight AI</h2>

              <p className="mt-3 text-slate-400">
                Ask your first question to test the AI engine.
              </p>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`rounded-xl p-4 ${
                message.role === "user"
                  ? "ml-10 bg-blue-600/20"
                  : "mr-10 bg-slate-800"
              }`}
            >
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {message.role === "user" ? "You" : "FinSight AI"}
              </p>

              <div className="text-sm leading-7">
                {message.parts.map((part, index) =>
                  part.type === "text" ? (
                    <ReactMarkdown
                      key={index}
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => (
                          <h1 className="mb-3 mt-5 text-2xl font-bold">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="mb-3 mt-5 text-xl font-semibold">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="mb-2 mt-4 text-lg font-semibold">
                            {children}
                          </h3>
                        ),
                        p: ({ children }) => <p className="mb-3">{children}</p>,
                        strong: ({ children }) => (
                          <strong className="font-semibold text-white">
                            {children}
                          </strong>
                        ),
                        ul: ({ children }) => (
                          <ul className="mb-4 ml-5 list-disc space-y-2">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="mb-4 ml-5 list-decimal space-y-2">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="pl-1">{children}</li>
                        ),
                        code: ({ children }) => (
                          <code className="rounded bg-slate-700 px-1.5 py-0.5 text-blue-300">
                            {children}
                          </code>
                        ),
                        blockquote: ({ children }) => (
                          <blockquote className="my-3 border-l-2 border-blue-400 pl-4 text-slate-300">
                            {children}
                          </blockquote>
                        ),
                      }}
                    >
                      {part.text}
                    </ReactMarkdown>
                  ) : null,
                )}
              </div>
            </div>
          ))}

          {status === "submitted" && (
            <p className="text-sm text-slate-400">Connecting to Gemini...</p>
          )}

          {status === "streaming" && (
            <p className="text-sm text-emerald-400">Generating response...</p>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              Unable to complete your request. Please try again.
            </div>
          )}
        </section>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-800 pt-5"
        >
          <div className="flex gap-3">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask FinSight AI a question..."
              rows={2}
              maxLength={6000}
              disabled={isBusy}
              className="flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm outline-none focus:border-blue-500"
            />

            {isBusy ? (
              <button
                type="button"
                onClick={stop}
                className="rounded-xl bg-red-600 px-5 text-sm font-medium"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="rounded-xl bg-blue-600 px-5 text-sm font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Send
              </button>
            )}
          </div>

          <p className="mt-3 text-center text-xs text-slate-500">
            AI-generated responses may contain errors. Verify important
            information independently.
          </p>
        </form>
      </div>
    </main>
  );
}
