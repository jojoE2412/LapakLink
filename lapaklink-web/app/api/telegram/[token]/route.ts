import { timingSafeEqual } from "node:crypto";
import { processTelegramUpdate } from "lapaklink-bot/src/vercel-runtime.js";
import { enrichProfileTextWithStatus } from "@/lib/ai-profile-service";

export const maxDuration = 60;

const processTelegramUpdateWithEnricher = processTelegramUpdate as (
  update: unknown,
  enricher: typeof enrichProfileTextWithStatus,
) => Promise<void>;

function secretMatches(actual: string | null, expected: string | undefined) {
  if (!actual || !expected) return false;
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function POST(request: Request, context: RouteContext<"/api/telegram/[token]">) {
  const { token } = await context.params;
  if (!process.env.TELEGRAM_WEBHOOK_PATH || token !== process.env.TELEGRAM_WEBHOOK_PATH) {
    return Response.json({ ok: false }, { status: 404 });
  }
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return Response.json({ ok: false }, { status: 403 });
  }

  let update: unknown;
  try {
    update = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  try {
    await processTelegramUpdateWithEnricher(update, enrichProfileTextWithStatus);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Webhook Telegram gagal diproses:", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}

export async function GET() {
  return Response.json({ ok: true, service: "lapaklink-telegram-webhook" });
}
