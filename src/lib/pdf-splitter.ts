// PDF parsing using pdfjs-dist (pure Node/ESM implementation)
// pdfjs-dist is marked as serverExternalPackages in next.config.ts so it is
// never bundled by Turbopack — it is loaded natively at runtime.

import path from 'path';

export interface PdfPage {
  pageIndex: number;
  text: string;
  isSearchable: boolean;
}

/**
 * Parses a PDF file buffer page-by-page.
 * Automatically classifies each page as searchable or image-heavy.
 * @param buffer - The PDF file binary buffer
 */
export async function parsePdfPages(buffer: Buffer): Promise<PdfPage[]> {
  try {
    // Dynamic ESM import — works because pdfjs-dist is excluded from bundling
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs' as any);

    // Resolve the worker file path on disk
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
      pdfPages.push({
        pageIndex: i,
        text: cleanText,
        isSearchable: cleanText.length > 50,
      });
    }

    return pdfPages;
  } catch (error) {
    console.error('PDF page splitting failed:', error);
    throw new Error('Failed to split PDF page-by-page.');
  }
}
