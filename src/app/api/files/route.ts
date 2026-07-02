import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { newId, saveFile } from "@/lib/store";

const MAX_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(req: NextRequest) {
  const { user, error } = await requireRole();
  if (error) return error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "未收到文件" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "文件超过 25MB 限制" }, { status: 413 });
  }
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  if (!isImage && !isVideo) {
    return NextResponse.json({ error: "仅支持图片或视频文件" }, { status: 415 });
  }

  const id = newId("file");
  saveFile({
    id,
    fileName: file.name,
    mimeType: file.type,
    ownerId: user.id,
    data: Buffer.from(await file.arrayBuffer()),
  });

  return NextResponse.json({
    id,
    url: `/api/files/${id}`,
    fileName: file.name,
    mimeType: file.type,
    fileSize: file.size,
    fileType: isImage ? "image" : "video",
    uploadedBy: user.id,
  });
}
