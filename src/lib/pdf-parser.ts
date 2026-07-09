// Polyfill browser globals that are expected by pdf-parse/pdf.js in Node.js environment
if (typeof global !== "undefined" && !(global as any).DOMMatrix) {
  (global as any).DOMMatrix = class DOMMatrix {};
}

const pdfParse = require("pdf-parse");

// Set worker source to CDN so Turbopack doesn't try to bundle it dynamically
if (pdfParse?.PDFParse?.setWorker) {
  pdfParse.PDFParse.setWorker(
    "https://cdn.jsdelivr.net/npm/pdf-parse@latest/dist/browser/pdf.worker.min.mjs"
  );
}

export interface ParsedPdfResult {
  text: string;
  pageCount: number;
  isSearchable: boolean;
}

/**
 * Parses a PDF file buffer locally to extract its text contents.
 * Evaluates whether it contains searchable text streams or is scanned/image-only.
 * @param buffer - The PDF file binary buffer
 */
export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedPdfResult> {
  try {
    const uint8Array = new Uint8Array(buffer);
    const parser = new pdfParse.PDFParse(uint8Array);

    const data = await parser.getText();

    const text = (data.text || "").trim();
    const pageCount = data.total || 1;
    const averageCharsPerPage = text.length / pageCount;
    const isSearchable = averageCharsPerPage > 15;

    return { text, pageCount, isSearchable };
  } catch (error) {
    console.error("PDF buffer parsing error:", error);
    throw new Error("Failed to extract PDF text streams locally.");
  }
}
