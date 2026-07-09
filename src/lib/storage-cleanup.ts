/**
 * Shared CDN + local file cleanup utilities.
 * Used by both the delete-attachment and note-delete routes.
 */

/**
 * Deletes a single file from either Uploadthing CDN or local disk.
 * Silently logs errors — never throws, so callers always continue cleanly.
 */
export async function deleteFileFromStorage(url: string): Promise<void> {
  if (!url) return;

  if (url.startsWith("http")) {
    // ── Uploadthing CDN ────────────────────────────────────────────────────
    try {
      const token = process.env.UPLOADTHING_TOKEN;
      if (!token) return;

      const { UTApi } = require("uploadthing/server");
      const utapi = new UTApi({ token });

      // Extract the file key — last segment of the URL
      // e.g. https://m245xmz6og.ufs.sh/f/AbCdEf123  →  AbCdEf123
      const fileKey = url.split("/").pop();
      if (!fileKey) return;

      await utapi.deleteFiles([fileKey]);
      console.log(`[storage] Deleted from Uploadthing CDN: ${fileKey}`);
    } catch (err) {
      console.error("[storage] Uploadthing CDN delete failed:", err);
    }
  } else {
    // ── Local disk ─────────────────────────────────────────────────────────
    try {
      const { join } = await import("path");
      const { existsSync, unlinkSync } = await import("fs");

      const filePath = join(process.cwd(), "public", url);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
        console.log(`[storage] Deleted from local disk: ${filePath}`);
      }
    } catch (err) {
      console.error("[storage] Local file delete failed:", err);
    }
  }
}

/**
 * Deletes multiple files from storage concurrently.
 */
export async function deleteFilesFromStorage(urls: string[]): Promise<void> {
  await Promise.all(urls.map(deleteFileFromStorage));
}
