import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { productAddonSchema } from "@/lib/validations/cart-settings";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.productAddon.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = productAddonSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid addon", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const addon = await prisma.productAddon.update({
    where: { id },
    data: {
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

  return Response.json({ addon });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.productAddon.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.productAddon.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
