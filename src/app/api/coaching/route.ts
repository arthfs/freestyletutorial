import { auth } from "@/auth";
import { NextResponse } from "next/server";

const MAX_REQUEST_BYTES = 128 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4_000;
const MAX_TOTAL_TEXT_LENGTH = 12_000;
const UPSTREAM_TIMEOUT_MS = 15_000;

type CoachingMessage = {
  role: "user" | "assistant";
  content: string;
};

class PayloadTooLargeError extends Error {}

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { error, timestamp: new Date().toISOString() },
    { status }
  );
}

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    throw new PayloadTooLargeError();
  }

  const reader = request.body?.getReader();
  if (!reader) {
    throw new SyntaxError("Request body is missing");
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_REQUEST_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // The request is already being rejected.
        }
        throw new PayloadTooLargeError();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return JSON.parse(new TextDecoder().decode(bytes));
}

function validateMessages(body: unknown):
  | { messages: CoachingMessage[] }
  | { error: "invalid" | "too-large" } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "invalid" };
  }

  const messages = (body as { messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return { error: "invalid" };
  }
  if (messages.length > MAX_MESSAGES) {
    return { error: "too-large" };
  }

  const validatedMessages: CoachingMessage[] = [];
  let totalTextLength = 0;

  for (const message of messages) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return { error: "invalid" };
    }

    const { role, content } = message as { role?: unknown; content?: unknown };
    if (
      (role !== "user" && role !== "assistant") ||
      typeof content !== "string"
    ) {
      return { error: "invalid" };
    }
    if (content.length > MAX_MESSAGE_LENGTH) {
      return { error: "too-large" };
    }

    totalTextLength += content.length;
    if (totalTextLength > MAX_TOTAL_TEXT_LENGTH) {
      return { error: "too-large" };
    }

    validatedMessages.push({ role, content });
  }

  return { messages: validatedMessages };
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

function logUpstreamFailure(error: unknown) {
  console.error("Coaching upstream request failed:", {
    name: error instanceof Error ? error.name : "UnknownError",
    message: error instanceof Error ? error.message : "Unknown error",
  });
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return errorResponse("Unauthorized.", 401);
    }

    if (!process.env.OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY not found in environment variables");
      return errorResponse("Unable to process coaching request.", 500);
    }

    let body: unknown;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) {
        return errorResponse("Request body is too large.", 413);
      }
      console.warn("Invalid coaching request body:", {
        name: error instanceof Error ? error.name : "UnknownError",
      });
      return errorResponse("Invalid request body.", 400);
    }

    const validation = validateMessages(body);
    if ("error" in validation) {
      if (validation.error === "too-large") {
        return errorResponse("Request messages are too large.", 413);
      }
      return errorResponse("Invalid request messages.", 400);
    }

    let response: Response;
    try {
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content:
                "You're a freestyle football coach. Respond with 3 bullet points max. Keep responses concise and actionable.",
            },
            ...validation.messages,
          ],
          temperature: 0.7,
          max_tokens: 150,
        }),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
    } catch (error) {
      logUpstreamFailure(error);
      if (isTimeoutError(error)) {
        return errorResponse("The coaching service timed out.", 504);
      }
      return errorResponse("Unable to get a coaching response.", 502);
    }

    if (response.status === 429) {
      console.error("OpenAI API throttled the coaching request:", {
        status: response.status,
      });
      return errorResponse("The coaching service is temporarily busy.", 429);
    }
    if (!response.ok) {
      console.error("OpenAI API request failed:", {
        status: response.status,
        statusText: response.statusText,
      });
      return errorResponse("Unable to get a coaching response.", 502);
    }

    let data: {
      choices?: Array<{ message?: { content?: unknown } }>;
      usage?: unknown;
    };
    try {
      data = await response.json();
    } catch (error) {
      logUpstreamFailure(error);
      if (isTimeoutError(error)) {
        return errorResponse("The coaching service timed out.", 504);
      }
      return errorResponse("Unable to get a coaching response.", 502);
    }

    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply) {
      console.error("OpenAI API returned an unexpected coaching response");
      return errorResponse("Unable to get a coaching response.", 502);
    }

    return NextResponse.json({
      reply: reply.trim(),
      usage: data.usage,
    });
  } catch (error) {
    console.error("Unexpected coaching route error:", error);
    return errorResponse("Unable to process coaching request.", 500);
  }
}
