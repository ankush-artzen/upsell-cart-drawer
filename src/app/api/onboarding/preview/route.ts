import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { jsonNoStore } from "@/lib/api/http";
import prisma from "@/lib/db/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const shop = await prisma.shop.update({
    where: { id: auth.shopRecord!.id },
    data: { storefrontPreviewedAt: new Date() },
    select: { shopDomain: true, storefrontPreviewedAt: true },
  });

  return jsonNoStore({
    shop: shop.shopDomain,
    storefrontPreviewedAt: shop.storefrontPreviewedAt,
  });
}
