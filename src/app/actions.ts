"use server";

import { handleSessionToken } from "@/lib/shopify/verify";
import { ensureShopRecord } from "@/lib/shopify/admin";

export async function storeToken(sessionToken: string) {
  const { shop } = await handleSessionToken(sessionToken, false, true);
  await ensureShopRecord(shop);
  return { shop };
}

export async function doServerAction(sessionIdToken: string) {
  try {
    const { shop } = await handleSessionToken(sessionIdToken, false, true);
    await ensureShopRecord(shop);
    return { status: "success" as const, data: { shop } };
  } catch (error) {
    console.error(error);
    return { status: "error" as const };
  }
}
