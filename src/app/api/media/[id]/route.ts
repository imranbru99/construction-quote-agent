import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadPath } from "@/lib/uploads";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required.", { status: 401 });
  const { id } = await context.params;
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  const full = asset?.storedName ? uploadPath(asset.storedName) : null;
  if (!asset || !full) return new NextResponse("Not found.", { status: 404 });
  try {
    const bytes = await readFile(full);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Disposition": `inline; filename="${asset.filename.replace(/"/g, "")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Not found.", { status: 404 });
  }
}
