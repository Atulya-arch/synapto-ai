import { prisma } from "@/lib/prisma";
import { parsePdfPages } from "@/lib/pdf-splitter";
import { processImageWithVision } from "@/lib/vision-processor";
import { hybridOCR } from "@/lib/ocr-router";
import { callGrok } from "@/lib/grok";



function chunkSearchablePagesByPage(searchablePageBlocks: string[], maxCharsPerChunk = 18000): string[][] {
  const chunks: string[][] = [];
  let currentChunk: string[] = [];
  let currentLength = 0;

  for (const block of searchablePageBlocks) {
    const nextLength = currentLength + block.length + 2;

    if (currentChunk.length > 0 && (nextLength > maxCharsPerChunk || currentChunk.length >= 25)) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentLength = 0;
    }

    currentChunk.push(block);
    currentLength += block.length;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

function buildSearchablePdfPrompt(pageBlocks: string[]): string {
  return `You are an expert academic note-taker. The following PDF content has been extracted page-by-page and labeled with page boundaries.

Your task:
1. Preserve all academic information, including headings, subheadings, definitions, equations, formulas, lists, and key points.
2. Keep the page context useful and visible by preserving labels like === PAGE X === when relevant.
3. Reformat the content into clean, structured Markdown.
4. Do NOT summarize or omit content.
5. Do NOT add commentary like "Here are the notes".
6. Start directly with the content and preserve the original structure as much as possible.

${pageBlocks.join("\n\n")}`;
}

// Background Processor Engine
export async function runBackgroundPipeline(attachmentId: string, noteId: string) {
  try {
    // 1. Fetch attachment record and atomically claim it before expensive work starts.
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      select: { id: true, status: true, url: true, mimeType: true, fileName: true },
    });
    if (!attachment) return;
    if (attachment.status === "COMPLETED") return;
    if (attachment.status === "PROCESSING") return;

    const claimed = await prisma.attachment.updateMany({
      where: {
        id: attachmentId,
        status: { in: ["PENDING", "FAILED"] },
      },
      data: { status: "PROCESSING" },
    });

    if (claimed.count === 0) return;

    // 2. Fetch the file buffer
    let buffer: Buffer;
    if (attachment.url.startsWith("http")) {
      // Remote file from Uploadthing CDN
      const fileRes = await fetch(attachment.url);
      const arrayBuffer = await fileRes.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else {
      // Local development fallback
      const fs = require("fs");
      const path = require("path");
      const filePath = path.join(process.cwd(), "public", attachment.url);
      buffer = fs.readFileSync(filePath);
    }

    let extractedText = "";

    // 3. Process PDF / Image
    if (attachment.mimeType === "application/pdf") {
      try {
        const pages = await parsePdfPages(buffer);
        const processedPages: string[] = [];
        const searchablePageBlocks: string[] = [];
        const scannedPageBlocks: string[] = [];

        for (const page of pages) {
          if (page.isSearchable) {
            const pageText = page.text.trim();
            if (pageText) {
              searchablePageBlocks.push(`=== PAGE ${page.pageIndex} ===\n${pageText}`);
            }
          } else {
            // ✅ Scanned page → Hybrid OCR Router
            //    Only pass valid rendered PNG image buffers
            if (page.imageBuffer && page.imageBuffer.length > 0) {
              const pageFileName = `${attachment.fileName}-page-${page.pageIndex}.png`;
              const { text: ocrText, method } = await hybridOCR(
                page.imageBuffer,
                "image/png",
                pageFileName,
                processImageWithVision
              );
              const label = method === "tesseract"
                ? `### 📄 Page ${page.pageIndex} (Tesseract OCR)`
                : `### 📊 Page ${page.pageIndex} (Vision AI)`;
              scannedPageBlocks.push(`${label}\n${ocrText.trim()}`);
            } else if (page.text.trim()) {
              searchablePageBlocks.push(`=== PAGE ${page.pageIndex} ===\n${page.text.trim()}`);
            }
          }
        }

        if (searchablePageBlocks.length > 0) {
          const pageChunks = chunkSearchablePagesByPage(searchablePageBlocks);
          const searchableResults: string[] = [];

          for (const chunk of pageChunks) {
            const prompt = buildSearchablePdfPrompt(chunk);
            const cleanedText = await callGrok(prompt);
            searchableResults.push(cleanedText.trim());
          }

          processedPages.push(...searchableResults.filter(Boolean));
        }

        if (scannedPageBlocks.length > 0) {
          processedPages.push(...scannedPageBlocks);
        }

        extractedText = processedPages.join("\n\n");
      } catch (pdfError) {
        // Fallback: Page splitter failed — attempt direct multimodal Vision processing for whole PDF
        console.warn("PDF page splitter failed, falling back to direct vision processing:", pdfError);
        extractedText = await processImageWithVision(buffer, "application/pdf", attachment.fileName);
        if (!extractedText || extractedText.trim().length === 0) {
          throw new Error(`Failed to extract text from PDF "${attachment.fileName}": all OCR/Vision models failed.`);
        }
      }
    } else if (attachment.mimeType.startsWith("image/")) {
      // Image vision flow with local Tesseract OCR fallback
      try {
        extractedText = await processImageWithVision(buffer, attachment.mimeType, attachment.fileName);
      } catch (visionErr) {
        console.warn(`[pipeline] Vision AI failed for ${attachment.fileName}, falling back to local Tesseract OCR:`, visionErr);
        const { runTesseractOCR } = require("@/lib/ocr-router");
        extractedText = await runTesseractOCR(buffer);
      }

      if (!extractedText || extractedText.trim().length === 0 || extractedText.includes("Failed to process page")) {
        throw new Error(`Failed to extract text from image "${attachment.fileName}": all vision and OCR processors failed.`);
      }
    } else {
      throw new Error(`Unsupported attachment MIME type: ${attachment.mimeType}`);
    }

    const cleanExtracted = extractedText.trim();
    if (!cleanExtracted || cleanExtracted.length < 5) {
      throw new Error(`No readable text could be extracted from attachment "${attachment.fileName}".`);
    }

    // 4. Fetch the note record
    const note = await prisma.note.findUnique({ where: { id: noteId } });
    if (!note) return;

    const updatedContent = `${note.content}\n\n---\n### 📎 Attached: ${attachment.fileName}\n${cleanExtracted}`;

    // 5. Save extracted text + update note content ONLY
    //    ⚠️ Flashcards, Quiz, and Summary are NOT generated here.
    //    They will be triggered when the user explicitly clicks Save on the note.
    await prisma.$transaction(async (tx) => {
      // Record may disappear if the attachment is deleted while processing.
      const attachmentUpdated = await tx.attachment.updateMany({
        where: { id: attachmentId },
        data: {
          status: "COMPLETED",
          extractedText: cleanExtracted,
        },
      });

      if (attachmentUpdated.count === 0) {
        return;
      }

      await tx.note.updateMany({
        where: { id: noteId },
        data: {
          content: updatedContent,
        },
      });
    });

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Processing failed";
    console.error(`[pipeline] Asynchronous processing failure for ${attachmentId}:`, errorMsg);
    try {
      await prisma.attachment.update({
        where: { id: attachmentId },
        data: {
          status: "FAILED",
          extractedText: `Extraction Error: ${errorMsg}`,
        },
      });
    } catch (e) {
      console.error("[pipeline] Failed to update attachment to FAILED status:", e);
    }
  }
}
