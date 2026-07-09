import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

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

    const summary = await callGrok(
      `Summarize this note concisely, including core themes, key takeaways, and action items:\n\nTitle: ${note.title}\nContent: ${note.content}`
    );

    const updatedNote = await prisma.note.update({
      where: { id: noteId },
      data: { summary },
    });

    return NextResponse.json(updatedNote);
  } catch (error) {
    console.error("Error summarizing note:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
