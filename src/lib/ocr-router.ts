/**
 * Hybrid OCR Processor
 * 
 * Routes scanned PDF pages through:
 *   - Tesseract.js  → simple text-heavy pages (free, local, fast)
 *   - Gemini Vision → complex diagram/image-heavy pages (powerful, accurate)
 * 
 * Complexity is detected by analyzing pixel variance in the image buffer.
 */

// ─── Complexity Detector ──────────────────────────────────────────────────────

/**
 * Analyzes a buffer to decide if the page has complex visuals.
 * Uses a simple pixel variance heuristic:
 *   - High variance = lots of different pixel intensities = diagrams/charts
 *   - Low variance  = mostly uniform text lines = simple scanned text
 * 
 * Returns true if the page is "complex" (needs Gemini Vision).
 */
export function isComplexPage(buffer: Buffer): boolean {
  // Sample every Nth byte to check grayscale variance
  const sampleInterval = 50;
  const samples: number[] = [];

  for (let i = 0; i < buffer.length; i += sampleInterval) {
    samples.push(buffer[i]);
  }

  if (samples.length < 10) return false; // Too small to judge

  // Calculate mean
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;

  // Calculate variance
  const variance =
    samples.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
    samples.length;

  // Empirically tuned threshold:
  // - Plain scanned text: variance ~300–800
  // - Diagrams/charts:    variance ~1200+
  return variance > 1000;
}

// ─── Tesseract OCR ────────────────────────────────────────────────────────────

/**
 * Runs Tesseract.js OCR on an image buffer.
 * Best for: simple printed/scanned text pages without complex diagrams.
 */
export async function runTesseractOCR(buffer: Buffer): Promise<string> {
  try {
    const { createWorker } = require("tesseract.js");

    const worker = await createWorker("eng", 1, {
      logger: () => {}, // suppress progress logs
    });

    const {
      data: { text },
    } = await worker.recognize(buffer);

    await worker.terminate();

    const cleaned = text.trim();
    return cleaned.length > 0
      ? cleaned
      : "[Tesseract OCR: No readable text detected on this page]";
  } catch (err) {
    console.error("Tesseract OCR failed:", err);
    return "[Tesseract OCR: Failed to process page]";
  }
}

// ─── Hybrid Router ────────────────────────────────────────────────────────────

/**
 * Main hybrid OCR router.
 * Automatically picks Tesseract or Gemini Vision based on page complexity.
 * 
 * @param buffer        - Raw page buffer (image bytes)
 * @param mimeType      - MIME type of the page image
 * @param fileName      - Original filename (for context in Vision prompt)
 * @param visionFn      - The Gemini/Groq Vision processing function
 */
export async function hybridOCR(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
  visionFn: (buf: Buffer, mime: string, name: string) => Promise<string>
): Promise<{ text: string; method: "tesseract" | "vision" }> {
  const complex = isComplexPage(buffer);

  if (complex) {
    // Complex page → Attempt Vision AI first, fallback to Tesseract
    console.log(`[hybridOCR] Complex page detected → routing to Vision AI: ${fileName}`);
    try {
      const text = await visionFn(buffer, mimeType, fileName);
      if (text && text.trim().length > 0) {
        return { text: text.trim(), method: "vision" };
      }
    } catch (visionErr) {
      console.warn(`[hybridOCR] Vision failed for ${fileName}, falling back to local Tesseract OCR:`, visionErr);
    }

    const fallbackText = await runTesseractOCR(buffer);
    return { text: fallbackText, method: "tesseract" };
  } else {
    // Simple scanned text page → Tesseract (local, free, fast)
    console.log(`[hybridOCR] Simple page detected → routing to Tesseract: ${fileName}`);
    const text = await runTesseractOCR(buffer);
    if (!text || text.includes("Failed to process page") || text.includes("No readable text detected")) {
      try {
        console.log(`[hybridOCR] Tesseract detected no text, attempting Vision AI fallback for: ${fileName}`);
        const visionText = await visionFn(buffer, mimeType, fileName);
        if (visionText && visionText.trim().length > 0) {
          return { text: visionText.trim(), method: "vision" };
        }
      } catch (err) {
        console.warn(`[hybridOCR] Vision AI fallback also failed for ${fileName}`);
      }
    }
    return { text, method: "tesseract" };
  }
}
