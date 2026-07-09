import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { deleteFileFromStorage } from "@/lib/storage-cleanup";

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const { attachmentId } = await request.json();
    if (!attachmentId) {
      return NextResponse.json({ error: "Attachment ID is required" }, { status: 400 });
    }

    // Load attachment + note for ownership check
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { note: true },
    });

    if (!attachment) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    if (attachment.note.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // 1. Delete physical file from CDN or local disk
    await deleteFileFromStorage(attachment.url);

    // 2. Strip the appended attachment block from Note content
    let updatedContent = attachment.note.content;

    const headerMarker = `### 📎 Attached: ${attachment.fileName}`;
    if (updatedContent.includes(headerMarker)) {
      // Find the full block (from --- separator before header to next --- or end)
      const blockStart = updatedContent.lastIndexOf("\n\n---\n", updatedContent.indexOf(headerMarker));
      const nextSeparator = updatedContent.indexOf("\n\n---\n", updatedContent.indexOf(headerMarker) + 1);

      if (blockStart !== -1) {
        if (nextSeparator !== -1) {
          updatedContent = updatedContent.substring(0, blockStart) + updatedContent.substring(nextSeparator);
        } else {
          updatedContent = updatedContent.substring(0, blockStart);
        }
      }
    }

    updatedContent = updatedContent.trim();

    // 3. Atomically delete Attachment record + update Note content
    await prisma.$transaction([
      prisma.attachment.delete({ where: { id: attachmentId } }),
      prisma.note.update({
        where: { id: attachment.noteId },
        data: { content: updatedContent },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Attachment deleted and content stripped successfully.",
      updatedContent,
    });
  } catch (error) {
    console.error("Failed to delete attachment:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
