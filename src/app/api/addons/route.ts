import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { productAddonSchema } from "@/lib/validations/cart-settings";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const addons = await prisma.productAddon.findMany({
    where: { shopId: auth.shopRecord!.id },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });

  return Response.json({ addons });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = productAddonSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid addon", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const addon = await prisma.productAddon.create({
    data: {
      shopId: auth.shopRecord!.id,
      name: data.name,
      type: data.type,
      status: data.status,
      productId: data.productId,
      variantId: data.variantId,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl || null,
      position: data.position,
      sortOrder: data.sortOrder,
    },
  });

  return Response.json({ addon }, { status: 201 });
}
