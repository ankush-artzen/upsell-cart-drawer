import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { announcementSchema } from "@/lib/validations/cart-settings";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const announcements = await prisma.announcement.findMany({
    where: { shopId: auth.shopRecord!.id },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });

  return Response.json({ announcements });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid announcement", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const announcement = await prisma.announcement.create({
    data: {
      shopId: auth.shopRecord!.id,
      title: data.title,
      message: data.message,
      backgroundColor: data.backgroundColor,
      textColor: data.textColor,
      fontSize: data.fontSize,
      icon: data.icon,
      countdownEnabled: data.countdownEnabled,
      countdownEndAt: data.countdownEndAt
        ? new Date(data.countdownEndAt)
        : null,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      position: data.position,
      status: data.status,
      sortOrder: data.sortOrder,
    },
  });

  return Response.json({ announcement }, { status: 201 });
}
