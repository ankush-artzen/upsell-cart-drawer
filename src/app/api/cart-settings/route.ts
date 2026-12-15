import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { jsonNoStore } from "@/lib/api/http";
import { cartSettingsSchema } from "@/lib/validations/cart-settings";
import { normalizeCartSettings } from "@/lib/cart/normalize";
import { sanitizeHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const settings = normalizeCartSettings(
    auth.shopRecord!.cartSettings?.settings,
  );

  return jsonNoStore({
    settings,
    appEnabled: auth.shopRecord!.appEnabled,
    shop: {
      domain: auth.shopRecord!.shopDomain,
      name: auth.shopRecord!.name,
      currencyCode: auth.shopRecord!.currencyCode,
    },
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const normalized = normalizeCartSettings(body.settings);
  const parsed = cartSettingsSchema.safeParse({
    ...normalized,
    customHtml: sanitizeHtml(normalized.customHtml || ""),
  });
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid settings", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const appEnabled =
    typeof body.appEnabled === "boolean"
      ? body.appEnabled
      : auth.shopRecord!.appEnabled;

  await prisma.shop.update({
    where: { id: auth.shopRecord!.id },
    data: { appEnabled },
  });

  const cartSettings = await prisma.cartSettings.upsert({
    where: { shopId: auth.shopRecord!.id },
    update: { settings: parsed.data },
    create: {
      shopId: auth.shopRecord!.id,
      settings: parsed.data,
    },
  });

  return jsonNoStore({
    settings: normalizeCartSettings(cartSettings.settings),
    appEnabled,
    shop: {
      domain: auth.shopRecord!.shopDomain,
    },
  });
}
