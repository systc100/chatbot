import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  displayType: z.enum(["banner", "popup", "both"]).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const data: Record<string, unknown> = { ...parsed.data };
  if ("startsAt" in parsed.data) {
    data.startsAt = parsed.data.startsAt ? new Date(parsed.data.startsAt) : null;
  }
  if ("endsAt" in parsed.data) {
    data.endsAt = parsed.data.endsAt ? new Date(parsed.data.endsAt) : null;
  }

  try {
    const row = await prisma.announcement.update({
      where: { id: params.id },
      data,
    });
    return jsonOk(row);
  } catch {
    return jsonError("公告不存在", 404);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  try {
    await prisma.announcement.delete({ where: { id: params.id } });
    return jsonOk({ ok: true });
  } catch {
    return jsonError("公告不存在", 404);
  }
}
