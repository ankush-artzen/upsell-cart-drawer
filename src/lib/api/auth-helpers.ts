import { NextRequest } from "next/server";
import { unauthorizedResponse, verifyRequest } from "@/lib/shopify/verify";
import { ensureShopRecord } from "@/lib/shopify/admin";
import prisma from "@/lib/db/prisma";

export async function requireShopSession(req: NextRequest) {
  try {
    const { shop, session } = await verifyRequest(req, false);
    const shopRecord = await ensureShopRecord(shop);
    return { shop, session, shopRecord };
  } catch (error) {
    console.error("Auth failed", error);
    return { error: unauthorizedResponse() };
  }
}

export async function getShopByDomain(shopDomain: string) {
  return prisma.shop.findUnique({
    where: { shopDomain },
    include: {
      cartSettings: true,
      upsellCampaigns: {
        where: { status: "active" },
        orderBy: { priority: "desc" },
      },
      rewardCampaigns: {
        where: { status: "active" },
      },
      freeGiftCampaigns: {
        where: { status: "active" },
        orderBy: { priority: "desc" },
      },
      productAddons: {
        where: { status: "active" },
        orderBy: { sortOrder: "asc" },
      },
      announcements: {
        where: { status: "active" },
        orderBy: { sortOrder: "asc" },
      },
      discountRules: {
        where: { status: "active" },
        orderBy: { updatedAt: "desc" },
      },
    },
  });
}
