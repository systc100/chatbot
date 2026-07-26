import { prisma } from "@/lib/prisma";

/** 当前对客户可见的已发布公告 */
export async function getActiveAnnouncements() {
  const now = new Date();
  const rows = await prisma.announcement.findMany({
    where: {
      status: "published",
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { updatedAt: "desc" },
  });
  return rows;
}
