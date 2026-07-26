import { getServerSession } from "next-auth";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  displayType: z.enum(["banner", "popup", "both"]).default("banner"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const rows = await prisma.announcement.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return jsonOk(rows);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") return jsonError("无权限", 403);
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError("参数错误");

  const row = await prisma.announcement.create({
    data: {
      title: parsed.data.title,
      content: parsed.data.content,
      displayType: parsed.data.displayType,
      status: parsed.data.status,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      createdById: session.user.id,
    },
  });
  return jsonOk(row);
}
