import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { deleteFilesFromStorage } from "@/lib/storage-cleanup";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { id: noteId } = await context.params;

  try {
    const { title, content, summary } = await request.json();

    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    const updatedNote = await prisma.note.update({
      where: { id: noteId },
      data: {
        title: title !== undefined ? title : note.title,
        content: content !== undefined ? content : note.content,
        summary: summary !== undefined ? summary : note.summary,
      },
    });

    return NextResponse.json(updatedNote);
  } catch (error) {
    console.error("Error updating note:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { id: noteId } = await context.params;

  try {
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      include: { attachments: true }, // fetch attachment URLs for CDN cleanup
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    // 1. Delete all physical files from CDN / local disk BEFORE removing DB records
    if (note.attachments.length > 0) {
      const urls = note.attachments.map((a: any) => a.url).filter(Boolean);
      await deleteFilesFromStorage(urls);
    }

    // 2. Delete note — DB cascade handles Attachments, Flashcards, Quiz records
    await prisma.note.delete({
      where: { id: noteId },
    });

    // 3. Deduct 50 XP if the note had already been analyzed
    if (note.summary) {
      const { awardUserXp } = await import("@/lib/xp");
      await awardUserXp(userId, -50);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting note:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
