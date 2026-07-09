import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const { id: cardId } = await context.params;

  try {
    const { front, back, category } = await request.json();

    const flashcard = await prisma.flashcard.findFirst({
      where: { id: cardId, userId },
    });

    if (!flashcard) {
      return NextResponse.json({ error: "Flashcard not found or unauthorized" }, { status: 404 });
    }

    const updatedCard = await prisma.flashcard.update({
      where: { id: cardId },
      data: {
        front: front !== undefined ? front : flashcard.front,
        back: back !== undefined ? back : flashcard.back,
        category: category !== undefined ? category : flashcard.category,
      },
    });

    return NextResponse.json(updatedCard);
  } catch (error) {
    console.error("Error updating flashcard:", error);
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
  const { id: cardId } = await context.params;

  try {
    const flashcard = await prisma.flashcard.findFirst({
      where: { id: cardId, userId },
    });

    if (!flashcard) {
      return NextResponse.json({ error: "Flashcard not found or unauthorized" }, { status: 404 });
    }

    await prisma.flashcard.delete({
      where: { id: cardId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting flashcard:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
