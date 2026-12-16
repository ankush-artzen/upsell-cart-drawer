import prisma from "@/lib/db/prisma";
import { isDashboardTestPayload, analyticsEventSource } from "@/lib/analytics/record-event";

export async function getDashboardMetrics(
  shopId: string,
  options?: { from?: Date; to?: Date },
) {
  const to = options?.to || new Date();
  const from =
    options?.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const dateFilter = { gte: from, lte: to };

  const [events, activeUpsells, activeRewards, activeGifts, activeAddons, shop, topCampaigns] =
    await Promise.all([
      prisma.analyticsEvent.findMany({
        where: { shopId, createdAt: dateFilter },
        orderBy: { createdAt: "desc" },
      }),
      prisma.upsellCampaign.count({ where: { shopId, status: "active" } }),
      prisma.rewardCampaign.count({ where: { shopId, status: "active" } }),
      prisma.freeGiftCampaign.count({ where: { shopId, status: "active" } }),
      prisma.productAddon.count({ where: { shopId, status: "active" } }),
      prisma.shop.findUnique({
        where: { id: shopId },
        include: { billing: true, cartSettings: true },
      }),
      prisma.upsellCampaign.findMany({
        where: { shopId },
        orderBy: [{ revenue: "desc" }, { conversions: "desc" }],
        take: 5,
      }),
    ]);

  const liveEvents = events.filter(
    (event) => !isDashboardTestPayload(event.payload),
  );
  const countType = (type: string) =>
    liveEvents.filter((event) => event.type === type).length;
  const sumRevenue = (type: string) =>
    liveEvents.reduce(
      (sum, event) =>
        event.type === type ? sum + (event.revenue || 0) : sum,
      0,
    );

  const upsellConversions = countType("upsell_add");
  const upsellImpressions = countType("upsell_impression");
  const upsellClicks = countType("upsell_click");
  const cartOpens = countType("cart_open");
  const checkouts = liveEvents.filter((event) => event.type === "checkout");
  const rewardUnlocks = countType("reward_unlock");
  const checkoutTotal = checkouts.reduce(
    (sum, event) => sum + (event.revenue || 0),
    0,
  );
  const averageOrderValue =
    checkouts.length > 0 ? checkoutTotal / checkouts.length : 0;
  const conversionRate =
    upsellImpressions > 0 ? (upsellConversions / upsellImpressions) * 100 : 0;

  const settings = shop?.cartSettings?.settings as
    | { enabled?: boolean; publishedAt?: string | null }
    | null
    | undefined;
  const cartRecord = shop?.cartSettings;
  const designSaved = Boolean(
    settings?.publishedAt ||
      (cartRecord &&
        cartRecord.updatedAt.getTime() - cartRecord.createdAt.getTime() > 5000),
  );

  const revenueEvents = liveEvents.filter((event) =>
    event.type === "upsell_add" ||
    event.type === "addon_add" ||
    event.type === "checkout",
  );
  const seriesMap = new Map<string, number>();
  for (const event of revenueEvents) {
    const day = event.createdAt.toISOString().slice(0, 10);
    seriesMap.set(day, (seriesMap.get(day) || 0) + (event.revenue || 0));
  }
  const revenueSeries = Array.from(seriesMap.entries())
    .map(([date, revenue]) => ({ date, revenue }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    shopName: shop?.name || shop?.shopDomain || "your store",
    shopDomain: shop?.shopDomain || "",
    currencyCode: shop?.currencyCode || "USD",
    totalUpsellRevenue: sumRevenue("upsell_add"),
    totalUpsellConversions: upsellConversions,
    upsellImpressions,
    upsellClicks,
    upsellConversionRate: conversionRate,
    averageOrderValue,
    totalCartInteractions: cartOpens,
    rewardConversions: rewardUnlocks,
    addonRevenue: sumRevenue("addon_add"),
    activeUpsellCampaigns: activeUpsells,
    activeRewardCampaigns: activeRewards,
    activeGiftCampaigns: activeGifts,
    activeAddons,
    activeCampaigns: activeUpsells + activeRewards + activeGifts,
    appEnabled: Boolean(settings?.enabled && shop?.appEnabled),
    publishedAt: settings?.publishedAt || null,
    revenueSeries,
    topCampaigns: topCampaigns.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      status: c.status,
      impressions: c.impressions,
      conversions: c.conversions,
      revenue: c.revenue,
    })),
    sampleEventCount: events.filter((event) =>
      isDashboardTestPayload(event.payload),
    ).length,
    recentActivity: events.slice(0, 10).map((event) => ({
      id: event.id,
      type: event.type,
      revenue: event.revenue,
      createdAt: event.createdAt.toISOString(),
      source: analyticsEventSource(event.payload),
    })),
    checklist: {
      appEnabled: Boolean(shop?.appEnabled),
      themeEmbedded: designSaved,
      hasUpsell: activeUpsells > 0,
      hasReward: activeRewards > 0,
      storefrontPreviewed: Boolean(shop?.storefrontPreviewedAt),
      billingReady: Boolean(shop?.billing),
    },
    range: { from: from.toISOString(), to: to.toISOString() },
  };
}
