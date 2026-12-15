import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db/prisma";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";

const shopInclude = {
  cartSettings: true,
  billing: true,
} satisfies Prisma.ShopInclude;

const countSelect = {
  upsellCampaigns: true,
  rewardCampaigns: true,
  freeGiftCampaigns: true,
  productAddons: true,
  announcements: true,
  discountRules: true,
  analyticsEvents: true,
} satisfies Prisma.ShopCountOutputTypeSelect;

export function normalizeShopDomain(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split("?")[0];
}

/** One shop param, after normalization. Conflicting values are rejected. */
export function shopDomainFromSearchParams(params: URLSearchParams) {
  const values = [
    ...new Set(
      params
        .getAll("shop")
        .map((value) => normalizeShopDomain(value))
        .filter(Boolean),
    ),
  ];
  if (values.length !== 1) return null;
  return values[0];
}

function activityScore(shop: {
  appEnabled: boolean;
  _count: {
    upsellCampaigns: number;
    rewardCampaigns: number;
    freeGiftCampaigns: number;
    productAddons: number;
    announcements: number;
    discountRules: number;
    analyticsEvents: number;
  };
  cartSettings: { settings: Prisma.JsonValue } | null;
}) {
  const counts = shop._count;
  let score = shop.appEnabled ? 1000 : 0;
  score += counts.upsellCampaigns * 20;
  score += counts.rewardCampaigns * 20;
  score += counts.freeGiftCampaigns * 20;
  score += counts.productAddons * 20;
  score += counts.announcements * 20;
  score += counts.discountRules * 20;
  score += Math.min(counts.analyticsEvents, 50);
  if (shop.cartSettings) score += 5;
  return score;
}

async function mergeShop(fromId: string, toId: string) {
  if (fromId === toId) return;

  await prisma.upsellCampaign.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });
  await prisma.rewardCampaign.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });
  await prisma.freeGiftCampaign.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });
  await prisma.productAddon.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });
  await prisma.announcement.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });
  await prisma.analyticsEvent.updateMany({
    where: { shopId: fromId },
    data: { shopId: toId },
  });

  const rules = await prisma.discountRule.findMany({ where: { shopId: fromId } });
  for (const rule of rules) {
    const clash = await prisma.discountRule.findFirst({
      where: { shopId: toId, code: rule.code },
    });
    if (clash) {
      await prisma.discountRule.delete({ where: { id: rule.id } });
    } else {
      await prisma.discountRule.update({
        where: { id: rule.id },
        data: { shopId: toId },
      });
    }
  }

  await mergeCartSettings(fromId, toId);
  await mergeBilling(fromId, toId);
  await mergeDiscountSettings(fromId, toId);
  await prisma.shop.delete({ where: { id: fromId } });
}

async function mergeCartSettings(fromId: string, toId: string) {
  const [from, to] = await Promise.all([
    prisma.cartSettings.findUnique({ where: { shopId: fromId } }),
    prisma.cartSettings.findUnique({ where: { shopId: toId } }),
  ]);
  if (!from) return;
  if (!to) {
    await prisma.cartSettings.update({
      where: { id: from.id },
      data: { shopId: toId },
    });
    return;
  }
  if (from.updatedAt > to.updatedAt) {
    await prisma.cartSettings.update({
      where: { id: to.id },
      data: { settings: from.settings as Prisma.InputJsonValue },
    });
  }
  await prisma.cartSettings.delete({ where: { id: from.id } });
}

async function mergeBilling(fromId: string, toId: string) {
  const [from, to] = await Promise.all([
    prisma.billingSubscription.findUnique({ where: { shopId: fromId } }),
    prisma.billingSubscription.findUnique({ where: { shopId: toId } }),
  ]);
  if (!from) return;
  if (!to) {
    await prisma.billingSubscription.update({
      where: { id: from.id },
      data: { shopId: toId },
    });
    return;
  }
  const fromPaid = from.plan !== "free";
  const toPaid = to.plan !== "free";
  const useFrom =
    (fromPaid && !toPaid) ||
    (fromPaid === toPaid && from.updatedAt > to.updatedAt);
  if (useFrom) {
    await prisma.billingSubscription.update({
      where: { id: to.id },
      data: {
        plan: from.plan,
        status: from.status,
        shopifySubscriptionId: from.shopifySubscriptionId,
        trialEndsAt: from.trialEndsAt,
        currentPeriodEnd: from.currentPeriodEnd,
      },
    });
  }
  await prisma.billingSubscription.delete({ where: { id: from.id } });
}

async function mergeDiscountSettings(fromId: string, toId: string) {
  const [from, to] = await Promise.all([
    prisma.discountSettings.findUnique({ where: { shopId: fromId } }),
    prisma.discountSettings.findUnique({ where: { shopId: toId } }),
  ]);
  if (!from) return;
  if (!to) {
    await prisma.discountSettings.update({
      where: { id: from.id },
      data: { shopId: toId },
    });
    return;
  }
  if (from.updatedAt > to.updatedAt) {
    await prisma.discountSettings.update({
      where: { id: to.id },
      data: {
        productDiscounts: from.productDiscounts,
        orderDiscounts: from.orderDiscounts,
        shippingDiscounts: from.shippingDiscounts,
      },
    });
  }
  await prisma.discountSettings.delete({ where: { id: from.id } });
}

/**
 * Returns the single shop row for a domain.
 * If a race created two rows, their data is merged into the row that already has settings.
 */
export async function collapseShopDomain(shopDomain: string) {
  const domain = normalizeShopDomain(shopDomain);
  if (!domain) return null;

  const shops = await prisma.shop.findMany({
    where: { shopDomain: domain },
    orderBy: { createdAt: "asc" },
    include: shopInclude,
  });
  if (shops.length <= 1) return shops[0] ?? null;

  const detailed = await prisma.shop.findMany({
    where: { shopDomain: domain },
    orderBy: { createdAt: "asc" },
    include: {
      ...shopInclude,
      _count: { select: countSelect },
    },
  });
  const ranked = [...detailed].sort((a, b) => {
    const diff = activityScore(b) - activityScore(a);
    if (diff !== 0) return diff;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
  const keep = ranked[0];
  for (const extra of ranked.slice(1)) {
    try {
      await mergeShop(extra.id, keep.id);
    } catch (error) {
      console.error("Could not merge duplicate shop", extra.id, error);
    }
  }

  return prisma.shop.findUnique({
    where: { id: keep.id },
    include: shopInclude,
  });
}

export async function ensureShopRecord(shopDomain: string) {
  const domain = normalizeShopDomain(shopDomain);
  if (!domain) throw new Error("Missing shop");
  let shop = await collapseShopDomain(domain);

  if (!shop) {
    try {
      shop = await prisma.shop.create({
        data: {
          shopDomain: domain,
          appEnabled: false,
          cartSettings: {
            create: {
              settings: DEFAULT_CART_SETTINGS,
            },
          },
          billing: {
            create: {
              plan: "free",
              status: "active",
              trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            },
          },
        },
        include: shopInclude,
      });
    } catch (error) {
      shop = await collapseShopDomain(domain);
      if (!shop) throw error;
    }
  }

  return prisma.shop.update({
    where: { id: shop.id },
    data: {
      isActive: true,
      uninstalledAt: null,
    },
    include: shopInclude,
  });
}
