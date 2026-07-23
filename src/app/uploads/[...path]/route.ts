import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export async function GET(
  _req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const rel = params.path.join("/");
  if (rel.includes("..")) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const root = process.env.UPLOAD_DIR || "./uploads";
  const full = path.join(root, rel);
  try {
    const data = await readFile(full);
    const ext = path.extname(full).toLowerCase();
    const type =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
          ? "image/png"
          : ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : "application/octet-stream";
    return new NextResponse(data, {
      headers: { "Content-Type": type },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
