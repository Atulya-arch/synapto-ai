import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const noteId = formData.get("noteId") as string;

    if (!file || !noteId) {
      return NextResponse.json({ error: "File and Note ID are required" }, { status: 400 });
    }

    // Verify note ownership
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    const uploadthingToken = process.env.UPLOADTHING_TOKEN;

    let fileUrl: string;

    if (uploadthingToken) {
      // ── Uploadthing CDN upload (Production) ─────────────────────────────────
      try {
        const { UTApi } = require("uploadthing/server");
        const utapi = new UTApi({ token: uploadthingToken });

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // UTApi expects a File-like object with name and type
        const uploadFile = new File([buffer], file.name, { type: file.type });
        const uploadResponse = await utapi.uploadFiles([uploadFile]);

        if (!uploadResponse?.[0]?.data?.ufsUrl) {
          throw new Error("Uploadthing did not return a valid URL");
        }

        fileUrl = uploadResponse[0].data.ufsUrl;
        console.log(`[upload] Uploaded to Uploadthing CDN: ${fileUrl}`);
      } catch (utErr) {
        console.error("Uploadthing upload failed, falling back to local disk:", utErr);
        fileUrl = await saveToLocalDisk(file);
      }
    } else {
      // ── Local disk fallback (Development without token) ──────────────────────
      fileUrl = await saveToLocalDisk(file);
    }

    // Save Attachment record in Prisma with PENDING status
    const attachment = await prisma.attachment.create({
      data: {
        url: fileUrl,
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
        status: "PENDING",
        noteId: noteId,
      },
    });

    return NextResponse.json({ success: true, attachment });
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

// ── Local disk helper ────────────────────────────────────────────────────────
async function saveToLocalDisk(file: File): Promise<string> {
  const { writeFile, mkdir } = await import("fs/promises");
  const { join } = await import("path");
  const { existsSync } = await import("fs");

  const uploadDir = join(process.cwd(), "public", "uploads");
  if (!existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true });
  }

  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const uniqueFileName = `${uniqueSuffix}-${sanitizedName}`;
  const filePath = join(uploadDir, uniqueFileName);

  const bytes = await file.arrayBuffer();
  await writeFile(filePath, Buffer.from(bytes));

  console.log(`[upload] Saved to local disk: /uploads/${uniqueFileName}`);
  return `/uploads/${uniqueFileName}`;
}
