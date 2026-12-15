import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { discountRuleSchema } from "@/lib/validations/discounts";
import { syncRuleDiscount } from "@/lib/shopify/discounts";

const defaultSettings = {
  productDiscounts: false,
  orderDiscounts: false,
  shippingDiscounts: false,
};

function errorMessage(error: { issues: Array<{ message: string }> }) {
  return error.issues[0]?.message || "Invalid discount";
}

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const shopId = auth.shopRecord!.id;
  const [rules, settings] = await Promise.all([
    prisma.discountRule.findMany({
      where: { shopId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.discountSettings.findUnique({ where: { shopId } }),
  ]);

  return Response.json({
    rules,
    settings: settings
      ? {
          productDiscounts: settings.productDiscounts,
          orderDiscounts: settings.orderDiscounts,
          shippingDiscounts: settings.shippingDiscounts,
        }
      : defaultSettings,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = discountRuleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: errorMessage(parsed.error) }, { status: 400 });
  }

  const shopId = auth.shopRecord!.id;
  const data = parsed.data;
  const existing = await prisma.discountRule.findMany({
    where: { shopId },
    select: { code: true },
  });
  if (
    existing.some((rule) => rule.code.toLowerCase() === data.code.toLowerCase())
  ) {
    return Response.json(
      { error: "A discount with that code already exists" },
      { status: 409 },
    );
  }

  const settings =
    (await prisma.discountSettings.findUnique({ where: { shopId } })) ||
    defaultSettings;

  let shopifyDiscountId: string | null = null;
  if (data.status === "active") {
    try {
      shopifyDiscountId = await syncRuleDiscount(auth.session!, {
        title: data.title,
        code: data.code,
        description: data.description,
        triggers: data.triggers,
        reward: data.reward,
        combinesWith: {
          productDiscounts: settings.productDiscounts,
          orderDiscounts: settings.orderDiscounts,
          shippingDiscounts: settings.shippingDiscounts,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not publish the discount";
      return Response.json({ error: message }, { status: 502 });
    }
  }

  const rule = await prisma.discountRule.create({
    data: {
      shopId,
      title: data.title,
      code: data.code,
      description: data.description,
      status: data.status,
      triggers: data.triggers,
      reward: data.reward,
      shopifyDiscountId,
    },
  });

  return Response.json({ rule }, { status: 201 });
}
