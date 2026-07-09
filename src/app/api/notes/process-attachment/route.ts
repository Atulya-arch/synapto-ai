import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { runBackgroundPipeline } from "@/lib/pipeline";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { attachmentId, noteId } = await request.json();
    if (!attachmentId || !noteId) {
      return NextResponse.json({ error: "Attachment ID and Note ID are required" }, { status: 400 });
    }

    // Set status to PROCESSING
    await prisma.attachment.update({
      where: { id: attachmentId },
      data: { status: "PROCESSING" },
    });

    // Run processing pipeline asynchronously and return response immediately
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
