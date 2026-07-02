import { NextRequest, NextResponse } from "next/server";
import { getFile } from "@/lib/store";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = getFile(id);
  if (!file) {
    return NextResponse.json({ error: "文件不存在" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
