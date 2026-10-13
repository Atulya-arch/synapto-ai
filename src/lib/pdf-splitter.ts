// PDF parsing using pdfjs-dist (pure Node/ESM implementation)
// pdfjs-dist is marked as serverExternalPackages in next.config.ts so it is
// never bundled by Turbopack — it is loaded natively at runtime.

import path from 'path';
import { createCanvas } from '@napi-rs/canvas';

export interface PdfPage {
  pageIndex: number;
  text: string;
  isSearchable: boolean;
  imageBuffer?: Buffer;
}

async function renderPdfPageToPng(buffer: Buffer, pageIndex: number): Promise<Buffer> {
  try {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs' as any);
    const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(pageIndex);
    const viewport = page.getViewport({ scale: 1.75 });
    const width = Math.max(1, Math.ceil(viewport.width));
    const height = Math.max(1, Math.ceil(viewport.height));

    const canvas = createCanvas(width, height);
    const context = canvas.getContext('2d');

    await page.render({
      canvasContext: context as any,
      viewport,
    }).promise;

    return Buffer.from(canvas.toBuffer('image/png'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to render PDF page ${pageIndex} to PNG: ${message}`);
  }
}

/**
 * Parses a PDF file buffer page-by-page.
 * Automatically classifies each page as searchable or image-heavy.
 * @param buffer - The PDF file binary buffer
 */
export async function parsePdfPages(buffer: Buffer): Promise<PdfPage[]> {
  try {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs' as any);
    const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;

    const numPages = pdf.numPages;
    const pdfPages: PdfPage[] = [];

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const strings: string[] = (textContent.items as any[]).map(
        (item: any) => item.str
      );
      const cleanText = strings.join(' ').trim();
      const isSearchable = cleanText.length > 50;
      const pdfPage: PdfPage = {
        pageIndex: i,
        text: cleanText,
        isSearchable,
      };

      if (!isSearchable) {
        try {
          pdfPage.imageBuffer = await renderPdfPageToPng(buffer, i);
        } catch (renderErr) {
          console.warn(`[pdf-splitter] Failed to render scanned PDF page ${i} to PNG:`, renderErr);
        }
      }

      pdfPages.push(pdfPage);
    }

    return pdfPages;
  } catch (error) {
    console.error('PDF page splitting failed:', error);
    throw new Error('Failed to split PDF page-by-page.');
  }
}
