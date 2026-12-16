import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { recordSampleFlow } from "@/lib/analytics/record-event";

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const summary = await recordSampleFlow(auth.shopRecord!.id);
  return Response.json({ ok: true, ...summary });
}
