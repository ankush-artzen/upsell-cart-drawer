import prisma from "@/lib/db/prisma";

export async function getDashboardMetrics(
  shopId: string,
  options?: { from?: Date; to?: Date },
) {
  const to = options?.to || new Date();
  const from =
    options?.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const dateFilter = { gte: from, lte: to };

  const [
    upsellRevenue,
    upsellConversions,
    upsellImpressions,
    upsellClicks,
    cartOpens,
    checkouts,
    rewardUnlocks,
    addonRevenue,
    activeUpsells,
    activeRewards,
    activeGifts,
    activeAddons,
    recentEvents,
    shop,
    topCampaigns,
    revenueEvents,
  ] = await Promise.all([
    prisma.analyticsEvent.aggregate({
      where: { shopId, type: "upsell_add", createdAt: dateFilter },
      _sum: { revenue: true },
    }),
    prisma.analyticsEvent.count({
      where: { shopId, type: "upsell_add", createdAt: dateFilter },
    }),
    prisma.analyticsEvent.count({
      where: { shopId, type: "upsell_impression", createdAt: dateFilter },
    }),
    prisma.analyticsEvent.count({
      where: { shopId, type: "upsell_click", createdAt: dateFilter },
    }),
    prisma.analyticsEvent.count({
      where: { shopId, type: "cart_open", createdAt: dateFilter },
    }),
    prisma.analyticsEvent.findMany({
      where: { shopId, type: "checkout", createdAt: dateFilter },
      select: { revenue: true, createdAt: true },
    }),
    prisma.analyticsEvent.count({
      where: { shopId, type: "reward_unlock", createdAt: dateFilter },
    }),
    prisma.analyticsEvent.aggregate({
      where: { shopId, type: "addon_add", createdAt: dateFilter },
      _sum: { revenue: true },
    }),
    prisma.upsellCampaign.count({ where: { shopId, status: "active" } }),
    prisma.rewardCampaign.count({ where: { shopId, status: "active" } }),
    prisma.freeGiftCampaign.count({ where: { shopId, status: "active" } }),
    prisma.productAddon.count({ where: { shopId, status: "active" } }),
    prisma.analyticsEvent.findMany({
      where: { shopId, createdAt: dateFilter },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.shop.findUnique({
      where: { id: shopId },
      include: { billing: true, cartSettings: true },
    }),
    prisma.upsellCampaign.findMany({
      where: { shopId },
      orderBy: [{ revenue: "desc" }, { conversions: "desc" }],
      take: 5,
    }),
    prisma.analyticsEvent.findMany({
      where: {
        shopId,
        type: { in: ["upsell_add", "addon_add", "checkout"] },
        createdAt: dateFilter,
      },
      select: { revenue: true, createdAt: true, type: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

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

  // Build daily revenue series
  const seriesMap = new Map<string, number>();
  for (const event of revenueEvents) {
    const day = event.createdAt.toISOString().slice(0, 10);
    seriesMap.set(day, (seriesMap.get(day) || 0) + (event.revenue || 0));
  }
  const revenueSeries = Array.from(seriesMap.entries()).map(([date, revenue]) => ({
    date,
    revenue,
  }));

  return {
    shopName: shop?.name || shop?.shopDomain || "your store",
    shopDomain: shop?.shopDomain || "",
    currencyCode: shop?.currencyCode || "USD",
    totalUpsellRevenue: upsellRevenue._sum.revenue || 0,
    totalUpsellConversions: upsellConversions,
    upsellImpressions,
    upsellClicks,
    upsellConversionRate: conversionRate,
    averageOrderValue,
    totalCartInteractions: cartOpens,
    rewardConversions: rewardUnlocks,
    addonRevenue: addonRevenue._sum.revenue || 0,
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
    recentActivity: recentEvents.map((event) => ({
      id: event.id,
      type: event.type,
      revenue: event.revenue,
      createdAt: event.createdAt.toISOString(),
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
