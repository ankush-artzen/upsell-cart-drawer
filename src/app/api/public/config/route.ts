import { NextRequest } from "next/server";
import { getShopByDomain } from "@/lib/api/auth-helpers";
import { jsonNoStore } from "@/lib/api/http";
import { normalizeCartSettings } from "@/lib/cart/normalize";
import {
  normalizeShopDomain,
  shopDomainFromSearchParams,
} from "@/lib/shopify/shop-record";
import { withUpsellProducts } from "@/lib/shopify/upsell-products";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Public storefront config endpoint.
 * Exposed via Shopify App Proxy: /apps/upcart/config
 * The response is always for the requested shop only.
 */
export async function GET(req: NextRequest) {
  const shop = shopDomainFromSearchParams(req.nextUrl.searchParams);
  if (!shop) {
    return jsonNoStore({ error: "Missing shop" }, 400);
  }

  const record = await getShopByDomain(shop);
  if (!record || !record.isActive || normalizeShopDomain(record.shopDomain) !== shop) {
    return jsonNoStore({ enabled: false, shop });
  }

  const settings = normalizeCartSettings(record.cartSettings?.settings);
  const now = Date.now();

  const inSchedule = (startsAt?: Date | null, endsAt?: Date | null) => {
    if (startsAt && startsAt.getTime() > now) return false;
    if (endsAt && endsAt.getTime() < now) return false;
    return true;
  };

  const upsells = await withUpsellProducts(
    record.shopDomain,
    record.upsellCampaigns
      .filter((c) => inSchedule(c.startsAt, c.endsAt))
      .map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        type: campaign.type,
        config: campaign.config,
      })),
  );

  const rewards = record.rewardCampaigns
    .map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
      type: campaign.type,
      thresholdCents: campaign.thresholdCents,
      discountValue: campaign.discountValue,
      config: campaign.config,
    }))
    .sort(
      (a, b) =>
        ((a.config as { sortOrder?: number } | null)?.sortOrder || 0) -
          ((b.config as { sortOrder?: number } | null)?.sortOrder || 0) ||
        (a.thresholdCents || 0) - (b.thresholdCents || 0),
    );

  const freeGifts = record.freeGiftCampaigns
    .filter((c) => inSchedule(c.startsAt, c.endsAt))
    .map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
      giftProductId: campaign.giftProductId,
      giftVariantId: campaign.giftVariantId,
      minCartAmountCents: campaign.minCartAmountCents,
      requiredProductIds: campaign.requiredProductIds,
      requiredCollectionIds: campaign.requiredCollectionIds,
      maxGiftQuantity: campaign.maxGiftQuantity,
      autoAdd: campaign.autoAdd,
      autoRemove: campaign.autoRemove,
    }));

  const addons = record.productAddons.map((addon) => ({
    id: addon.id,
    name: addon.name,
    type: addon.type,
    productId: addon.productId,
    variantId: addon.variantId,
    title: addon.title,
    description: addon.description,
    imageUrl: addon.imageUrl,
    position: addon.position,
  }));

  const discountRules = record.discountRules.map((rule) => ({
    id: rule.id,
    title: rule.title,
    code: rule.code,
    description: rule.description,
    triggers: rule.triggers,
    reward: rule.reward,
  }));

  const announcementsOn =
    Boolean(settings.announcement.enabled) &&
    settings.modules.some(
      (mod) => mod.id === "announcements" && mod.enabled,
    );

  const announcements = announcementsOn
    ? record.announcements
    .filter((a) => inSchedule(a.startsAt, a.endsAt))
    .map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      backgroundColor: a.backgroundColor,
      textColor: a.textColor,
      fontSize: a.fontSize,
      icon: a.icon,
      countdownEnabled: a.countdownEnabled,
      countdownEndAt: a.countdownEndAt?.toISOString() || null,
      position: a.position,
    }))
    : [];

  // Legacy flat shape for theme drawer compatibility (threshold in cents)
  const legacy = {
    enabled: Boolean(record.appEnabled && settings.enabled),
    ui: {
      title: settings.title,
      position: settings.position,
      emptyMessage: settings.emptyState.message,
      checkoutText: settings.checkout.buttonText,
      continueShopping: settings.emptyState.ctaText,
    },
    freeShipping: {
      enabled: settings.freeShipping.enabled,
      threshold: settings.freeShipping.thresholdCents,
      progressMessage: settings.freeShipping.progressMessage.replace(
        /\{\{remaining\}\}/g,
        "{{ remaining }}",
      ),
      successMessage: settings.freeShipping.successMessage,
      barColor: settings.freeShipping.barColor,
    },
    announcement: settings.announcement,
    countdown: settings.countdown,
    emptyState: settings.emptyState,
    checkout: settings.checkout,
    upsell: settings.upsell,
    colors: settings.colors,
    design: settings.design,
  };

  return jsonNoStore({
    shop: record.shopDomain,
    enabled: Boolean(record.appEnabled && settings.enabled),
    settings,
    modules: settings.modules,
    stickyCart: settings.stickyCart,
    upsells,
    rewards,
    freeGifts,
    addons,
    announcements,
    discountRules,
    legacy,
    customCss: settings.customCss,
    customHtml: settings.customHtml,
  });
}
