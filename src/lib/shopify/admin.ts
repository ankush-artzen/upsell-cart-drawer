import { Session } from "@shopify/shopify-api";
import shopify from "@/lib/shopify/initialize-context";

export async function adminGraphql<T = unknown>(
  session: Session,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const client = new shopify.clients.Graphql({ session });
  const response = await client.request(query, { variables });
  return response.data as T;
}

export async function ensureShopRecord(shopDomain: string) {
  const { default: prisma } = await import("@/lib/db/prisma");
  const { DEFAULT_CART_SETTINGS } = await import("@/lib/cart/defaults");

  const shop = await prisma.shop.upsert({
    where: { shopDomain },
    update: {
      isActive: true,
      uninstalledAt: null,
    },
    create: {
      shopDomain,
      appEnabled: false,
      cartSettings: {
        create: {
          settings: DEFAULT_CART_SETTINGS,
        },
      },
      billing: {
        create: {
          plan: "free",
          status: "active",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      },
    },
    include: {
      cartSettings: true,
      billing: true,
    },
  });

  return shop;
}
