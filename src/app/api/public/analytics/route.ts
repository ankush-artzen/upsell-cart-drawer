import { NextRequest } from "next/server";
import prisma from "@/lib/db/prisma";
import { analyticsEventSchema } from "@/lib/validations/cart-settings";

/** App proxy: /apps/upcart/analytics → /api/public/analytics */
export async function POST(req: NextRequest) {
  const shopDomain = req.nextUrl.searchParams.get("shop");
  if (!shopDomain) {
    return Response.json({ error: "Missing shop" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid event" }, { status: 400 });
  }

  const shop = await prisma.shop.findUnique({ where: { shopDomain } });
  if (!shop) {
    return Response.json({ error: "Shop not found" }, { status: 404 });
  }

  await prisma.analyticsEvent.create({
    data: {
      shopId: shop.id,
      type: parsed.data.type,
      payload: parsed.data.payload as object | undefined,
      revenue: parsed.data.revenue || 0,
    },
  });

  return Response.json({ ok: true });
}
