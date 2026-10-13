import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";
import {
  checkUserRateLimit,
  getCachedAiResult,
  hashContent,
  setCachedAiResult,
  withRequestDedup,
} from "@/lib/ai-control";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { noteId } = await request.json();
    if (!noteId) {
      return NextResponse.json({ error: "Note ID is required" }, { status: 400 });
    }

    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    const limit = checkUserRateLimit(userId, "summarize", { maxRequests: 1, windowMs: 30000 });
    if (!limit.allowed) {
      console.info("[ai-limit] User rate limited: summarize");
      return NextResponse.json({ error: "RATE_LIMITED", retryAfter: limit.retryAfterSec }, { status: 429 });
    }

    const contentHash = hashContent(`Title: ${note.title}\nContent: ${note.content}`);
    const cacheKey = `summarize:${userId}:${note.id}:${contentHash}`;
    const dedupeKey = `inflight:${cacheKey}`;

    const cached = getCachedAiResult<any>(cacheKey);
    if (cached) {
      console.info("[ai-cache] Cache hit: summarize");
      return NextResponse.json(cached);
    }

    const updatedNote = await withRequestDedup(dedupeKey, "summarize", async () => {
      const summary = await callGrok(
        `Summarize this note concisely, including core themes, key takeaways, and action items:\n\nTitle: ${note.title}\nContent: ${note.content}`
      );

      const result = await prisma.note.update({
        where: { id: noteId },
        data: { summary },
      });

      setCachedAiResult(cacheKey, result);
      return result;
    });

    return NextResponse.json(updatedNote);
  } catch (error) {
    console.error("Error summarizing note:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
