const GROK_API_URL = "https://api.x.ai/v1/chat/completions";

export async function callGrok(prompt: string): Promise<string> {
  const apiKey = process.env.GROK_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  // ── Route A: Groq / xAI ───────────────────────────────────────────────────
  if (apiKey && apiKey !== "your-grok-api-key" && apiKey.trim() !== "") {
    const isGroq = apiKey.startsWith("gsk_");
    const apiUrl = isGroq
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://api.x.ai/v1/chat/completions";
    const apiModel = isGroq ? "llama-3.3-70b-versatile" : "grok-2-latest";

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: apiModel,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (text && text.trim().length > 20) {
          console.log(`[grok] ${isGroq ? "Groq" : "xAI"} success.`);
          return text;
        }
      } else {
        const errText = await res.text();
        console.warn(`[grok] ${isGroq ? "Groq" : "xAI"} API error (${res.status}): ${errText.substring(0, 300)}`);
      }
    } catch (error) {
      console.error("[grok] fetch error:", error);
    }
  }

  // ── Route B: Gemini text fallback ─────────────────────────────────────────
  if (geminiKey && geminiKey.trim() !== "") {
    try {
      console.log("[grok] Trying Gemini text fallback...");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 4096 },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && text.trim().length > 20) {
          console.log("[grok] Gemini text fallback success.");
          return text;
        }
      } else {
        const errText = await res.text();
        console.warn(`[grok] Gemini text fallback failed (${res.status}): ${errText.substring(0, 300)}`);
      }
    } catch (error) {
      console.error("[grok] Gemini text fallback fetch error:", error);
    }
  }

  // ── Route C: Final mock fallback ──────────────────────────────────────────
  console.warn("[grok] All AI text APIs failed, using mock response.");
  return generateMockResponse(prompt);
}

