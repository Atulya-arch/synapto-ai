import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import TasksClient from "@/components/TasksClient";

export default async function TasksPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  const tasks = await prisma.task.findMany({
    where: { userId },
    orderBy: {
      createdAt: "desc",
    },
  });

  const serializedTasks = tasks.map((t: any) => ({
    id: t.id,
    title: t.title,
    completed: t.completed,
    priority: t.priority,
    dueDate: t.dueDate ? t.dueDate.toISOString().split("T")[0] : null,
    category: t.category,
    productivityTip: t.productivityTip,
  }));

  return <TasksClient initialTasks={serializedTasks} />;
}
