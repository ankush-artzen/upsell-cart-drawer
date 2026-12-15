import { Session as ShopifySession } from "@shopify/shopify-api";
import prisma from "@/lib/db/prisma";

const apiKey = process.env.SHOPIFY_API_KEY || "";

export async function storeSession(session: ShopifySession) {
  const user = session.onlineAccessInfo?.associated_user;

  await prisma.session.upsert({
    where: { id: session.id },
    update: {
      shop: session.shop,
      accessToken: session.accessToken || "",
      scope: session.scope,
      expires: session.expires,
      isOnline: session.isOnline,
      state: session.state,
      apiKey,
      refreshToken: session.refreshToken,
      refreshTokenExpires: session.refreshTokenExpires,
      userId: user?.id ? String(user.id) : undefined,
      firstName: user?.first_name,
      lastName: user?.last_name,
      email: user?.email,
      accountOwner: user?.account_owner,
      locale: user?.locale,
      collaborator: user?.collaborator,
      emailVerified: user?.email_verified,
    },
    create: {
      id: session.id,
      shop: session.shop,
      accessToken: session.accessToken || "",
      scope: session.scope,
      expires: session.expires,
      isOnline: session.isOnline,
      state: session.state,
      apiKey,
      refreshToken: session.refreshToken,
      refreshTokenExpires: session.refreshTokenExpires,
      userId: user?.id ? String(user.id) : undefined,
      firstName: user?.first_name,
      lastName: user?.last_name,
      email: user?.email,
      accountOwner: user?.account_owner,
      locale: user?.locale,
      collaborator: user?.collaborator,
      emailVerified: user?.email_verified,
    },
  });
}

export async function loadSession(id: string) {
  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return undefined;
  return toShopifySession(session);
}

export async function deleteSession(id: string) {
  await prisma.session.deleteMany({ where: { id } });
}

export async function deleteSessions(ids: string[]) {
  await prisma.session.deleteMany({ where: { id: { in: ids } } });
}

export async function findSessionsByShop(shop: string) {
  const sessions = await prisma.session.findMany({
    where: { shop, apiKey },
  });
  return sessions.map(toShopifySession);
}

export async function cleanUpShopSessions(shop: string) {
  await prisma.session.deleteMany({ where: { shop } });
}

function toShopifySession(session: {
  id: string;
  shop: string;
  state: string;
  isOnline: boolean;
  scope: string | null;
  expires: Date | null;
  accessToken: string;
  refreshToken: string | null;
  refreshTokenExpires: Date | null;
}) {
  return new ShopifySession({
    id: session.id,
    shop: session.shop,
    state: session.state,
    isOnline: session.isOnline,
    scope: session.scope || undefined,
    expires: session.expires || undefined,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken || undefined,
    refreshTokenExpires: session.refreshTokenExpires || undefined,
  });
}
