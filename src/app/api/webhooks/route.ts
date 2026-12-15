import { NextRequest } from "next/server";
import shopify from "@/lib/shopify/initialize-context";
import prisma from "@/lib/db/prisma";
import { cleanUpShopSessions } from "@/lib/db/session-storage";
import { normalizeShopDomain } from "@/lib/shopify/shop-record";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const validation = (await shopify.webhooks.validate({
      rawBody,
      rawRequest: req,
    })) as {
      valid: boolean;
      topic?: string;
      domain?: string;
    };

    if (!validation.valid) {
      return new Response("Invalid webhook", { status: 401 });
    }

    const topic = validation.topic || "";
    const shop = normalizeShopDomain(validation.domain || "");

    switch (topic) {
      case "APP_UNINSTALLED":
      case "app/uninstalled": {
        if (!shop) break;
        await cleanUpShopSessions(shop);
        await prisma.shop.updateMany({
          where: { shopDomain: shop },
          data: {
            isActive: false,
            appEnabled: false,
            uninstalledAt: new Date(),
          },
        });
        break;
      }
      case "APP_SCOPES_UPDATE":
      case "app/scopes_update": {
        // Scopes are managed via Shopify managed installation + token exchange.
        break;
      }
      case "CUSTOMERS_DATA_REQUEST":
      case "customers/data_request":
      case "CUSTOMERS_REDACT":
      case "customers/redact":
      case "SHOP_REDACT":
      case "shop/redact": {
        // GDPR compliance hooks — extend with data export/deletion as needed.
        break;
      }
      default:
        console.log(`Unhandled webhook topic: ${topic}`);
    }

    return new Response(null, { status: 200 });
  } catch (error) {
    console.error("Webhook error", error);
    return new Response("Webhook error", { status: 500 });
  }
}
