import { RequestedTokenType, Session } from "@shopify/shopify-api";
import shopify from "@/lib/shopify/initialize-context";
import { findSessionsByShop, storeSession } from "@/lib/db/session-storage";

export async function verifyRequest(
  req: Request,
  online = false,
): Promise<{ shop: string; session: Session }> {
  const authHeader = req.headers.get("authorization");
  const bearerPresent = authHeader?.startsWith("Bearer ");
  const sessionToken = authHeader?.replace("Bearer ", "");

  if (!bearerPresent || !sessionToken) {
    throw new Error("Missing session token");
  }

  return handleSessionToken(sessionToken, online, true);
}

export async function tokenExchange({
  shop,
  sessionToken,
  online = false,
  store = false,
}: {
  shop: string;
  sessionToken: string;
  online?: boolean;
  store?: boolean;
}): Promise<Session> {
  const response = await shopify.auth.tokenExchange({
    shop,
    sessionToken,
    requestedTokenType: online
      ? RequestedTokenType.OnlineAccessToken
      : RequestedTokenType.OfflineAccessToken,
    expiring: true,
  });

  const { session } = response;
  if (store) {
    await storeSession(session);
  }
  return session;
}

function usableOfflineSession(sessions: Session[]) {
  const now = Date.now() + 30_000;
  return sessions.find((session) => {
    if (session.isOnline || !session.accessToken) return false;
    if (!session.expires) return true;
    return session.expires.getTime() > now;
  });
}

export async function handleSessionToken(
  sessionToken: string,
  online = false,
  store = false,
): Promise<{ shop: string; session: Session }> {
  const payload = await shopify.session.decodeSessionToken(sessionToken);
  const shop = payload.dest.replace("https://", "");

  if (!online) {
    const stored = usableOfflineSession(await findSessionsByShop(shop));
    if (stored) return { shop, session: stored };
  }

  try {
    const session = await tokenExchange({ shop, sessionToken, online, store });
    return { shop, session };
  } catch (error) {
    if (!online) {
      const stored = usableOfflineSession(await findSessionsByShop(shop));
      if (stored) return { shop, session: stored };
    }
    throw error;
  }
}

export function unauthorizedResponse() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Retry-Invalid-Session-Request": "1",
    },
  });
}