function generateMockResponse(prompt: string): string {
  const lowerPrompt = prompt.toLowerCase();

  // 1. Check if the prompt is for Quiz Generation (should return a JSON array)
  if (lowerPrompt.includes("multiple choice") || lowerPrompt.includes("quiz") || lowerPrompt.includes("questions")) {
    let topic = "General Study Topic";
    const topicMatch = prompt.match(/about "([^"]+)"/i) || prompt.match(/about ([^.]+)/i);
    if (topicMatch && topicMatch[1]) {
      topic = topicMatch[1].trim();
    }

    const mockQuizzes: Record<string, any[]> = {
      "javascript": [
        {
          question: "What is the correct way to declare a constant variable in JavaScript?",
          options: ["var x = 5", "const x = 5", "let x = 5", "constant x = 5"],
          answer: "const x = 5"
        },
        {
          question: "Which array method adds elements to the end of an array and returns its new length?",
          options: ["pop()", "shift()", "push()", "unshift()"],
          answer: "push()"
        },
        {
          question: "What does '3' === 3 evaluate to?",
          options: ["true", "false", "undefined", "null"],
          answer: "false"
        },
        {
          question: "Which keyword is used to handle asynchronous code in JavaScript?",
          options: ["wait/async", "async/await", "then/catch", "promise/resolve"],
          answer: "async/await"
        },
        {
          question: "What is the default value of an uninitialized variable in JavaScript?",
          options: ["null", "0", "undefined", "NaN"],
          answer: "undefined"
        }
      ]
    };

    const key = Object.keys(mockQuizzes).find(k => topic.toLowerCase().includes(k)) || "default";
    if (key !== "default") {
      return JSON.stringify(mockQuizzes[key]);
    }

    // Default dynamic quiz generation
    return JSON.stringify([
      {
        question: `What is the primary concept of ${topic}?`,
        options: [
          `An abstract theoretical model for analyzing ${topic}.`,
          `A specialized technique used to manage operations in ${topic}.`,
          `A fundamental structure that defines ${topic}'s architecture.`,
          `A modern standard for integrating ${topic} with other frameworks.`
        ],
        answer: `A fundamental structure that defines ${topic}'s architecture.`
      },
      {
        question: `Which of the following is a key advantage of using ${topic}?`,
        options: [
          "It reduces overall system complexity and overhead.",
          "It eliminates the need for any security protocols.",
          "It guarantees synchronous database operations.",
          "It is completely independent of standard internet protocols."
        ],
        answer: "It reduces overall system complexity and overhead."
      },
      {
        question: `What is a common pitfall when working with ${topic}?`,
        options: [
          "Over-allocating compute power unnecessarily.",
          "Failing to handle edge cases in state mutation.",
          "Using excessive inline comments.",
          "Relying too heavily on standard APIs."
        ],
        answer: "Failing to handle edge cases in state mutation."
      },
      {
        question: `In modern development, how is ${topic} typically integrated?`,
        options: [
          "Via physical hardware cards.",
          "Using custom REST API endpoints or serverless functions.",
          "Through legacy mainframe connections.",
          "By deploying dedicated physical servers."
        ],
        answer: "Using custom REST API endpoints or serverless functions."
      },
      {
        question: `Which of the following best describes the future scope of ${topic}?`,
        options: [
          "It is likely to be deprecated in favor of manual processing.",
          "Increased automation, AI integration, and real-time synchronization.",
          "Strict alignment with only command-line interfaces.",
          "Complete relocation of all operations to client-side browsers."
        ],
        answer: "Increased automation, AI integration, and real-time synchronization."
      }
    ]);
  }

  // 2. Check if the prompt is for Summarization
  if (lowerPrompt.includes("summarize")) {
    return `### AI Summary

**Core Theme:** This note focuses on key academic or professional study structures, breaking down essential principles and practical techniques.

#### Key Takeaways:
• **Fundamental Core:** The main idea revolves around structuring information logically to enhance cognitive retention.
• **Efficiency Focus:** Utilizing tools like spaced repetition, structured summaries, and active recall provides a measurable improvement in productivity.
• **AI Support:** Incorporating helper agents to automate administrative tasks (like generating flashcards or scheduling revisions) allows more focus on actual synthesis.

#### Action Items:
1. Review the key notes and highlights at least once within 24 hours.
2. Generate an interactive quiz to test active recall of these concepts.
3. Schedule a revision block for 3 days from now in the task manager.`;
  }

  // 2.7 Check if the prompt is for Optimal Study Timeline Plan
  if (lowerPrompt.includes("optimal study timeline") || lowerPrompt.includes("study timeline plan")) {
    if (prompt.includes("Tasks: ") && !prompt.includes("Tasks: .") && !prompt.includes("Tasks:  ")) {
      try {
        const tasksPart = prompt.split("Tasks:")[1];
        const tasksList = tasksPart.split(",").map(t => t.trim()).filter(Boolean);
        const plan = tasksList.slice(0, 3).map((taskText, idx) => {
          // Try to extract real Task ID and clean title
          const idMatch = taskText.match(/Task ID:\s*([^\s-]+)/i);
          const realId = idMatch ? idMatch[1] : String(idx + 1);

          const titleMatch = taskText.match(/Title:\s*"([^"]+)"/i);
          const cleanTitle = titleMatch ? titleMatch[1] : taskText.split("(Priority:")[0].replace(/Task ID:\s*[^\s-]+\s*-\s*Title:\s*/i, "").trim();

          let tag = "Active Recall";
          if (taskText.includes("Priority: high")) tag = "High Priority";
          else if (taskText.includes("Category: Exam")) tag = "Exam Prep";
          else if (idx === 0) tag = "High Priority";
          
          return {
            id: realId,
            title: cleanTitle,
            duration: `${25 + (idx * 10)} min`,
            tag
          };
        });
        return JSON.stringify(plan);
      } catch (err) {
        console.warn("Failed parsing tasks from prompt, returning generic dynamic plan");
      }
    }
    
    // Default dynamic study timeline plan when user has no tasks logged
    return JSON.stringify([
      { id: "1", title: "Explore AI Brain Tutor (Try 'Action Potential' Analogy)", duration: "5 min", tag: "AI Tutor" },
      { id: "2", title: "Create 'Neuroplasticity' Note & Analyze Concepts", duration: "10 min", tag: "Note Workspace" },
      { id: "3", title: "Generate a rapid Active Recall Quiz", duration: "15 min", tag: "Active Recall" }
    ]);
  }

  // 3. Check if the prompt is for Task Productivity Suggestions
  if (lowerPrompt.includes("productivity tip") || lowerPrompt.includes("suggest") || (lowerPrompt.includes("task") && !lowerPrompt.includes("study timeline"))) {
    const tips = [
      "Try the Pomodoro Technique: Work intensely for 25 minutes, then take a 5-minute break. This keeps your mind fresh and hyper-focused.",
      "Eat the Frog: Tackle this task first thing in the morning when your willpower and focus are at their peak.",
      "Break it down: This task seems complex. Try splitting it into 3 smaller, bite-sized tasks that take less than 15 minutes each.",
      "Time Blocking: Set aside a dedicated 45-minute block on your calendar specifically for this, and mute all notifications.",
      "Five-Minute Rule: Tell yourself you'll work on this for just 5 minutes. Often, getting started is the hardest part, and you'll want to keep going."
    ];
    return tips[Math.floor(Math.random() * tips.length)];
  }

  // 3.5 Check if the prompt is for Note Analysis (key concept, suggested quiz)
  if (lowerPrompt.includes("suggested quiz question") || lowerPrompt.includes("extract a single core concept")) {
    let topic = "Core Concepts";
    if (prompt.includes("Title: \"")) {
      const titleMatch = prompt.match(/Title: "([^"]+)"/i);
      if (titleMatch && titleMatch[1]) {
        topic = titleMatch[1];
      }
    }
    
    if (topic.toLowerCase().includes("neuro")) {
      return JSON.stringify({
        concept: "Cortical Remapping",
        definition: "The brain's ability to repurpose neural real estate to recover functionality.",
        suggestedQuiz: "Explain the difference between growth and reorganization in neural networks.",
        difficulty: "Hard"
      });
    }

    return JSON.stringify({
      concept: topic,
      definition: `A fundamental core concept regarding ${topic} as documented in your active workspace notes.`,
      suggestedQuiz: `What is the key takeaway or design principle behind ${topic}?`,
      difficulty: "Medium"
    });
  }

  // 3.7 Check if the prompt is for Quiz Performance Analysis
  if (lowerPrompt.includes("performance on the quiz")) {
    return `### 📊 AI Performance Report

**Performance Summary:**
Excellent effort! You scored a solid overall result on this quiz. Practicing with active recall is key to building durable neural pathways.

**💪 Strong Areas:**
- **Core Definitions**: You have a strong grasp of the basic terminology and main subject definitions.
- **Conceptual Application**: You correctly identified how these concepts behave in real-world scenarios.

**⚠️ Weak Areas:**
- **Advanced Edge Cases**: You struggled slightly with the deep structural analysis questions.
- **Detail Recall**: Pay closer attention to secondary metrics and timelines in your notes.

**📝 Actionable Revision Plan:**
1. **Targeted Review**: Re-read the specific note sections covering advanced concepts.
2. **Flashcard Generation**: Convert the difficult terms from this quiz into flashcards.
3. **Re-Test in 24h**: Attempt this quiz difficulty level again tomorrow to verify retention.`;
  }

  // 4. Default Assistant Chat Response
  return `Hello! I'm your Synapto AI Assistant. I can help you summarize notes, generate study quizzes, organize your study schedule, and give you personalized productivity tips. 

Since you are running in local demo mode, I am providing high-quality simulated responses. To enable real AI responses, please add your \`GROK_API_KEY\` to your \`.env\` file.

How can I help you today?`;
}
