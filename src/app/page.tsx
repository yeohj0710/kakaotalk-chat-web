"use client";

import { FormEvent, useMemo, useState } from "react";

type ChatRole = "user" | "bot";

type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setError("");
    setLoading(true);
    setInput("");

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: "user",
      text,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    // Keep history as prior turns only; current user text is sent via `message`.
    const history = messages.slice(-24).map((item) => ({ role: item.role, text: item.text }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const botMsg: ChatMessage = {
        id: `${Date.now()}-b`,
        role: "bot",
        text: data.reply || "...",
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      setMessages((prev) => prev.filter((item) => item.id !== userMsg.id));
      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
      <header className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h1 className="text-lg font-semibold text-zinc-900">KakaoTalk Local Chat</h1>
        <p className="mt-1 text-sm text-zinc-600">
          This UI calls your local model API through the server route.
        </p>
      </header>

      <section className="flex-1 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        {messages.length === 0 ? (
          <p className="text-sm text-zinc-500">Start chatting.</p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === "user"
                    ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-zinc-900 px-4 py-2 text-sm text-white"
                    : "mr-auto max-w-[85%] rounded-2xl rounded-bl-md bg-zinc-100 px-4 py-2 text-sm text-zinc-900"
                }
              >
                {msg.text}
              </div>
            ))}
            {loading ? (
              <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-md bg-zinc-100 px-4 py-2 text-sm text-zinc-500">
                thinking...
              </div>
            ) : null}
          </div>
        )}
      </section>

      {error ? (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm outline-none ring-zinc-400 focus:ring-2"
          maxLength={1000}
        />
        <button
          type="submit"
          disabled={!canSend}
          className="rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-zinc-400"
        >
          Send
        </button>
        <button
          type="button"
          onClick={() => setMessages([])}
          className="rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-700"
        >
          Reset
        </button>
      </form>
    </main>
  );
}
