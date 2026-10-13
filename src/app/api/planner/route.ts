import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";
import { checkUserRateLimit, withRequestDedup } from "@/lib/ai-control";

const planCache = new Map<string, { hash: string; plan: any }>();

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;

    const rateLimit = checkUserRateLimit(userId, "planner", { maxRequests: 1, windowMs: 30000 });
    if (!rateLimit.allowed) {
      console.info("[ai-limit] User rate limited: planner");
      return NextResponse.json({ error: "RATE_LIMITED", retryAfter: rateLimit.retryAfterSec }, { status: 429 });
    }

    const tasks = await prisma.task.findMany({
      where: { userId, completed: false },
      orderBy: { createdAt: "desc" },
      take: 5
    });

    // Calculate a hash based on task IDs, titles, and completed state to verify change bounds
    const tasksHash = tasks.map(t => `${t.id}-${t.completed}-${t.title}`).join("|");
    
    const cached = planCache.get(userId);
    if (cached && cached.hash === tasksHash) {
      return NextResponse.json({ plan: cached.plan });
    }

    let prompt = "";
    if (tasks.length === 0) {
      prompt = `Create a default sample optimal study plan for a neuroscience student. Return ONLY a valid JSON array of 3 objects, no extra explanation text or markdown blocks. Format: [{"id": "1", "title": "Explore AI Brain Tutor (Try 'Action Potential' Analogy)", "duration": "5 min", "tag": "AI Tutor"}, {"id": "2", "title": "Create 'Neuroplasticity' Note & Analyze Concepts", "duration": "10 min", "tag": "Note Workspace"}, {"id": "3", "title": "Generate a rapid Active Recall Quiz", "duration": "15 min", "tag": "Active Recall"}]`;
    } else {
      const taskTitles = tasks.map(t => `Task ID: ${t.id} - Title: "${t.title}" (Priority: ${t.priority}, Category: ${t.category})`).join(", ");
      prompt = `Analyze these user tasks and generate an optimal study timeline plan. Tasks: ${taskTitles}. Return ONLY a JSON array of 3 objects with keys "id", "title", "duration", "tag". You MUST set the "id" property of each plan item to the corresponding Task ID provided in the list. Ensure "duration" is a string like "25 min" and "tag" is a short strategy tag. Return ONLY valid raw JSON array, no formatting wrapper, no markdown blocks.`;
    }

    const dedupeKey = `inflight:planner:${userId}:${tasksHash}`;
    const plan = await withRequestDedup(dedupeKey, "planner", async () => {
      const aiResponse = await callGrok(prompt);
      let parsedPlan = [];
      try {
        const cleanJson = aiResponse.replace(/```json/g, "").replace(/```/g, "").trim();
        parsedPlan = JSON.parse(cleanJson);
      } catch {
        parsedPlan = [
          { id: "1", title: "Explore AI Brain Tutor (Try 'Action Potential' Analogy)", duration: "5 min", tag: "AI Tutor" },
          { id: "2", title: "Create 'Neuroplasticity' Note & Analyze Concepts", duration: "10 min", tag: "Note Workspace" },
          { id: "3", title: "Generate a rapid Active Recall Quiz", duration: "15 min", tag: "Active Recall" }
        ];
      }
      return parsedPlan;
    });

    // Cache the compiled study plan
    planCache.set(userId, { hash: tasksHash, plan });

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Error generating study plan:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
