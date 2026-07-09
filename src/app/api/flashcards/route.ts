import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  try {
    const flashcards = await prisma.flashcard.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(flashcards);
  } catch (error) {
    console.error("Error fetching flashcards:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  try {
    const { front, back, category, noteId } = await request.json();
    if (!front || !back) {
      return NextResponse.json({ error: "Front and back content are required" }, { status: 400 });
    }

    const flashcard = await prisma.flashcard.create({
      data: {
        front,
        back,
        category: category || "General",
        userId,
        noteId: noteId || null,
      },
    });

    // Also update study streak on learning action
    const { updateUserStreak } = await import("@/lib/streak");
    await updateUserStreak(userId);

    // Award 10 XP for manually creating a flashcard
    const { awardUserXp } = await import("@/lib/xp");
    await awardUserXp(userId, 10);

    return NextResponse.json(flashcard, { status: 201 });
  } catch (error) {
    console.error("Error creating flashcard:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
