import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatRole = "user" | "bot";

type ChatTurn = {
  role: ChatRole;
  text: string;
};

type ChatRequest = {
  message: string;
  history?: ChatTurn[];
};

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(req: Request) {
  const modelApiUrl = process.env.MODEL_API_URL?.trim() ?? "";
  const modelApiPassword = process.env.MODEL_API_PASSWORD?.trim() ?? "";

  if (!modelApiUrl || !modelApiPassword) {
    return NextResponse.json(
      { error: "Server misconfigured: MODEL_API_URL / MODEL_API_PASSWORD missing." },
      { status: 500 }
    );
  }

  let body: ChatRequest;
  try {
    body = (await req.json()) as ChatRequest;
  } catch {
    return badRequest("Invalid JSON.");
  }

  const message = (body.message ?? "").trim();
  if (!message) {
    return badRequest("message is required.");
  }
  if (message.length > 1000) {
    return badRequest("message is too long.");
  }

  const history = Array.isArray(body.history)
    ? body.history
        .filter((item) => item && (item.role === "user" || item.role === "bot"))
        .map((item) => ({ role: item.role, text: String(item.text ?? "").slice(0, 1000) }))
        .filter((item) => item.text.trim().length > 0)
    : [];

  let upstream;
  try {
    upstream = await fetch(modelApiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-chatbot-password": modelApiPassword,
      },
      body: JSON.stringify({ message, history }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach model API. Check tunnel/local server status." },
      { status: 502 }
    );
  }

  let payload: unknown = null;
  try {
    payload = await upstream.json();
  } catch {
    payload = null;
  }

  const parsed = (payload && typeof payload === "object" ? payload : null) as
    | { reply?: unknown; detail?: unknown; error?: unknown }
    | null;

  if (!upstream.ok) {
    const detail = parsed?.detail ?? parsed?.error ?? `Upstream error ${upstream.status}`;
    return NextResponse.json({ error: String(detail) }, { status: upstream.status });
  }

  const reply = typeof parsed?.reply === "string" ? parsed.reply : "";
  if (!reply) {
    return NextResponse.json({ error: "Model API returned empty reply." }, { status: 502 });
  }

  return NextResponse.json({ reply });
}
