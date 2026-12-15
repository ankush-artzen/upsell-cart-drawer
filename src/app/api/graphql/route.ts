import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { adminGraphql } from "@/lib/shopify/admin";
import { unauthorizedResponse } from "@/lib/shopify/verify";

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  try {
    const body = await req.json();
    const query = body.query as string;
    const variables = body.variables as Record<string, unknown> | undefined;

    if (!query) {
      return Response.json({ error: "Missing query" }, { status: 400 });
    }

    const data = await adminGraphql(auth.session!, query, variables);
    return Response.json({ data });
  } catch (error) {
    console.error(error);
    return unauthorizedResponse();
  }
}
