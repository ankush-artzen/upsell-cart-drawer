import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { getDashboardMetrics } from "@/lib/analytics/dashboard";
import {
  clearDashboardTestEvents,
  recordAnalyticsEvent,
} from "@/lib/analytics/record-event";
import { analyticsEventSchema } from "@/lib/validations/cart-settings";
import { collapseShopDomain, normalizeShopDomain } from "@/lib/shopify/shop-record";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const fromParam = req.nextUrl.searchParams.get("from");
  const toParam = req.nextUrl.searchParams.get("to");
  const from = fromParam ? new Date(fromParam) : undefined;
  const to = toParam ? new Date(`${toParam}T23:59:59.999Z`) : undefined;

  const metrics = await getDashboardMetrics(auth.shopRecord!.id, { from, to });
  return Response.json({ metrics });
}

export async function POST(req: NextRequest) {
  const shopDomain = req.nextUrl.searchParams.get("shop");
  const body = await req.json();
  const parsed = analyticsEventSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid event" }, { status: 400 });
  }

  if (!shopDomain) {
    const auth = await requireShopSession(req);
    if ("error" in auth && auth.error) return auth.error;

    await recordAnalyticsEvent(auth.shopRecord!.id, {
      type: parsed.data.type,
      payload: parsed.data.payload,
      revenue: parsed.data.revenue,
    });

    return Response.json({ ok: true });
  }

  const shop = await collapseShopDomain(normalizeShopDomain(shopDomain));
  if (!shop) {
    return Response.json({ error: "Shop not found" }, { status: 404 });
  }

  await recordAnalyticsEvent(shop.id, {
    type: parsed.data.type,
    payload: parsed.data.payload,
    revenue: parsed.data.revenue,
  });

  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const removed = await clearDashboardTestEvents(auth.shopRecord!.id);
  return Response.json({ ok: true, removed });
}
