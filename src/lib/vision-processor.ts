/**
 * Sends an image/file buffer to Gemini Vision or Groq Vision for deep analysis.
 * Uses rich, detailed prompts to extract maximum study-relevant content.
 */
export async function processImageWithVision(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROK_API_KEY;
  const base64Data = buffer.toString("base64");

  // Detect file type for context-aware prompting
  const isScreenshot =
    fileName.toLowerCase().includes("screenshot") ||
    fileName.toLowerCase().includes("screen") ||
    fileName.toLowerCase().includes("capture");

  const isPdf = mimeType === "application/pdf";

  // ── Rich, detailed system prompt based on file type ────────────────────────
  const detailedPrompt = isPdf
    ? `You are an expert academic document analyzer. This is a PDF page image uploaded by a student.

Your task:
1. Extract ALL visible text with 100% accuracy — do NOT skip or summarize any text
2. Identify and describe EVERY diagram, chart, table, flowchart, or illustration:
   - What does it show?
   - What are the axes, labels, legends?
   - What is the key insight or conclusion?
3. Extract ALL equations, formulas, and mathematical notation in readable form
4. Note any highlighted, bold, or underlined key terms
5. Preserve the document structure (headings, subheadings, bullet points)

Format your response as clean, structured markdown study notes.
Start directly with the content — no preamble like "Here is the analysis".`

    : isScreenshot
    ? `You are an expert at reading and analyzing screenshots for students.

This is a screenshot uploaded for study purposes. Your task:
1. Extract EVERY piece of text visible in the screenshot with exact accuracy
2. Describe the UI/interface elements if relevant (e.g. code editor, browser, terminal)
3. If it contains CODE: extract the full code with proper formatting, identify the language, and explain what it does line by line
4. If it contains a WEBSITE or APP: describe the layout, key information, and any data shown
5. If it contains an ERROR or TERMINAL OUTPUT: explain exactly what the error means and how to fix it
6. If it contains NOTES or SLIDES: extract all text and describe all visuals

Format as clean, detailed markdown. Start directly with the extracted content.`

    : `You are an expert academic image analyzer for students.

This image has been uploaded for study purposes. Your task:
1. Extract ALL text visible in the image with 100% accuracy — no skipping
2. For every DIAGRAM, CHART, or GRAPH:
   - Describe what type it is (bar chart, mind map, circuit diagram, anatomy diagram, etc.)
   - List all labels, axes, values, and data points
   - Explain the concept it illustrates in 2-3 sentences
3. For EQUATIONS or FORMULAS: write them out clearly and explain each variable
4. For TABLES: reproduce the full table in markdown format
5. For ILLUSTRATIONS or PHOTOS: describe all relevant academic details

Format as detailed markdown study notes. Include ALL information — be comprehensive, not brief.`;

  // ── Route A: Gemini Vision (gemini-flash-lite-latest) ─────────────────────
  if (geminiKey && geminiKey.trim() !== "") {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${geminiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: detailedPrompt },
                {
                  inlineData: {
                    mimeType: mimeType === "application/pdf" || mimeType.startsWith("image/") ? mimeType : "image/png",
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4096,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const extractedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (extractedText && extractedText.trim().length > 50) {
          console.log(`[vision] Gemini Vision success for: ${fileName}`);
          return extractedText;
        }
      } else {
        const errText = await res.text();
        const statusLabel =
          res.status === 404
            ? "invalid/unavailable model"
            : res.status === 429
              ? "quota/rate limit"
              : res.status === 400
                ? "invalid request"
                : res.status === 401 || res.status === 403
                  ? "authentication/permission"
                  : "provider/server error";

        console.warn(
          `[vision] Gemini Vision failed (${res.status}: ${statusLabel}): ${errText.substring(0, 200)}. Trying Groq Vision.`
        );
      }
    } catch (err) {
      console.error("[vision] Gemini Vision fetch error:", err);
    }
  }

  // ── Route B: Groq Vision (qwen/qwen3.8-27b) ──────────────────────────────
  if (groqKey && groqKey.startsWith("gsk_") && mimeType.startsWith("image/")) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: "qwen/qwen3.8-27b",
          temperature: 0.1,
          max_tokens: 4096,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: detailedPrompt },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType.startsWith("image/") ? mimeType : "image/png"};base64,${base64Data}`,
                    detail: "high", // Request high-detail analysis
                  },
                },
              ],
            },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const extractedText = data.choices?.[0]?.message?.content;
        if (extractedText && extractedText.trim().length > 50) {
          console.log(`[vision] Groq Vision success for: ${fileName}`);
          return extractedText;
        }
      } else {
        const errText = await res.text();
        console.warn(`[vision] Groq Vision failed (${res.status}): ${errText.substring(0, 200)}. Using fallback.`);
      }
    } catch (err) {
      console.error("[vision] Groq Vision fetch error:", err);
    }
  }

  // ── Route C: Providers exhausted ──────────────────────────────────────────
  console.warn(`[vision] All Vision APIs failed for ${fileName}.`);
  throw new Error(`All Vision AI providers failed to process file "${fileName}".`);
}
