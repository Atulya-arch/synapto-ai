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

    if (!note.content.trim()) {
      return NextResponse.json({
        concept: "Create Study Workspace",
        definition: "Write some details about your topic here and save to trigger active concept extraction.",
        suggestedQuiz: "AI suggested checkup questions will pop here.",
        difficulty: "Easy"
      });
    }

    const prompt = `Analyze the note title and text content to extract a single key academic concept or professional terminology, its one-sentence definition/explanation, and a suggested quiz question to test retention.

Title: "${note.title}"
Content: "${note.content}"

You must output only a valid JSON object. Do not include markdown code block formatting (like \`\`\`json or \`\`\`), do not write any conversational preamble or explanations. The format must be exactly:
{
  "concept": "Name of the key extracted concept",
  "definition": "One-sentence brief definition of the concept",
  "suggestedQuiz": "Suggested quiz question related to this concept",
  "difficulty": "Easy" or "Medium" or "Hard"
}`;

    const responseText = await callGrok(prompt);
    
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith("```")) {
      cleanedText = cleanedText.replace(/^```(json)?/, "").replace(/```$/, "").trim();
    }

    let analysis = {
      concept: "Study Material",
      definition: "Add details to this note workspace to generate recall concepts.",
      suggestedQuiz: "Suggested question will appear here.",
      difficulty: "Medium"
    };

    try {
      analysis = JSON.parse(cleanedText);
    } catch (err) {
      console.warn("Failed to parse analysis, returning heuristic mock based on title");
      // Fallback based on title
      const topic = note.title;
      if (topic.toLowerCase().includes("neuro")) {
        analysis = {
          concept: "Cortical Remapping",
          definition: "The brain's ability to repurpose neural real estate to recover functionality.",
          suggestedQuiz: "Explain the difference between growth and reorganization in neural networks.",
          difficulty: "Hard"
        };
      } else {
        analysis = {
          concept: topic,
          definition: `Core concepts related to ${topic} outlined in your workspace notes.`,
          suggestedQuiz: `Can you outline the main purpose or benefit of ${topic}?`,
          difficulty: "Medium"
        };
      }
    }

    // Award 50 XP only the FIRST time this note is analyzed (i.e. it had no summary before).
    // If a summary already existed, the note was previously analyzed — no XP awarded again.
    if (!note.summary) {
      const { awardUserXp } = await import("@/lib/xp");
      await awardUserXp(userId, 50);
      
      // Update database summary to placeholder value to prevent repeat XP awards
      await prisma.note.update({
        where: { id: noteId },
        data: { summary: "__analyzed__" }
      });
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("Error analyzing note:", error);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
