import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { callGrok } from "@/lib/grok";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { message, contextNotes, socratic } = await request.json();
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    let systemInstruction = "";
    if (socratic) {
      systemInstruction = "You are Synapto, an omnipresent Socratic tutor. Teach the user by asking guided questions and using analogies instead of giving the answer away directly. Keep responses concise (under 4 sentences).\n\n";
    }

    let prompt = systemInstruction + message;
    if (contextNotes && contextNotes.length > 0) {
      prompt = `Here are some relevant user notes for context:\n${contextNotes}\n\nUser Question: ${message}`;
    }

    const response = await callGrok(prompt);
    return NextResponse.json({ response });
  } catch (error) {
    console.error("Error in AI chat:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
