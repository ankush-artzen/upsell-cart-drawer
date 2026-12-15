import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { announcementSchema } from "@/lib/validations/cart-settings";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.announcement.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid announcement", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const announcement = await prisma.announcement.update({
    where: { id },
    data: {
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

  return Response.json({ announcement });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.announcement.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.announcement.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
