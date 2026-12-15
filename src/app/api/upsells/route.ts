import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { upsellCampaignSchema } from "@/lib/validations/cart-settings";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const search = req.nextUrl.searchParams.get("search") || "";
  const status = req.nextUrl.searchParams.get("status");
  const type = req.nextUrl.searchParams.get("type");
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
  );

  const mongoWhere = {
    shopId: auth.shopRecord!.id,
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(search ? { name: { contains: search } } : {}),
  };

  const [campaigns, total] = await Promise.all([
    prisma.upsellCampaign.findMany({
      where: mongoWhere,
      orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.upsellCampaign.count({ where: mongoWhere }),
  ]);

  return Response.json({
    campaigns,
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = upsellCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const campaign = await prisma.upsellCampaign.create({
    data: {
      shopId: auth.shopRecord!.id,
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      priority: parsed.data.priority,
      config: parsed.data.config,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
    },
  });

  return Response.json({ campaign }, { status: 201 });
}
