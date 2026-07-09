import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import NotesClient from "@/components/NotesClient";

export default async function NotesPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;
  const notes = await prisma.note.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const serializedNotes = notes.map((n: any) => ({
    id: n.id,
    title: n.title,
    content: n.content,
    summary: n.summary,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center p-12 text-sm text-zinc-500">
        Loading Notes Workspace...
      </div>
    }>
      <NotesClient initialNotes={serializedNotes} />
    </Suspense>
  );
}
