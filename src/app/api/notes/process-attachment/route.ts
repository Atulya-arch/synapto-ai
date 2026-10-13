import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runBackgroundPipeline } from "@/lib/pipeline";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { attachmentId, noteId } = await request.json();
    if (!attachmentId || !noteId) {
      return NextResponse.json({ error: "Attachment ID and Note ID are required" }, { status: 400 });
    }

    // Security: Verify that the note belongs to the authenticated user AND the attachment belongs to that note
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      include: {
        attachments: {
          where: { id: attachmentId },
          select: { id: true, status: true },
        },
      },
    });

    if (!note || note.attachments.length === 0) {
      return NextResponse.json({ error: "Attachment or Note not found or unauthorized" }, { status: 404 });
    }

    // The pipeline itself atomically claims PENDING/FAILED attachments before starting work.
    // This prevents concurrent triggers from processing the same attachment twice.
    runBackgroundPipeline(attachmentId, noteId);

    return NextResponse.json({
      success: true,
      message: "Background processing initiated successfully.",
      status: "PROCESSING",
    });
  } catch (error) {
    console.error("Failed to start background job:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
