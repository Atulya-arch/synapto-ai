import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import FlashcardsClient from "@/components/FlashcardsClient";

export default async function FlashcardsPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = session.user.id;

  const flashcards = await prisma.flashcard.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      front: true,
      back: true,
      category: true,
      noteId: true,
      createdAt: true,
    },
  });

  // Map Date to ISO String to support Next.js SSR transmission
  const serializedCards = flashcards.map(card => ({
    ...card,
    createdAt: card.createdAt.toISOString()
  }));

  return (
    <FlashcardsClient
      initialFlashcards={serializedCards}
    />
  );
}
