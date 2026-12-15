import { NextRequest } from "next/server";
import prisma from "@/lib/db/prisma";
import { jsonNoStore } from "@/lib/api/http";
import { analyticsEventSchema } from "@/lib/validations/cart-settings";
import {
  collapseShopDomain,
  normalizeShopDomain,
  shopDomainFromSearchParams,
} from "@/lib/shopify/shop-record";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** App proxy: /apps/upcart/analytics → /api/public/analytics */
export async function POST(req: NextRequest) {
  const shopDomain = shopDomainFromSearchParams(req.nextUrl.searchParams);
  if (!shopDomain) {
    return jsonNoStore({ error: "Missing shop" }, 400);
  }

  const body = await req.json();
  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Invalid event" }, 400);
  }

  const shop = await collapseShopDomain(shopDomain);
  if (!shop || normalizeShopDomain(shop.shopDomain) !== shopDomain) {
    return jsonNoStore({ error: "Shop not found" }, 404);
  }

  await prisma.analyticsEvent.create({
    data: {
      shopId: shop.id,
      type: parsed.data.type,
      payload: parsed.data.payload as object | undefined,
      revenue: parsed.data.revenue || 0,
    },
  });

  return jsonNoStore({ ok: true });
}
