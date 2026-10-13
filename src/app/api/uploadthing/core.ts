import { createUploadthing, type FileRouter } from "uploadthing/next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const f = createUploadthing();

export const ourFileRouter = {
  // Configured with PDF max 8MB and Images max 4MB limits
  pdfAndImageUploader: f({
    image: { maxFileSize: "4MB", maxFileCount: 1 },
    pdf: { maxFileSize: "8MB", maxFileCount: 1 },
  })
    .middleware(async ({ req }) => {
      // Authenticate session on NextAuth
      const session = await getServerSession(authOptions);
      if (!session || !session.user) {
        throw new Error("Unauthorized");
      }
      
      const noteId = req.headers.get("x-note-id");
      if (!noteId) {
        throw new Error("Missing note ID header");
      }

      return { userId: session.user.id, noteId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Create Attachment record in DB with PENDING status
      if (!file.ufsUrl) {
        throw new Error("UploadThing did not return a CDN URL.");
      }

      const attachment = await prisma.attachment.create({
        data: {
          url: file.ufsUrl,
          fileName: file.name,
          mimeType: file.type,
          size: file.size,
          status: "PENDING",
          noteId: metadata.noteId,
        },
      });

      // Import dynamic background task runner and start parsing asynchronously
      const { runBackgroundPipeline } = require("@/lib/pipeline");
      runBackgroundPipeline(attachment.id, metadata.noteId);

      return { attachmentId: attachment.id, noteId: metadata.noteId };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
