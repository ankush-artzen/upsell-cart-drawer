import prisma from "@/lib/db/prisma";

const DASHBOARD_TEST_SOURCE = "dashboard_test";

type AnalyticsInput = {
  type: string;
  payload?: Record<string, unknown>;
  revenue?: number;
};

function payloadRecord(payload: unknown) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }
  return payload as Record<string, unknown>;
}

export function isDashboardTestPayload(payload: unknown) {
  return payloadRecord(payload)?.source === DASHBOARD_TEST_SOURCE;
}

export function analyticsEventSource(payload: unknown) {
  const source = payloadRecord(payload)?.source;
  return typeof source === "string" && source ? source : "storefront";
}

export async function recordAnalyticsEvent(
  shopId: string,
  event: AnalyticsInput,
) {
  const revenue = event.revenue || 0;
  await prisma.analyticsEvent.create({
    data: {
      shopId,
      type: event.type,
      payload: event.payload as object | undefined,
      revenue,
    },
  });

  const campaignId = event.payload?.campaignId;
  if (typeof campaignId !== "string" || !campaignId) return;

  if (event.type === "upsell_impression") {
    await prisma.upsellCampaign.updateMany({
      where: { id: campaignId, shopId },
      data: { impressions: { increment: 1 } },
    });
  }

  if (event.type === "upsell_add") {
    await prisma.upsellCampaign.updateMany({
      where: { id: campaignId, shopId },
      data: {
        conversions: { increment: 1 },
        revenue: { increment: revenue },
      },
    });
  }
}

export async function clearDashboardTestEvents(shopId: string) {
  const recent = await prisma.analyticsEvent.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: { id: true, payload: true },
  });
  const ids = recent
    .filter((event) => isDashboardTestPayload(event.payload))
    .map((event) => event.id);

  if (!ids.length) return 0;
  const result = await prisma.analyticsEvent.deleteMany({
    where: { shopId, id: { in: ids } },
  });
  return result.count;
}

export async function recordSampleFlow(shopId: string) {
  const payload = { source: DASHBOARD_TEST_SOURCE };
  const steps: AnalyticsInput[] = [
    { type: "cart_open", payload: { ...payload, itemCount: 1 } },
    { type: "upsell_impression", payload },
    { type: "upsell_click", payload },
    { type: "upsell_add", payload, revenue: 24 },
    { type: "checkout", payload: { ...payload, itemCount: 2 }, revenue: 64 },
  ];

  for (const step of steps) {
    await recordAnalyticsEvent(shopId, step);
  }

  return {
    recorded: steps.length,
    upsellRevenue: 24,
    averageOrderValue: 64,
  };
}
