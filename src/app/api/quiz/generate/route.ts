import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";
import {
  checkUserRateLimit,
  getCachedAiResult,
  hashContent,
  hashPayload,
  setCachedAiResult,
  withRequestDedup,
} from "@/lib/ai-control";

function normalizeQuizResponse(rawText: string) {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("AI response was empty.");
  }

  let candidate = trimmed;
  if (candidate.startsWith("```json")) {
    candidate = candidate.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
  } else if (candidate.startsWith("```")) {
    candidate = candidate.replace(/^```\s*/i, "").replace(/```\s*$/, "").trim();
  }

  const arrayStart = candidate.indexOf("[");
  const arrayEnd = candidate.lastIndexOf("]");
  if (arrayStart !== -1 && arrayEnd !== -1 && arrayEnd > arrayStart) {
    candidate = candidate.slice(arrayStart, arrayEnd + 1);
  }

  const parsed = JSON.parse(candidate);
  const questionsData = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.questions)
      ? parsed.questions
      : null;

  if (!Array.isArray(questionsData) || questionsData.length === 0) {
    throw new Error("AI response did not include a question array.");
  }

  const normalized = questionsData.map((q: any) => {
    if (!q || typeof q.question !== "string" || !Array.isArray(q.options) || typeof q.answer !== "string") {
      throw new Error("AI returned a question in the wrong format.");
    }

    const options = q.options.map((option: any) => String(option));
    if (options.length < 2 || !options.includes(q.answer)) {
      throw new Error("AI returned a question whose answer is missing from the options.");
    }

    return {
      question: q.question,
      options,
      answer: q.answer,
    };
  });

  return normalized;
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { topic, noteId, difficulty, limit, adaptiveContext } = await request.json();
    if (!topic && !noteId) {
      return NextResponse.json({ error: "Topic or Note ID is required" }, { status: 400 });
    }

    const rateLimit = checkUserRateLimit(userId, "quiz", { maxRequests: 1, windowMs: 20000 });
    if (!rateLimit.allowed) {
      console.info("[ai-limit] User rate limited: quiz");
      return NextResponse.json({ error: "RATE_LIMITED", retryAfter: rateLimit.retryAfterSec }, { status: 429 });
    }

    const quizDifficulty = difficulty || "medium";
    const quizLimit = limit ? Math.max(3, Math.min(20, parseInt(limit))) : 5;
    let quizTitle = topic || "Quiz";
    let contentForQuiz = topic;

    if (noteId) {
      const note = await prisma.note.findFirst({
        where: { id: noteId, userId },
      });
      if (note) {
        quizTitle = `Quiz: ${note.title}`;
        contentForQuiz = `Note Title: ${note.title}\nNote Content: ${note.content}`;
      }
    }

    const contentHash = hashContent(contentForQuiz || "");
    const payloadHash = hashPayload({
      topic: topic ?? null,
      noteId: noteId ?? null,
      difficulty: quizDifficulty,
      limit: quizLimit,
      adaptiveContext: adaptiveContext ?? null,
    });

    const cacheKey = `quiz:${userId}:${noteId ?? "topic"}:${contentHash}:${payloadHash}`;
    const dedupeKey = `inflight:${cacheKey}`;

    const cached = getCachedAiResult<any>(cacheKey);
    if (cached) {
      console.info("[ai-cache] Cache hit: quiz");
      return NextResponse.json(cached);
    }

    const quiz = await withRequestDedup(dedupeKey, "quiz", async () => {
      let adaptivePromptAddition = "";
      if (adaptiveContext) {
        const { previousScore, incorrectTopics, previousDifficulty } = adaptiveContext;
        adaptivePromptAddition = `
          This is an ADAPTIVE quiz generated dynamically based on the user's previous quiz performance to consolidate learning:
          - User's previous score on this topic: ${previousScore}/${quizLimit}
          - Previous difficulty level: ${previousDifficulty}
          - Focus / Weak Areas (questions user got wrong):
            ${incorrectTopics.map((t: string) => `- ${t}`).join("\n")}
          
          Quiz Requirements:
          1. Adapt and design questions that specifically address, reassess, and help reinforce the correct concepts from the user's weak/incorrect areas listed above.
          2. Set the overall difficulty level of this quiz to "${quizDifficulty}".
          3. Keep the quiz engaging and aligned with the core topic structure.
        `;
      }

      const rawAIResponse = await callGrok(
        `Generate exactly ${quizLimit} multiple choice questions about "${contentForQuiz}" at a "${quizDifficulty}" difficulty level. 
         
         Difficulty Guidelines:
         - easy: Basic definitions, simple recall, and straightforward concepts.
         - medium: Application of concepts, understanding relationships, and moderate analysis.
         - hard: Complex problem-solving, advanced edge cases, and deep structural analysis.

         ${adaptivePromptAddition}

         Return ONLY a raw JSON array matching this typescript interface: 
         Array<{question: string, options: Array<string>, answer: string}>.
         Do not wrap in markdown code blocks or add any conversational text. Just return the JSON.`
      );

      const questionsData = normalizeQuizResponse(rawAIResponse);

      const createdQuiz = await prisma.quiz.create({
        data: {
          title: quizTitle,
          difficulty: quizDifficulty,
          userId,
          questions: {
            create: questionsData.map((q: any) => ({
              question: q.question,
              options: JSON.stringify(q.options),
              answer: q.answer,
            })),
          },
        },
        include: {
          questions: true,
        },
      });

      setCachedAiResult(cacheKey, createdQuiz);
      console.log("[quiz] quiz created");
      return createdQuiz;
    });

    // Security: Do not expose answer keys in generated quiz until submitted
    const sanitizedQuiz = {
      ...quiz,
      questions: quiz.questions.map((q: any) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        quizId: q.quizId,
      })),
    };

    return NextResponse.json(sanitizedQuiz);
  } catch (error) {
    console.error("Error generating quiz:", error);
    return NextResponse.json({ error: "Failed to generate quiz." }, { status: 500 });
  }
}
